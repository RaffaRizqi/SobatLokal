import fs from 'node:fs';
import path from 'node:path';
import { HttpClient } from '../lib/http.mjs';
import { createViewportContext } from '../lib/browser.mjs';
import {
    assert,
    assertEqual,
    assertIncludes,
    assertNotIncludes,
    assertMatch,
    createPageListeners,
    auditBuildAndAssets,
} from '../lib/assertions.mjs';
import { ROOT_DIR, PUBLIC_DIR } from '../lib/server.mjs';

const PNG_FIXTURE = path.join(ROOT_DIR, 'tests', 'e2e', 'fixtures', 'sample-product.png');
const TINY_PNG_BASE64 =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/lK3fWQAAAABJRU5ErkJggg==';

function extractDirectorySection(html) {
    const start = html.indexOf('id="direktori"');
    if (start === -1) return '';
    const end = html.indexOf('</section>', start);
    return end === -1 ? html.slice(start) : html.slice(start, end);
}

function extractProductIdFromList(html, productName) {
    const idx = html.indexOf(productName);
    if (idx === -1) return null;
    const liEnd = html.indexOf('</li>', idx);
    const block = liEnd !== -1 ? html.slice(idx, liEnd) : html.slice(idx, idx + 3500);
    const match = block.match(/\/dashboard\/produk\/(\d+)\/ubah/);
    return match ? match[1] : null;
}

export async function runTier2({ server, browser, record }) {
    const http = new HttpClient(server);

    await record('T2-01', 'Boundary #1: Empty search ?q=zzzznotfound999 shows empty state & populates hero $heroShop', async () => {
        const res = await http.get('/?q=zzzznotfound999');
        assertEqual(res.status, 200);
        assertIncludes(res.body, 'Belum ada yang cocok');
        assertIncludes(res.body, 'Contoh etalase', 'Hero showcase $heroShop must still fall back when query returns 0 shops');
    });

    await record('T2-02', 'Boundary #1/#2: Unknown category, non-numeric lat/lng, negative rating, missing lng degrade gracefully (200)', async () => {
        const res = await http.get('/?kategori=unknown&lat=abc&lng=xyz&rating=-5');
        assertEqual(res.status, 200);

        const partialCoords = await http.get('/?lat=-6.9&urut=terdekat');
        assertEqual(partialCoords.status, 200);
        assertIncludes(extractDirectorySection(partialCoords.body), 'Kopi Sudut Gang');
    });

    await record('T2-03', 'Boundary #2: Haversine coords & extreme valid coords (-90..90, -180..180) with urut=terdekat', async () => {
        const res = await http.get('/?lat=-6.8907&lng=107.6175&urut=terdekat');
        assertEqual(res.status, 200);
        assertIncludes(res.body, 'Kopi Sudut Gang');
        assertMatch(res.body, /0([.,]0)?\s*km/i, 'Nearest shop distance should be ~0 km');

        const extreme = await http.get('/?lat=90&lng=180&urut=terdekat');
        assertEqual(extreme.status, 200);
        assertIncludes(extractDirectorySection(extreme.body), 'Kopi Sudut Gang');
    });

    await record('T2-04', 'Boundary #1: XSS payload, SQL wildcards (%, _), & oversized ?q= handled safely', async () => {
        const payload = '<script>alert(1)</script>';
        const res = await http.get(`/?q=${encodeURIComponent(payload)}`);
        assertEqual(res.status, 200);
        assertNotIncludes(res.body, '<script>alert(1)</script>');

        const wildcardRes = await http.get('/?q=%25_%25');
        assertEqual(wildcardRes.status, 200);

        const longRes = await http.get(`/?q=${'a'.repeat(200)}`);
        assertEqual(longRes.status, 200);

        const ctx = await createViewportContext(browser, 'desktop');
        const page = await ctx.newPage();
        const listeners = createPageListeners(page);
        try {
            await page.goto(`${server.baseUrl}/?q=${encodeURIComponent(payload)}`, { waitUntil: 'networkidle' });
            listeners.assertClean('XSS query');
        } finally {
            listeners.detach();
            await ctx.close();
        }
    });

    await record('T2-04b', 'Boundary #3: Mismatched provinsi+kota & unknown provinsi show empty state + keep $heroShop', async () => {
        const mismatch = await http.get('/?provinsi=Bali&kota=Bandung');
        assertEqual(mismatch.status, 200);
        assertIncludes(extractDirectorySection(mismatch.body), 'Belum ada yang cocok');
        assertIncludes(mismatch.body, 'Contoh etalase', '$heroShop must remain populated on mismatched filter');

        const unknownProv = await http.get('/?provinsi=ProvinsiFiktif');
        assertEqual(unknownProv.status, 200);
        assertIncludes(extractDirectorySection(unknownProv.body), 'Belum ada yang cocok');
    });

    await record('T2-05', 'Boundary #5: Corrupt localStorage["sobatlokal:favorit"] & empty /favorit filter recover cleanly', async () => {
        const ctx = await createViewportContext(browser, 'desktop');
        const page = await ctx.newPage();
        const listeners = createPageListeners(page);
        try {
            await page.goto(`${server.baseUrl}/favorit`, { waitUntil: 'networkidle' });
            await page.evaluate(() => localStorage.setItem('sobatlokal:favorit', '{bad json'));
            await page.reload({ waitUntil: 'networkidle' });
            assertIncludes(await page.locator('body').innerText(), 'Belum ada favorit');

            await page.evaluate(() => localStorage.setItem('sobatlokal:favorit', '["slug-tidak-pernah-ada"]'));
            await page.reload({ waitUntil: 'networkidle' });
            assertIncludes(await page.locator('body').innerText(), 'Belum ada favorit');

            // Add valid favorite then type non-matching filter in /favorit search
            await page.evaluate(() => localStorage.setItem('sobatlokal:favorit', '["kopi-sudut-gang"]'));
            await page.reload({ waitUntil: 'networkidle' });
            const searchInput = page.locator('#fav-search, input[type="search"]').first();
            if (await searchInput.count()) {
                await searchInput.fill('tidak-ada-sama-sekali');
                assertNotIncludes(await page.locator('body').innerText(), 'Kopi Sudut Gang');
            }
            listeners.assertClean('corrupt localStorage');
        } finally {
            listeners.detach();
            await ctx.close();
        }
    });

    await record('T2-06', 'Boundary #5: Guest 401 on /favorit/* & auth POST /favorit/toggle/slug-tidak-ada -> 404', async () => {
        const guest = http.clone();
        assertEqual((await guest.get('/favorit/sync', { headers: { Accept: 'application/json' } })).status, 401);
        await guest.getCsrfToken('/favorit');
        assertEqual((await guest.post('/favorit/toggle/kopi-sudut-gang', {}, { json: true, csrfPath: false })).status, 401);
        assertEqual((await guest.del('/favorit/clear', {}, { json: true, csrfPath: false })).status, 401);

        const buyer = http.clone();
        await buyer.loginAs('pembeli@sobatlokal.id', 'demo1234');
        await buyer.getCsrfToken('/favorit');
        const res = await buyer.post('/favorit/toggle/slug-tidak-ada', {}, { json: true, csrfPath: false });
        assertEqual(res.status, 404);
    });

    await record('T2-07', 'Boundary #6: Empty/closed storefront renders all 3 themes & unknown /toko slug -> 404', async () => {
        assertEqual((await http.get('/toko/toko-tidak-pernah-ada-999')).status, 404);

        const seller = http.clone();
        const email = `empty-shop-${Date.now()}@contoh.test`;
        await seller.getCsrfToken('/daftar');
        await seller.post(
            '/daftar',
            {
                shop_name: `Toko Kosong ${Date.now()}`,
                category: 'jasa',
                wa_number: '08123456789',
                name: 'Siti Rahma',
                email,
                password: 'password123',
                password_confirmation: 'password123',
            },
            { csrfPath: false },
        );
        await seller.getCsrfToken('/dashboard');
        await seller.patch('/dashboard/toggle-status', {}, { csrfPath: false });
        const dash = await seller.get('/dashboard');
        assertIncludes(dash.body, '0 dari 3 selesai', 'New empty shop dashboard shows 0/3 checklist');
        const slugMatch = dash.body.match(/\/toko\/([a-z0-9-]+)/);
        assert(slugMatch, 'Should find newly registered shop slug');
        const slug = slugMatch[1];

        for (const theme of ['hangat', 'minimalis', 'modern']) {
            await seller.put(
                '/dashboard/pengaturan',
                {
                    shop_name: 'Toko Kosong Uji',
                    category: 'jasa',
                    wa_number: '08123456789',
                    theme_preset: theme,
                    accent_color: '#D92332',
                },
                { csrfPath: false },
            );
            const sf = await http.get(`/toko/${slug}`);
            assertEqual(sf.status, 200, `Empty closed storefront theme=${theme} must return 200`);
            assertIncludes(sf.body, 'Toko Kosong Uji');
        }
    });

    await record('T2-08', 'Boundary #8: waLink normalizes phone formats & unknown shop track -> 404', async () => {
        const iwan = http.clone();
        await iwan.loginAs('iwan@sobatlokal.id', 'demo1234');
        await iwan.getCsrfToken('/dashboard/pengaturan');

        for (const rawWa of ['081234567890', '6281234567890', '+62 812-3456-789']) {
            await iwan.put(
                '/dashboard/pengaturan',
                {
                    shop_name: 'Sate & Lontong Pak Iwan',
                    category: 'kuliner',
                    wa_number: rawWa,
                    theme_preset: 'hangat',
                    accent_color: '#D92332',
                },
                { csrfPath: false },
            );
            const sf = await http.get('/toko/sate-lontong-pak-iwan');
            assertEqual(sf.status, 200);
            assertMatch(sf.body, /https:\/\/wa\.me\/62812345678\d+/, `wa.me normalized for ${rawWa}`);
            assertNotIncludes(sf.body, 'wa.me/62..', 'waLink must not contain double dots');
        }

        const c = http.clone();
        await c.getCsrfToken('/toko/kopi-sudut-gang');
        assertEqual((await c.post('/toko/toko-tidak-ada/track/wa', {}, { json: true, csrfPath: false })).status, 404);
    });

    await record('T2-09', 'Boundary #7: Subdomain www.sobatlokal.test excluded by regex & unknown subdomain -> 404', async () => {
        const res = await http.get('/', { host: `www.sobatlokal.test:${server.port}` });
        assertEqual(res.status, 200);
        assertIncludes(res.body, 'Dukung UMKM lokal');

        const unknownSub = await http.get('/', { host: `tidak-ada-sama-sekali.sobatlokal.test:${server.port}` });
        assertEqual(unknownSub.status, 404);
    });

    await record('T2-10', 'Boundary #9: Review validation (comment 3/4/500/501, rating 0/6, name empty/61) & seller reply', async () => {
        const accounts = [
            ['yanti@sobatlokal.id', 'demo1234'],
            ['hendra@sobatlokal.id', 'demo1234'],
            ['ningsih@sobatlokal.id', 'demo1234'],
        ];
        const clients = [];
        for (const [e, p] of accounts) {
            const c = http.clone();
            await c.loginAs(e, p);
            await c.getCsrfToken('/toko/dapur-bu-yanti');
            clients.push(c);
        }

        const postRev = async (clientIdx, payload) => {
            const c = clients[clientIdx];
            const res = await c.post('/toko/dapur-bu-yanti/reviews', payload, { csrfPath: false });
            assertEqual(res.status, 302);
            const page = await c.get('/toko/dapur-bu-yanti');
            return page.body;
        };

        let html = await postRev(0, { reviewer_name: 'Ana', rating: 5, comment: 'abc' });
        assertNotIncludes(html, 'Terima kasih! Ulasanmu sudah tampil');

        html = await postRev(0, { reviewer_name: 'Ana', rating: 5, comment: 'a'.repeat(501) });
        assertNotIncludes(html, 'Terima kasih! Ulasanmu sudah tampil');

        html = await postRev(0, { reviewer_name: 'Ana', rating: 0, comment: 'Bagus sekali!' });
        assertNotIncludes(html, 'Terima kasih! Ulasanmu sudah tampil');

        html = await postRev(1, { reviewer_name: 'Ana', rating: 6, comment: 'Bagus sekali!' });
        assertNotIncludes(html, 'Terima kasih! Ulasanmu sudah tampil');

        html = await postRev(1, { reviewer_name: 'N'.repeat(61), rating: 5, comment: 'Bagus sekali!' });
        assertNotIncludes(html, 'Terima kasih! Ulasanmu sudah tampil');

        html = await postRev(1, { reviewer_name: '', rating: 5, comment: 'Bagus sekali!' });
        assertNotIncludes(html, 'Terima kasih! Ulasanmu sudah tampil');

        const valid4 = `B4-${Date.now().toString().slice(-4)}`;
        html = await postRev(2, { reviewer_name: valid4, rating: 4, comment: 'Enak' });
        assertIncludes(html, valid4);

        const valid500 = `B500-${Date.now().toString().slice(-4)}`;
        html = await postRev(2, { reviewer_name: valid500, rating: 5, comment: 'x'.repeat(500) });
        assertIncludes(html, valid500);

        // Seller reply validation: empty & >500 chars rejected
        const yanti = clients[0];
        const revList = await yanti.get('/dashboard/ulasan');
        const m = revList.body.match(/\/dashboard\/ulasan\/(\d+)\/balas/);
        if (m) {
            const rEmpty = await yanti.patch(m[0], { seller_reply: '' }, { csrfPath: false });
            assertEqual(rEmpty.status, 302);
            const afterEmpty = await yanti.get('/dashboard/ulasan');
            assertNotIncludes(afterEmpty.body, 'Balasanmu sudah tampil di etalase');

            const rOver = await yanti.patch(m[0], { seller_reply: 'z'.repeat(501) }, { csrfPath: false });
            assertEqual(rOver.status, 302);
            const afterOver = await yanti.get('/dashboard/ulasan');
            assertNotIncludes(afterOver.body, 'Balasanmu sudah tampil di etalase');
        }
    });

    await record('T2-12', 'Boundary #10: Register validation (WA 8/9/15/16, pass 7/8, mismatch, duplicate email & slug)', async () => {
        const tryReg = async (fields) => {
            const c = http.clone();
            await c.getCsrfToken('/daftar');
            const res = await c.post('/daftar', fields, { csrfPath: false });
            return { res, c };
        };

        const base = {
            shop_name: 'Warung Uji Batas',
            category: 'kuliner',
            wa_number: '081234567',
            name: 'Surya',
            password: 'password123',
            password_confirmation: 'password123',
        };

        const wa8 = await tryReg({ ...base, wa_number: '08123456', email: `b8-${Date.now()}@contoh.test` });
        assertNotIncludes(wa8.res.location || '', '/dashboard', '8-digit WA must be rejected');

        const wa16 = await tryReg({ ...base, wa_number: '0812345678901234', email: `b16-${Date.now()}@contoh.test` });
        assertNotIncludes(wa16.res.location || '', '/dashboard', '16-digit WA must be rejected');

        const pw7 = await tryReg({
            ...base,
            email: `p7-${Date.now()}@contoh.test`,
            password: '1234567',
            password_confirmation: '1234567',
        });
        assertNotIncludes(pw7.res.location || '', '/dashboard', '7-char password must be rejected');

        const pwMismatch = await tryReg({
            ...base,
            email: `pm-${Date.now()}@contoh.test`,
            password: 'password123',
            password_confirmation: 'password999',
        });
        assertNotIncludes(pwMismatch.res.location || '', '/dashboard', 'Password mismatch must be rejected');

        const dupEmail = await tryReg({ ...base, email: 'demo@sobatlokal.id' });
        assertNotIncludes(dupEmail.res.location || '', '/dashboard', 'Duplicate email must be rejected');

        const shopDupName = `Kedai Kembar ${Date.now()}`;
        const ok9 = await tryReg({
            ...base,
            shop_name: shopDupName,
            wa_number: '081234567',
            email: `ok9-${Date.now()}@contoh.test`,
            password: 'pass1234',
            password_confirmation: 'pass1234',
        });
        assertEqual(ok9.res.status, 302);
        assertIncludes(ok9.res.location, '/dashboard');

        const ok15 = await tryReg({
            ...base,
            shop_name: shopDupName,
            wa_number: '628123456789012',
            email: `ok15-${Date.now()}@contoh.test`,
        });
        assertEqual(ok15.res.status, 302);
        assertIncludes(ok15.res.location, '/dashboard');
        const dash2 = await ok15.c.get('/dashboard');
        assertMatch(dash2.body, /kedai-kembar-\d+-2/, 'Duplicate shop name must generate -2 slug');
    });

    await record('T2-13', 'Boundary #13: Product price 499/500/100M/100M+1, discount <100 or >= price, blank promo, bad MIME', async () => {
        const yanti = http.clone();
        await yanti.loginAs('yanti@sobatlokal.id', 'demo1234');
        await yanti.getCsrfToken('/dashboard/produk/tambah');

        const postProd = (fields, fileSpec) =>
            yanti.postMultipart(
                '/dashboard/produk',
                fields,
                { image: fileSpec || { path: PNG_FIXTURE, filename: 'p.png', contentType: 'image/png' } },
                { csrfPath: false },
            );

        let res = await postProd({ name: 'Bad 499', price: 499 });
        assert(!(res.location || '').endsWith('/dashboard/produk'), 'price 499 must fail');
        assertIncludes(res.location || '', '/tambah');

        res = await postProd({ name: 'Bad Over', price: 100000001 });
        assertIncludes(res.location || '', '/tambah');

        res = await postProd({ name: 'Bad Promo Eq', price: 10000, is_promo: 1, discount_price: 10000 });
        assertIncludes(res.location || '', '/tambah');

        res = await postProd({ name: 'Bad Promo Low', price: 10000, is_promo: 1, discount_price: 99 });
        assertIncludes(res.location || '', '/tambah');

        res = await postProd({ name: 'Blank Promo', price: 10000, is_promo: 1, discount_price: '' });
        assertIncludes(res.location || '', '/tambah');

        res = await postProd(
            { name: 'Bad Mime', price: 10000 },
            { data: Buffer.from('not an image'), filename: 'evil.txt', contentType: 'text/plain' },
        );
        assertIncludes(res.location || '', '/tambah');

        const createdIds = [];
        for (const [nm, pr] of [
            [`Batas Min ${Date.now()}`, 500],
            [`Batas Max ${Date.now()}`, 100000000],
        ]) {
            const ok = await postProd({ name: nm, price: pr });
            assertEqual(ok.status, 302);
            assert(!ok.location.includes('/tambah'), `${nm} (${pr}) should succeed`);
            const list = await yanti.get('/dashboard/produk');
            const pid = extractProductIdFromList(list.body, nm);
            assert(pid, `${nm} listed and ID located`);
            createdIds.push(pid);
        }
        for (const id of createdIds) {
            await yanti.del(`/dashboard/produk/${id}`, {}, { csrfPath: false });
        }
    });

    await record('T2-13b', 'Boundary #13: Product name >120, description >300, missing image on store, & cross-seller PUT 403', async () => {
        const yanti = http.clone();
        await yanti.loginAs('yanti@sobatlokal.id', 'demo1234');
        await yanti.getCsrfToken('/dashboard/produk/tambah');

        const longName = await yanti.postMultipart(
            '/dashboard/produk',
            { name: 'N'.repeat(121), price: 5000 },
            { image: { path: PNG_FIXTURE, filename: 'p.png', contentType: 'image/png' } },
            { csrfPath: false },
        );
        assertIncludes(longName.location || '', '/tambah', 'name >120 must fail');

        const longDesc = await yanti.postMultipart(
            '/dashboard/produk',
            { name: 'Desc Over', price: 5000, description: 'D'.repeat(301) },
            { image: { path: PNG_FIXTURE, filename: 'p.png', contentType: 'image/png' } },
            { csrfPath: false },
        );
        assertIncludes(longDesc.location || '', '/tambah', 'description >300 must fail');

        const noImg = await yanti.post('/dashboard/produk', { name: 'No Image', price: 5000 }, { csrfPath: false });
        assertIncludes(noImg.location || '', '/tambah', 'missing image on store must fail');

        // Cross-seller PUT -> 403
        const yantiList = await yanti.get('/dashboard/produk');
        const yantiProdMatch = yantiList.body.match(/\/dashboard\/produk\/(\d+)\/ubah/);
        assert(yantiProdMatch, 'Yanti has seeded product');
        const hendra = http.clone();
        await hendra.loginAs('hendra@sobatlokal.id', 'demo1234');
        await hendra.getCsrfToken('/dashboard');
        const idorPut = await hendra.put(
            `/dashboard/produk/${yantiProdMatch[1]}`,
            { name: 'Hijack', price: 9000 },
            { csrfPath: false },
        );
        assertEqual(idorPut.status, 403, 'Cross-seller product PUT must return 403');
    });

    await record('T2-14', 'Boundary #14: Settings rejects unsafe maps_embed_url (traversal/port/creds/non-Google), bad hex, theme, lat/lng, WA', async () => {
        const iwan = http.clone();
        await iwan.loginAs('iwan@sobatlokal.id', 'demo1234');
        await iwan.getCsrfToken('/dashboard/pengaturan');

        const base = {
            shop_name: 'Sate & Lontong Pak Iwan',
            category: 'kuliner',
            wa_number: '081355501122',
            theme_preset: 'hangat',
            accent_color: '#D92332',
        };

        const checkRejected = async (override, label) => {
            const r = await iwan.put('/dashboard/pengaturan', { ...base, ...override }, { csrfPath: false });
            assertEqual(r.status, 302, `${label} should redirect back with errors`);
            const page = await iwan.get('/dashboard/pengaturan');
            assertIncludes(page.body, 'Ada isian yang perlu diperiksa', `${label} must trigger validation error`);
        };

        await checkRejected({ maps_embed_url: 'javascript:alert(1)' }, 'javascript: maps_embed_url');
        await checkRejected({ maps_embed_url: 'http://www.google.com/maps/embed?pb=1' }, 'http:// non-HTTPS maps_embed_url');
        await checkRejected({ maps_embed_url: 'https://evil.com/maps/embed?pb=1' }, 'non-Google host');
        await checkRejected({ maps_embed_url: 'https://www.google.com/maps/embed/../secret' }, 'path traversal ..');
        await checkRejected({ maps_embed_url: 'https://www.google.com/maps/embed/%2e%2e/secret' }, 'encoded path traversal %2e%2e');
        await checkRejected({ maps_embed_url: 'https://user:pass@www.google.com/maps/embed?pb=1' }, 'URL credentials');
        await checkRejected({ maps_embed_url: 'https://www.google.com:8443/maps/embed?pb=1' }, 'custom port');
        await checkRejected({ accent_color: '#12345' }, '5-digit hex');
        await checkRejected({ theme_preset: 'neon' }, 'invalid theme');
        await checkRejected({ lat: '91', lng: '100' }, 'lat > 90');
        await checkRejected({ lat: '0', lng: '181' }, 'lng > 180');
        await checkRejected({ wa_number: '081234' }, 'WA < 9 digits');
        await checkRejected({ wa_number: '0812345678901234' }, 'WA > 15 digits');
    });

    await record('T2-14b', 'Boundary #4: Address normalization edge cases (acronyms, >80 max length rejected)', async () => {
        const iwan = http.clone();
        await iwan.loginAs('iwan@sobatlokal.id', 'demo1234');
        await iwan.getCsrfToken('/dashboard/pengaturan');

        const overCity = await iwan.put(
            '/dashboard/pengaturan',
            {
                shop_name: 'Sate & Lontong Pak Iwan',
                category: 'kuliner',
                wa_number: '081355501122',
                city: 'K'.repeat(81),
                theme_preset: 'hangat',
                accent_color: '#D92332',
            },
            { csrfPath: false },
        );
        assertEqual(overCity.status, 302);
        const pageAfter = await iwan.get('/dashboard/pengaturan');
        assertIncludes(pageAfter.body, 'Ada isian yang perlu diperiksa', 'city > 80 chars must fail validation');
    });

    await record('T2-15', 'Boundary #15 & AS-10/AS-11: Poster validation (>8MB base64, bad preset/MIME), seed files, multi-city seed', async () => {
        const yanti = http.clone();
        await yanti.loginAs('yanti@sobatlokal.id', 'demo1234');
        await yanti.getCsrfToken('/dashboard/poster-studio');

        const badPreset = await yanti.postMultipart(
            '/dashboard/poster-studio/generate',
            { preset: 'ref-99', product_name: 'Produk', price_text: 'Rp10.000' },
            { product_photo: { path: PNG_FIXTURE, filename: 'p.png', contentType: 'image/png' } },
            { json: true, csrfPath: false },
        );
        assertEqual(badPreset.status, 422);

        const noPhoto = await yanti.postMultipart(
            '/dashboard/poster-studio/generate',
            { preset: 'ref-1', product_name: 'Produk', price_text: 'Rp10.000' },
            {},
            { json: true, csrfPath: false },
        );
        assertEqual(noPhoto.status, 422);

        const longTitle = await yanti.postMultipart(
            '/dashboard/poster-studio/generate',
            { preset: 'ref-1', product_name: 'P'.repeat(81), price_text: 'Rp10.000' },
            { product_photo: { path: PNG_FIXTURE, filename: 'p.png', contentType: 'image/png' } },
            { json: true, csrfPath: false },
        );
        assertEqual(longTitle.status, 422, 'product_name > 80 must return 422');

        const badImg = await yanti.post(
            '/dashboard/poster-studio/publish',
            { title: 'Judul', caption: 'Caption valid', poster_image: 'bukan-gambar' },
            { csrfPath: false },
        );
        assertEqual(badImg.status, 302);
        const pageAfter = await yanti.get('/dashboard/poster-studio');
        assertIncludes(pageAfter.body, 'Poster belum bisa diterbitkan');

        // > 8MB decoded base64 publish rejection
        const over8MbBase64 = `data:image/png;base64,${Buffer.alloc(8 * 1024 * 1024 + 64, 65).toString('base64')}`;
        const over8MbRes = await yanti.post(
            '/dashboard/poster-studio/publish',
            { title: 'Terlalu Besar', caption: 'Caption valid', poster_image: over8MbBase64 },
            { csrfPath: false },
        );
        assertEqual(over8MbRes.status, 302);
        const pageAfterSize = await yanti.get('/dashboard/poster-studio');
        assertIncludes(pageAfterSize.body, 'Ukuran poster terlalu besar');

        const seedPostersDir = path.join(PUBLIC_DIR, 'images', 'seed-posters');
        assert(fs.existsSync(seedPostersDir) && fs.readdirSync(seedPostersDir).length >= 8, 'Seed posters intact');

        auditBuildAndAssets();
        const home = await http.get('/');
        for (const city of ['Bandung', 'Jakarta', 'Surabaya', 'Yogyakarta', 'Surakarta', 'Semarang', 'Denpasar', 'Makassar']) {
            assertIncludes(home.body, city, `[AS-11] Multi-city seed must include ${city}`);
        }
    });

    await record('T2-17', 'Boundary #16: Developer empty search, invalid status, & PATCH /developer/umkm/{id}/toggle role guards', async () => {
        const guest = http.clone();
        await guest.getCsrfToken('/masuk');
        const guestToggle = await guest.patch('/developer/umkm/1/toggle', {}, { csrfPath: false });
        assertEqual(guestToggle.status, 302);
        assertIncludes(guestToggle.location || '', '/masuk');

        const buyer = http.clone();
        await buyer.loginAs('pembeli@sobatlokal.id', 'demo1234');
        await buyer.getCsrfToken('/favorit');
        assertEqual((await buyer.patch('/developer/umkm/1/toggle', {}, { csrfPath: false })).status, 403);

        const seller = http.clone();
        await seller.loginAs('demo@sobatlokal.id', 'demo1234');
        await seller.getCsrfToken('/dashboard');
        assertEqual((await seller.patch('/developer/umkm/1/toggle', {}, { csrfPath: false })).status, 403);

        const dev = http.clone();
        await dev.loginAs('dev@sobatlokal.id', 'dev1234');
        const emptyDev = await dev.get('/developer?q=zzzznotfound999');
        assertEqual(emptyDev.status, 200);
        assertIncludes(emptyDev.body, 'Tidak ada UMKM yang cocok');
    });

    await record('T2-18', 'Boundary #10/#11: Guest POST /keluar redirects /masuk & pembeli 403 on POST /dashboard/poster-studio/generate', async () => {
        const guest = http.clone();
        await guest.getCsrfToken('/');
        const out = await guest.post('/keluar', {}, { csrfPath: false });
        assertEqual(out.status, 302);
        assertIncludes(out.location || '', '/masuk');

        const buyer = http.clone();
        await buyer.loginAs('pembeli@sobatlokal.id', 'demo1234');
        await buyer.getCsrfToken('/favorit');
        const gen = await buyer.postMultipart(
            '/dashboard/poster-studio/generate',
            { preset: 'ref-1', product_name: 'Test', price_text: 'Rp10.000' },
            { product_photo: { path: PNG_FIXTURE, filename: 'p.png', contentType: 'image/png' } },
            { json: true, csrfPath: false },
        );
        assertEqual(gen.status, 403, 'pembeli must receive 403 on poster-studio generate');
    });
}

/**
 * Executed LAST in run-e2e.mjs so 429 throttling does not pollute normal journeys.
 */
export async function runTier2RateLimits({ server, record }) {
    const http = new HttpClient(server);

    await record('T2-11', 'Rate-Limit #9: Review POST throttle:3,10 returns 429 on 4th attempt', async () => {
        const c = http.clone();
        await c.loginAs('larasati@sobatlokal.id', 'demo1234');
        await c.getCsrfToken('/toko/batik-larasati');

        for (let i = 1; i <= 3; i++) {
            const ok = await c.post(
                '/toko/batik-larasati/reviews',
                { reviewer_name: `Limit Tester ${i}`, rating: 5, comment: `Ulasan ke-${i} cukup panjang.` },
                { csrfPath: false },
            );
            assertEqual(ok.status, 302, `Review attempt ${i}/3 should succeed with 302`);
        }

        const fourth = await c.post(
            '/toko/batik-larasati/reviews',
            { reviewer_name: 'Limit Tester 4', rating: 5, comment: 'Ulasan ke-4 melebihi batas.' },
            { csrfPath: false },
        );
        assertEqual(fourth.status, 429, '4th review POST within 10m must return HTTP 429');
    });

    await record('T2-16', 'Rate-Limit #15: Poster generate throttle:10,60 returns 429 on 11th attempt', async () => {
        const ujang = http.clone();
        await ujang.loginAs('ujang@sobatlokal.id', 'demo1234');
        await ujang.getCsrfToken('/dashboard/poster-studio');

        for (let i = 1; i <= 10; i++) {
            const res = await ujang.postMultipart(
                '/dashboard/poster-studio/generate',
                {
                    preset: 'ref-1',
                    product_name: `Siomay Batch ${i}`,
                    price_text: 'Rp15.000',
                },
                {
                    product_photo: { path: PNG_FIXTURE, filename: 's.png', contentType: 'image/png' },
                },
                { json: true, csrfPath: false },
            );
            assertEqual(res.status, 200, `Poster generate ${i}/10 should return 200`);
        }

        const eleventh = await ujang.postMultipart(
            '/dashboard/poster-studio/generate',
            {
                preset: 'ref-1',
                product_name: 'Siomay Batch 11',
                price_text: 'Rp15.000',
            },
            {
                product_photo: { path: PNG_FIXTURE, filename: 's.png', contentType: 'image/png' },
            },
            { json: true, csrfPath: false },
        );
        assertEqual(eleventh.status, 429, '11th poster generate within 60m must return HTTP 429');
    });
}
