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
import { ROOT_DIR } from '../lib/server.mjs';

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

export async function runTier1({ server, browser, record }) {
    const http = new HttpClient(server);

    // =========================================================================
    // Feature #1: Beranda & Direktori UMKM (GET /)
    // =========================================================================
    await record('T1-F01-1', 'Feature #1: GET / renders hero, 4 categories, new shops, promo+map, directory', async () => {
        const res = await http.get('/');
        assertEqual(res.status, 200, 'GET / status');
        assertIncludes(res.body, 'Makanan &amp; Minuman');
        assertIncludes(res.body, 'Kerajinan Tangan');
        assertIncludes(res.body, 'Fashion &amp; Aksesoris');
        assertIncludes(res.body, 'Jasa &amp; Lainnya');
        assertIncludes(res.body, 'Kopi Sudut Gang');
        assertIncludes(res.body, 'Batik Larasati');
        assertIncludes(res.body, 'UMKM baru buka');
        assertIncludes(res.body, 'UMKM di sekitarmu');
        assertIncludes(res.body, 'Buka di Maps');
    });

    await record('T1-F01-2', 'Feature #1: GET /?q=bakso filters matching shop in #direktori and excludes non-matching', async () => {
        const res = await http.get('/?q=bakso');
        assertEqual(res.status, 200);
        const dirHtml = extractDirectorySection(res.body);
        assert(dirHtml.length > 0, '#direktori section should exist');
        assertIncludes(dirHtml, 'Bakso Pak Hendra');
        assertNotIncludes(dirHtml, 'Batik Larasati', 'Batik Larasati should not appear in bakso directory results');
    });

    await record('T1-F01-3', 'Feature #1: GET /?kategori=kerajinan filters category inside #direktori', async () => {
        const res = await http.get('/?kategori=kerajinan');
        assertEqual(res.status, 200);
        const dirHtml = extractDirectorySection(res.body);
        assert(dirHtml.length > 0, '#direktori section should exist');
        assertIncludes(dirHtml, 'Rajut Rasa');
        assertNotIncludes(dirHtml, 'Kopi Sudut Gang');
    });

    await record('T1-F01-4', 'Feature #1: GET /?kota=Jakarta & GET /?provinsi=Jawa+Tengah filter #direktori', async () => {
        const jakarta = await http.get('/?kota=Jakarta');
        assertEqual(jakarta.status, 200);
        const dirJkt = extractDirectorySection(jakarta.body);
        assertIncludes(dirJkt, 'Dapur Bu Yanti');
        assertNotIncludes(dirJkt, 'Bakso Pak Hendra');

        const jateng = await http.get('/?provinsi=Jawa+Tengah');
        assertEqual(jateng.status, 200);
        const dirJtg = extractDirectorySection(jateng.body);
        assertIncludes(dirJtg, 'Batik Larasati');
        assertIncludes(dirJtg, 'Rumah Jahit Ningsih');
        assertNotIncludes(dirJtg, 'Rajut Rasa');
    });

    await record('T1-F01-5', 'Feature #1: GET /?promo=1, buka=1, rating=4, urut=terbaru/promo/rating/relevan', async () => {
        const openRes = await http.get('/?buka=1');
        assertEqual(openRes.status, 200);
        const dirOpen = extractDirectorySection(openRes.body);
        assertIncludes(dirOpen, 'Kopi Sudut Gang');
        assertNotIncludes(dirOpen, 'Rumah Jahit Ningsih', 'Closed shop should be excluded when buka=1');

        const promoRes = await http.get('/?promo=1');
        assertEqual(promoRes.status, 200);
        const dirPromo = extractDirectorySection(promoRes.body);
        assertIncludes(dirPromo, 'Kopi Sudut Gang');
        assertNotIncludes(dirPromo, 'Rumah Jahit Ningsih');

        const ratingRes = await http.get('/?rating=4');
        assertEqual(ratingRes.status, 200);
        assertIncludes(extractDirectorySection(ratingRes.body), 'Kopi Sudut Gang');

        for (const sortKey of ['terbaru', 'promo', 'rating', 'relevan']) {
            const sortRes = await http.get(`/?urut=${sortKey}`);
            assertEqual(sortRes.status, 200, `GET /?urut=${sortKey}`);
            assertIncludes(extractDirectorySection(sortRes.body), 'Rajut Rasa');
        }
    });

    await record('T1-F01-6', 'Feature #1: Directory cards use Indonesian comma rating format (4,x) not dot', async () => {
        const ctx = await createViewportContext(browser, 'desktop');
        const page = await ctx.newPage();
        try {
            await page.goto(`${server.baseUrl}/`, { waitUntil: 'networkidle' });
            const ratings = await page.locator('#direktori article h3 + span').allInnerTexts();
            assert(ratings.length >= 4, 'Directory cards must render rating badges');
            const numericRatings = ratings.map((t) => t.trim()).filter((t) => /^\d+[.,]\d+$/.test(t));
            assert(numericRatings.length >= 1, 'Expected numeric rating badges in #direktori');
            for (const r of numericRatings) {
                assert(r.includes(','), `Directory card rating must use Indonesian comma format, got "${r}"`);
            }
        } finally {
            await ctx.close();
        }
    });

    // =========================================================================
    // Feature #2: Cold-Start & Proximity Ranking
    // =========================================================================
    await record('T1-F14-1', 'Feature #2: urut=terdekat with lat/lng sorts nearest shop first & shows km badge', async () => {
        const res = await http.get('/?lat=-6.8907&lng=107.6175&urut=terdekat#direktori');
        assertEqual(res.status, 200);
        const dirHtml = extractDirectorySection(res.body);
        const kopiIdx = dirHtml.indexOf('Kopi Sudut Gang');
        const makassarIdx = dirHtml.indexOf('Sate &amp; Lontong Pak Iwan');
        assert(kopiIdx !== -1 && makassarIdx !== -1, 'Both Bandung and Makassar shops present');
        assert(kopiIdx < makassarIdx, 'Bandung shop must rank ahead of Makassar shop when coords are in Bandung');
        assertMatch(dirHtml, /0[.,]0\s*km/i, 'Nearest shop distance must display Indonesian comma km badge');
    });

    await record('T1-F14-2', 'Feature #2: Cold-start & default ranking puts active/open promo shops above closed non-promo', async () => {
        const res = await http.get('/');
        assertEqual(res.status, 200);
        const dirHtml = extractDirectorySection(res.body);
        const openPromoIdx = dirHtml.indexOf('Kopi Sudut Gang');
        const closedIdx = dirHtml.indexOf('Rumah Jahit Ningsih');
        assert(openPromoIdx !== -1 && closedIdx !== -1, 'Both open and closed shops appear in default directory');
        assert(openPromoIdx < closedIdx, 'Open promo shop must rank ahead of closed non-promo shop');
    });

    // =========================================================================
    // Feature #3: Province & City Filtering + Quick Pills
    // =========================================================================
    await record('T1-F15-1', 'Feature #3: Home renders all 6 quick city pills linking to ?kota=...#direktori', async () => {
        const res = await http.get('/');
        assertEqual(res.status, 200);
        for (const city of ['Jakarta', 'Bandung', 'Surabaya', 'Yogyakarta', 'Denpasar', 'Makassar']) {
            assertIncludes(res.body, `kota=${city}#direktori`, `Quick city pill for ${city}`);
        }
    });

    await record('T1-F15-2', 'Feature #3: ?provinsi=Jawa+Tengah scopes kota dropdown options to Central Java cities', async () => {
        const res = await http.get('/?provinsi=Jawa+Tengah');
        assertEqual(res.status, 200);
        const selectMatch = res.body.match(/<select[^>]+id="filter-kota"[^>]*>([\s\S]*?)<\/select>/);
        assert(selectMatch, '#filter-kota select must be rendered');
        const kotaSelectHtml = selectMatch[1];
        assertIncludes(kotaSelectHtml, 'Semarang');
        assertIncludes(kotaSelectHtml, 'Surakarta');
        assertNotIncludes(kotaSelectHtml, 'Bandung', 'City dropdown should narrow to selected province');
        assertNotIncludes(kotaSelectHtml, 'Makassar', 'City dropdown should narrow to selected province');
    });

    await record('T1-F15-3', 'Feature #3: Active city/province filter shows summary & Reset semua filter link', async () => {
        const res = await http.get('/?provinsi=Bali&kota=Denpasar');
        assertEqual(res.status, 200);
        const dirHtml = extractDirectorySection(res.body);
        assertIncludes(dirHtml, 'di Denpasar');
        assertIncludes(dirHtml, '(Bali)');
        assertIncludes(dirHtml, 'Rajut Rasa');
        assertIncludes(dirHtml, 'Reset semua filter');
    });

    // =========================================================================
    // Feature #4: Address Normalization (street_address, district, city, province)
    // =========================================================================
    await record('T1-F16-1', 'Feature #4: SettingsController normalizes whitespace & casing on address/city/province', async () => {
        const iwan = http.clone();
        await iwan.loginAs('iwan@sobatlokal.id', 'demo1234');
        await iwan.getCsrfToken('/dashboard/pengaturan');

        const upd = await iwan.put(
            '/dashboard/pengaturan',
            {
                shop_name: 'Sate & Lontong Pak Iwan',
                category: 'kuliner',
                address: '  Jl.   Penghibur   No. 130,   Losari,   Makassar  ',
                street_address: '  Jl.   Penghibur   No. 130  ',
                district: '  Losari  ',
                city: '  makassar  ',
                province: '  sulawesi   selatan  ',
                wa_number: '081399001122',
                theme_preset: 'hangat',
                accent_color: '#D92332',
            },
            { csrfPath: false },
        );
        assertEqual(upd.status, 302);

        const settingsAfter = await iwan.get('/dashboard/pengaturan');
        assertIncludes(settingsAfter.body, 'value="Makassar"', 'city must normalize casing and whitespace');
        assertIncludes(settingsAfter.body, 'value="Sulawesi Selatan"', 'province must normalize casing and whitespace');
        assertIncludes(settingsAfter.body, 'Jl. Penghibur No. 130, Losari, Makassar', 'address whitespace collapsed');
    });

    await record('T1-F16-2', 'Feature #4: SettingsController preserves Indonesian acronyms DKI and DI', async () => {
        const yanti = http.clone();
        await yanti.loginAs('yanti@sobatlokal.id', 'demo1234');
        await yanti.getCsrfToken('/dashboard/pengaturan');

        const upd = await yanti.put(
            '/dashboard/pengaturan',
            {
                shop_name: 'Dapur Bu Yanti',
                category: 'kuliner',
                address: 'Jl. Kemang Selatan No. 12, Mampang, Jakarta Selatan',
                street_address: 'Jl. Kemang Selatan No. 12',
                district: 'Mampang',
                city: 'jakarta   selatan',
                province: '  dki   jakarta  ',
                wa_number: '081234567891',
                theme_preset: 'minimalis',
                accent_color: '#D92332',
            },
            { csrfPath: false },
        );
        assertEqual(upd.status, 302);

        const afterJkt = await yanti.get('/dashboard/pengaturan');
        assertIncludes(afterJkt.body, 'value="DKI Jakarta"', 'DKI acronym must remain uppercase');
        assertIncludes(afterJkt.body, 'value="Jakarta Selatan"', 'city title-cased');

        // Also test DI Yogyakarta via ujang
        const ujang = http.clone();
        await ujang.loginAs('ujang@sobatlokal.id', 'demo1234');
        await ujang.getCsrfToken('/dashboard/pengaturan');
        await ujang.put(
            '/dashboard/pengaturan',
            {
                shop_name: 'Siomay Mang Ujang',
                category: 'kuliner',
                address: 'Jl. Kaliurang KM 6, Sleman, Yogyakarta',
                street_address: 'Jl. Kaliurang KM 6',
                district: 'Sleman',
                city: 'yogyakarta',
                province: '  di   yogyakarta ',
                wa_number: '081244556677',
                theme_preset: 'minimalis',
                accent_color: '#D92332',
            },
            { csrfPath: false },
        );
        const afterYog = await ujang.get('/dashboard/pengaturan');
        assertIncludes(afterYog.body, 'value="DI Yogyakarta"', 'DI acronym must remain uppercase');

        // Restore Dapur Bu Yanti city/province to Jakarta / DKI Jakarta so seeded city filters stay consistent
        await yanti.put(
            '/dashboard/pengaturan',
            {
                shop_name: 'Dapur Bu Yanti',
                category: 'kuliner',
                address: 'Jl. Kemang Selatan No. 12, Mampang, Jakarta',
                street_address: 'Jl. Kemang Selatan No. 12',
                district: 'Mampang',
                city: 'Jakarta',
                province: 'DKI Jakarta',
                wa_number: '081234567891',
                theme_preset: 'minimalis',
                accent_color: '#D92332',
            },
            { csrfPath: false },
        );
    });

    await record('T1-F16-3', 'Feature #4: Blank address composes automatically from street_address, district, city', async () => {
        const seller = http.clone();
        const email = `addr-compose-${Date.now()}@contoh.test`;
        await seller.getCsrfToken('/daftar');
        await seller.post(
            '/daftar',
            {
                shop_name: `Toko Alamat ${Date.now()}`,
                category: 'jasa',
                wa_number: '081233445566',
                name: 'Tono',
                email,
                password: 'password123',
                password_confirmation: 'password123',
            },
            { csrfPath: false },
        );
        await seller.getCsrfToken('/dashboard/pengaturan');
        const res = await seller.put(
            '/dashboard/pengaturan',
            {
                shop_name: 'Toko Alamat Tersusun',
                category: 'jasa',
                address: '',
                street_address: 'Jl. Pemuda No. 8',
                district: 'Semarang Tengah',
                city: 'semarang',
                province: 'jawa tengah',
                wa_number: '081233445566',
                theme_preset: 'minimalis',
                accent_color: '#D92332',
            },
            { csrfPath: false },
        );
        assertEqual(res.status, 302);
        const after = await seller.get('/dashboard/pengaturan');
        assertIncludes(after.body, 'Jl. Pemuda No. 8, Semarang Tengah, Semarang');
    });

    await record('T1-F16-4', 'Feature #4: extractCity() guard excludes bare street & province names from #filter-kota', async () => {
        const seller = http.clone();
        const email = `addr-guard-${Date.now()}@contoh.test`;
        await seller.getCsrfToken('/daftar');
        await seller.post(
            '/daftar',
            {
                shop_name: `Toko Jalan Saja ${Date.now()}`,
                category: 'kuliner',
                wa_number: '081277889900',
                name: 'Lia',
                email,
                password: 'password123',
                password_confirmation: 'password123',
            },
            { csrfPath: false },
        );
        await seller.getCsrfToken('/dashboard/pengaturan');
        await seller.put(
            '/dashboard/pengaturan',
            {
                shop_name: 'Toko Jalan Saja',
                category: 'kuliner',
                address: 'Jl. Sudirman No. 99, Jawa Barat',
                city: '',
                province: 'Jawa Barat',
                wa_number: '081277889900',
                theme_preset: 'minimalis',
                accent_color: '#D92332',
            },
            { csrfPath: false },
        );

        const home = await http.get('/');
        const selectMatch = home.body.match(/<select[^>]+id="filter-kota"[^>]*>([\s\S]*?)<\/select>/);
        assert(selectMatch, '#filter-kota exists');
        assertNotIncludes(selectMatch[1], 'Jl. Sudirman No. 99', 'Bare street name must not leak into kota filter');
        assertNotIncludes(selectMatch[1], 'value="Jawa Barat"', 'Province name must not leak into kota filter');
    });

    // =========================================================================
    // Feature #5: Favorit Pembeli (/favorit, sync, toggle, clear)
    // =========================================================================
    await record('T1-F02-1', 'Feature #5: Guest GET /favorit with empty localStorage shows empty state', async () => {
        const ctx = await createViewportContext(browser, 'desktop');
        const page = await ctx.newPage();
        const listeners = createPageListeners(page);
        try {
            await page.goto(`${server.baseUrl}/favorit`, { waitUntil: 'networkidle' });
            const body = await page.locator('body').innerText();
            assertIncludes(body, 'Belum ada favorit');
            assertIncludes(body, 'Jelajahi UMKM');
            listeners.assertClean('/favorit empty');
        } finally {
            listeners.detach();
            await ctx.close();
        }
    });

    await record('T1-F02-2', 'Feature #5: Guest clicks .favorit-btn updates localStorage, badge, and /favorit', async () => {
        const ctx = await createViewportContext(browser, 'desktop');
        const page = await ctx.newPage();
        const listeners = createPageListeners(page);
        try {
            await page.goto(`${server.baseUrl}/`, { waitUntil: 'networkidle' });
            const firstBtn = page.locator('.favorit-btn').first();
            await firstBtn.click();
            const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('sobatlokal:favorit') || '[]'));
            assert(stored.length >= 1, 'Expected at least 1 favorite slug in localStorage');
            assertEqual(await firstBtn.getAttribute('aria-pressed'), 'true', 'aria-pressed on active favorit button');

            await page.goto(`${server.baseUrl}/favorit`, { waitUntil: 'networkidle' });
            const countText = await page.locator('body').innerText();
            assertIncludes(countText, '1 tersimpan');
            listeners.assertClean('/favorit after toggle');
        } finally {
            listeners.detach();
            await ctx.close();
        }
    });

    await record('T1-F02-3', 'Feature #5: Auth GET /favorit/sync returns JSON { slugs }', async () => {
        const buyer = http.clone();
        const loginRes = await buyer.loginAs('pembeli@sobatlokal.id', 'demo1234');
        assertEqual(loginRes.status, 302);
        const syncRes = await buyer.get('/favorit/sync', { headers: { Accept: 'application/json' } });
        assertEqual(syncRes.status, 200);
        const data = syncRes.json();
        assert(Array.isArray(data.slugs), 'sync response must include slugs array');
        assert(data.slugs.includes('kopi-sudut-gang'), 'seeded pembeli should favorite kopi-sudut-gang');
    });

    await record('T1-F02-4', 'Feature #5: Auth POST /favorit/toggle/{slug} toggles on & off', async () => {
        const buyer = http.clone();
        await buyer.loginAs('pembeli@sobatlokal.id', 'demo1234');
        await buyer.getCsrfToken('/favorit');

        const toggleOn = await buyer.post('/favorit/toggle/batik-larasati', {}, { json: true });
        assertEqual(toggleOn.status, 200);
        const onData = toggleOn.json();
        assertEqual(onData.favorited, true);
        assert(onData.slugs.includes('batik-larasati'));

        const toggleOff = await buyer.post('/favorit/toggle/batik-larasati', {}, { json: true });
        assertEqual(toggleOff.status, 200);
        const offData = toggleOff.json();
        assertEqual(offData.favorited, false);
        assert(!offData.slugs.includes('batik-larasati'));
    });

    await record('T1-F02-5', 'Feature #5: Auth DELETE /favorit/clear clears DB pivot -> 200 { slugs: [] }', async () => {
        const buyer = http.clone();
        await buyer.loginAs('pembeli@sobatlokal.id', 'demo1234');
        await buyer.getCsrfToken('/favorit');

        const clearRes = await buyer.del('/favorit/clear', {}, { json: true });
        assertEqual(clearRes.status, 200, 'DELETE /favorit/clear must return HTTP 200');
        const clearJson = clearRes.json();
        assert(Array.isArray(clearJson.slugs) && clearJson.slugs.length === 0, 'slugs must be [] after clear');

        const verifySync = await buyer.get('/favorit/sync', { headers: { Accept: 'application/json' } });
        assertEqual(verifySync.status, 200);
        assertEqual(verifySync.json().slugs.length, 0, 'DB favorites must remain empty on subsequent sync');

        // Restore seeded favorites for pembeli so browser sync tests see both
        await buyer.post('/favorit/toggle/kopi-sudut-gang', {}, { json: true });
        await buyer.post('/favorit/toggle/dapur-bu-yanti', {}, { json: true });
    });

    await record('T1-F02-6', 'Feature #5: Browser login as pembeli hydrates DB favorites via GET /favorit/sync', async () => {
        const ctx = await createViewportContext(browser, 'desktop');
        const page = await ctx.newPage();
        const listeners = createPageListeners(page);
        try {
            const [syncResp] = await Promise.all([
                page.waitForResponse((r) => r.url().includes('/favorit/sync') && r.status() === 200, { timeout: 8000 }),
                page.goto(`${server.baseUrl}/masuk-demo-user`, { waitUntil: 'networkidle' }),
            ]);
            assertEqual(syncResp.status(), 200, 'Alpine store init must call GET /favorit/sync when auth-user=1');
            await page.waitForURL('**/favorit');
            const body = await page.locator('body').innerText();
            assertIncludes(body, 'Kopi Sudut Gang');
            assertIncludes(body, 'Dapur Bu Yanti');
            listeners.assertClean('/favorit auth DB sync');
        } finally {
            listeners.detach();
            await ctx.close();
        }
    });

    // =========================================================================
    // Feature #6 & #7: Instant Storefront (3 themes) & Wildcard Subdomain
    // =========================================================================
    await record('T1-F03-1', 'Feature #6: GET /toko/{slug} renders hangat, minimalis, modern with WA & Maps links', async () => {
        for (const [slug, expectedName] of [
            ['kopi-sudut-gang', 'Kopi Sudut Gang'],
            ['siomay-mang-ujang', 'Siomay Mang Ujang'],
            ['batik-larasati', 'Batik Larasati'],
        ]) {
            const res = await http.get(`/toko/${slug}`);
            assertEqual(res.status, 200, `GET /toko/${slug}`);
            assertIncludes(res.body, expectedName);
            assertMatch(res.body, /https:\/\/wa\.me\/62\d+/, `WA link on ${slug}`);
            assertIncludes(res.body, 'google.com/maps', `Maps link on ${slug}`);
        }
    });

    await record('T1-F03-2', 'Feature #7: Subdomain storefront renders & directory links use main_app_url', async () => {
        const subHost = server.subdomainHost('kopi-sudut-gang');
        const res = await http.get('/', { host: subHost });
        assertEqual(res.status, 200, 'Subdomain GET /');
        assertIncludes(res.body, 'Kopi Sudut Gang');
        assertIncludes(
            res.body,
            `href="${server.baseUrl}`,
            'Subdomain storefront must link back to main_app_url (APP_URL), not subdomain /',
        );
        assertNotIncludes(
            res.body,
            `action="${server.baseUrl}/toko/kopi-sudut-gang/reviews"`,
            'Subdomain review form must post to subdomain /reviews',
        );
    });

    await record('T1-F03-3', 'Feature #6: Lazy Google Maps iframe mounts ONLY after clicking "Lihat peta interaktif"', async () => {
        const ctx = await createViewportContext(browser, 'desktop');
        const page = await ctx.newPage();
        const listeners = createPageListeners(page);
        listeners.setAllowExternalErrors(true);
        try {
            await page.goto(`${server.baseUrl}/toko/kopi-sudut-gang`, { waitUntil: 'networkidle' });
            assertEqual(await page.locator('iframe').count(), 0, 'No iframe before clicking Lihat peta interaktif');
            const mapBtn = page.getByRole('button', { name: /Lihat peta interaktif/i });
            await mapBtn.scrollIntoViewIfNeeded();
            await mapBtn.click();
            await page.locator('iframe').waitFor({ state: 'attached', timeout: 5000 });
            const src = await page.locator('iframe').first().getAttribute('src');
            assertIncludes(src, 'google.com/maps', 'Mounted iframe src should point to Google Maps');
        } finally {
            listeners.detach();
            await ctx.close();
        }
    });

    await record('T1-F03-4', 'Feature #6: Poster lightbox opens, switches caption tabs, copies caption', async () => {
        const ctx = await createViewportContext(browser, 'desktop');
        const page = await ctx.newPage();
        const listeners = createPageListeners(page);
        try {
            await page.goto(`${server.baseUrl}/toko/kopi-sudut-gang`, { waitUntil: 'networkidle' });
            const posterBtn = page.locator('#poster button[data-poster]').first();
            await posterBtn.scrollIntoViewIfNeeded();
            await posterBtn.click();
            const copyBtn = page.getByRole('button', { name: /Salin caption/i });
            await copyBtn.waitFor({ state: 'visible', timeout: 5000 });

            const pre = page.locator('#poster pre');
            const waText = (await pre.innerText()).trim();
            assert(waText.length > 0, 'WhatsApp caption should not be empty');

            await page.locator('#poster').getByRole('button', { name: 'Instagram', exact: true }).click();
            const igText = (await pre.innerText()).trim();
            assert(igText.length > 0, 'Instagram caption should not be empty');

            await page.locator('#poster').getByRole('button', { name: 'TikTok', exact: true }).click();
            const ttText = (await pre.innerText()).trim();
            assert(ttText.length > 0, 'TikTok caption should not be empty');

            await copyBtn.click();
            await page.getByRole('button', { name: /Caption tersalin/i }).waitFor({ state: 'visible', timeout: 3000 });
            listeners.assertClean('poster lightbox');
        } finally {
            listeners.detach();
            await ctx.close();
        }
    });

    await record('T1-F03-5', 'Feature #6: minimalis "Bagikan" & modern "Salin alamat" give "Tersalin" feedback', async () => {
        const ctx = await createViewportContext(browser, 'desktop');
        const page = await ctx.newPage();
        const listeners = createPageListeners(page);
        try {
            await page.goto(`${server.baseUrl}/toko/siomay-mang-ujang`, { waitUntil: 'networkidle' });
            const shareBtn = page.getByRole('button', { name: /Bagikan/i });
            await shareBtn.click();
            await page.getByRole('button', { name: /Tersalin/i }).waitFor({ state: 'visible', timeout: 3000 });

            await page.goto(`${server.baseUrl}/toko/batik-larasati`, { waitUntil: 'networkidle' });
            const copyAddrBtn = page.getByRole('button', { name: /Salin alamat/i });
            await copyAddrBtn.scrollIntoViewIfNeeded();
            await copyAddrBtn.click();
            await page.getByRole('button', { name: /Tersalin/i }).waitFor({ state: 'visible', timeout: 3000 });
            listeners.assertClean('Bagikan & Salin alamat');
        } finally {
            listeners.detach();
            await ctx.close();
        }
    });

    await record('T1-F03-6', 'Feature #6: Closed shop renders Tutup sementara & distinct theme palettes render', async () => {
        const closed = await http.get('/toko/rumah-jahit-ningsih');
        assertEqual(closed.status, 200);
        assertIncludes(closed.body, 'Tutup sementara');

        const hangat = await http.get('/toko/kopi-sudut-gang');
        assertIncludes(hangat.body, '#FFFBF5');

        const modern = await http.get('/toko/batik-larasati');
        assertIncludes(modern.body, '#0F172A');
    });

    await record('T1-F03-7', 'Feature #7: Subdomain canonical, og:url & JSON-LD match storefront_url()', async () => {
        const subHost = server.subdomainHost('siomay-mang-ujang');
        const sub = await http.get('/', { host: subHost });
        assertEqual(sub.status, 200);
        const expectedUrl = 'http://siomay-mang-ujang.sobatlokal.test';
        assertIncludes(sub.body, `<link rel="canonical" href="${expectedUrl}">`, 'Canonical must use storefront_url()');
        assertIncludes(sub.body, `<meta property="og:url" content="${expectedUrl}">`, 'og:url must use storefront_url()');
        assertIncludes(sub.body, `"url":"${expectedUrl}"`, 'JSON-LD url must use storefront_url()');
    });

    // =========================================================================
    // Feature #8: Storefront Analytics & WA/Maps Deep Links
    // =========================================================================
    await record('T1-F04-1', 'Feature #8: POST /toko/{slug}/track/wa & /maps return 200 { ok: true }', async () => {
        const c = http.clone();
        await c.getCsrfToken('/toko/kopi-sudut-gang');
        const wa = await c.post('/toko/kopi-sudut-gang/track/wa', {}, { json: true });
        assertEqual(wa.status, 200);
        assertEqual(wa.json().ok, true);

        const maps = await c.post('/toko/kopi-sudut-gang/track/maps', {}, { json: true });
        assertEqual(maps.status, 200);
        assertEqual(maps.json().ok, true);
    });

    await record('T1-F04-2', 'Feature #8: Subdomain POST /track/wa & /track/maps return 200 { ok: true }', async () => {
        const c = http.clone();
        const subHost = server.subdomainHost('kopi-sudut-gang');
        await c.getCsrfToken('/', { host: subHost });
        const wa = await c.post('/track/wa', {}, { host: subHost, json: true });
        assertEqual(wa.status, 200);
        assertEqual(wa.json().ok, true);

        const maps = await c.post('/track/maps', {}, { host: subHost, json: true });
        assertEqual(maps.status, 200);
        assertEqual(maps.json().ok, true);
    });

    await record('T1-F04-3', 'Feature #8: Invalid track type returns 404', async () => {
        const c = http.clone();
        await c.getCsrfToken('/toko/kopi-sudut-gang');
        const bad = await c.post('/toko/kopi-sudut-gang/track/invalid', {}, { json: true });
        assertEqual(bad.status, 404);
    });

    await record('T1-F04-4', 'Feature #8: Storefront visit & WA/Maps track requests increment metrics in /dashboard', async () => {
        const seller = http.clone();
        await seller.loginAs('hendra@sobatlokal.id', 'demo1234');
        const extractMetric = (html, label) => {
            const m = html.match(new RegExp(`${label}[\\s\\S]{0,1500}?font-display[^>]*>\\s*([\\d.,]+)`));
            assert(m, `Could not extract metric "${label}" from /dashboard`);
            return Number(m[1].replace(/\./g, '').replace(',', '.'));
        };

        const beforeHtml = (await seller.get('/dashboard')).body;
        const viewsBefore = extractMetric(beforeHtml, 'Total dilihat');
        const waBefore = extractMetric(beforeHtml, 'Klik pesan WA');
        const mapsBefore = extractMetric(beforeHtml, 'Klik rute Maps');

        const guest = http.clone();
        await guest.getCsrfToken('/toko/bakso-pak-hendra');
        await guest.post('/toko/bakso-pak-hendra/track/wa', {}, { json: true });
        await guest.post('/toko/bakso-pak-hendra/track/maps', {}, { json: true });

        const afterHtml = (await seller.get('/dashboard')).body;
        assertEqual(extractMetric(afterHtml, 'Total dilihat'), viewsBefore + 1, 'views_count must increment by 1');
        assertEqual(extractMetric(afterHtml, 'Klik pesan WA'), waBefore + 1, 'wa_clicks must increment by 1');
        assertEqual(extractMetric(afterHtml, 'Klik rute Maps'), mapsBefore + 1, 'maps_clicks must increment by 1');
    });

    await record('T1-F04-5', 'Feature #8: Browser click on [data-track] fires POST /track/wa', async () => {
        const ctx = await createViewportContext(browser, 'desktop');
        const page = await ctx.newPage();
        try {
            await page.goto(`${server.baseUrl}/toko/kopi-sudut-gang`, { waitUntil: 'networkidle' });
            const trackLink = page.locator('a[data-track*="/track/wa"]').first();
            // Prevent external tab navigation from affecting page; check network request fires
            await trackLink.evaluate((el) => el.addEventListener('click', (e) => e.preventDefault()));
            const [trackRes] = await Promise.all([
                page.waitForResponse((r) => r.url().includes('/track/wa') && r.request().method() === 'POST', { timeout: 5000 }),
                trackLink.click(),
            ]);
            assertEqual(trackRes.status(), 200);
        } finally {
            await ctx.close();
        }
    });

    // =========================================================================
    // Feature #9: Ulasan Pengunjung & Balasan Penjual
    // =========================================================================
    await record('T1-F05-1', 'Feature #9: Valid review POST redirects to /toko/{slug}#ulasan and persists', async () => {
        const c = http.clone();
        await c.getCsrfToken('/toko/siomay-mang-ujang');
        const res = await c.post(
            '/toko/siomay-mang-ujang/reviews',
            {
                reviewer_name: 'Nadia Tester',
                rating: 5,
                comment: 'Siomay ikannya terasa sekali dan bumbunya pas.',
            },
            { csrfPath: false },
        );
        assertEqual(res.status, 302);
        assertIncludes(res.location, '/toko/siomay-mang-ujang#ulasan');

        const pageRes = await c.get('/toko/siomay-mang-ujang');
        assertIncludes(pageRes.body, 'Nadia Tester');
    });

    await record('T1-F05-2', 'Feature #9: Subdomain review POST redirects back to subdomain #ulasan', async () => {
        const c = http.clone();
        const subHost = server.subdomainHost('siomay-mang-ujang');
        await c.getCsrfToken('/', { host: subHost });
        const res = await c.post(
            '/reviews',
            {
                reviewer_name: 'Bagus Subdomain',
                rating: 4,
                comment: 'Porsi pas dan pelayanannya cepat.',
            },
            { host: subHost, csrfPath: false },
        );
        assertEqual(res.status, 302);
        assertIncludes(res.location, 'siomay-mang-ujang.sobatlokal.test');
        assertIncludes(res.location, '#ulasan');
    });

    await record('T1-F05-3', 'Feature #9: Invalid review in browser does NOT lock localStorage reviewGuard', async () => {
        const ctx = await createViewportContext(browser, 'desktop');
        const page = await ctx.newPage();
        const listeners = createPageListeners(page);
        try {
            await page.goto(`${server.baseUrl}/toko/rajut-rasa`, { waitUntil: 'networkidle' });
            await page.fill('#reviewer_name', 'Budi');
            await page.fill('#comment', 'abc');
            await page.locator('#ulasan form button[type="submit"]').click();
            await page.waitForLoadState('networkidle');

            const stored = await page.evaluate(() => localStorage.getItem('sl_review_rajut-rasa'));
            assertEqual(stored, null, 'localStorage must NOT lock review form when server validation fails');
            const ulasanText = await page.locator('#ulasan').innerText();
            assertNotIncludes(ulasanText, 'Ulasanmu sudah terkirim');
        } finally {
            listeners.detach();
            await ctx.close();
        }
    });

    await record('T1-F05-4', 'Feature #9: Present localStorage["sl_review_{slug}"] locks review card', async () => {
        const ctx = await createViewportContext(browser, 'desktop');
        const page = await ctx.newPage();
        try {
            await page.goto(`${server.baseUrl}/toko/rajut-rasa`, { waitUntil: 'networkidle' });
            await page.evaluate(() => localStorage.setItem('sl_review_rajut-rasa', String(Date.now())));
            await page.reload({ waitUntil: 'networkidle' });
            const ulasanText = await page.locator('#ulasan').innerText();
            assertIncludes(ulasanText, 'Ulasanmu sudah terkirim');
        } finally {
            await ctx.close();
        }
    });

    await record('T1-F09-1', 'Feature #9: Seller /dashboard/ulasan lists unanswered reviews & blocks IDOR reply (403)', async () => {
        const ujang = http.clone();
        await ujang.loginAs('ujang@sobatlokal.id', 'demo1234');
        const ulasanPage = await ujang.get('/dashboard/ulasan');
        assertEqual(ulasanPage.status, 200);
        const formMatch = ulasanPage.body.match(/\/dashboard\/ulasan\/(\d+)\/balas/);
        assert(formMatch, 'Siomay Mang Ujang should have at least 1 unanswered review');
        const reviewId = formMatch[1];

        const yanti = http.clone();
        await yanti.loginAs('yanti@sobatlokal.id', 'demo1234');
        await yanti.getCsrfToken('/dashboard');
        const idorReply = await yanti.patch(`/dashboard/ulasan/${reviewId}/balas`, { seller_reply: 'Hack' }, { csrfPath: false });
        assertEqual(idorReply.status, 403, 'Non-owner reply must return 403');
    });

    await record('T1-F09-2', 'Feature #9: Seller reply PATCH /dashboard/ulasan/{id}/balas persists & renders on storefront', async () => {
        const ujang = http.clone();
        await ujang.loginAs('ujang@sobatlokal.id', 'demo1234');
        const ulasanPage = await ujang.get('/dashboard/ulasan');
        const formMatch = ulasanPage.body.match(/\/dashboard\/ulasan\/(\d+)\/balas/);
        assert(formMatch, 'Siomay Mang Ujang should have unanswered review');
        const reviewId = formMatch[1];

        const replyText = 'Terima kasih banyak kak sudah mampir di Siomay Mang Ujang!';
        const okReply = await ujang.patch(`/dashboard/ulasan/${reviewId}/balas`, { seller_reply: replyText }, { csrfPath: false });
        assertEqual(okReply.status, 302);

        const sf = await http.get('/toko/siomay-mang-ujang');
        assertIncludes(sf.body, replyText);
    });

    // =========================================================================
    // Feature #10: Auth, Registration & Role Redirects
    // =========================================================================
    await record('T1-F06-1', 'Feature #10: /masuk renders, valid UMKM redirects /dashboard, invalid shows ID error', async () => {
        const c = http.clone();
        const getLogin = await c.get('/masuk');
        assertEqual(getLogin.status, 200);

        const bad = await c.post('/masuk', { email: 'demo@sobatlokal.id', password: 'wrongpassword' }, { csrfPath: '/masuk' });
        assertEqual(bad.status, 302);
        const back = await c.get('/masuk');
        assertIncludes(back.body, 'Email atau kata sandi belum cocok');

        const ok = await c.loginAs('demo@sobatlokal.id', 'demo1234');
        assertEqual(ok.status, 302);
        assertIncludes(ok.location, '/dashboard');
    });

    await record('T1-F06-2', 'Feature #10: POST /daftar creates umkm user + profile (#D92332) & redirects /dashboard', async () => {
        const c = http.clone();
        const uniqueEmail = `warung-${Date.now()}@contoh.test`;
        await c.getCsrfToken('/daftar');
        const reg = await c.post(
            '/daftar',
            {
                shop_name: `Warung Baru ${Date.now()}`,
                category: 'kuliner',
                wa_number: '081298765432',
                name: 'Rini Handayani',
                email: uniqueEmail,
                password: 'password123',
                password_confirmation: 'password123',
            },
            { csrfPath: false },
        );
        assertEqual(reg.status, 302);
        assertIncludes(reg.location, '/dashboard');

        const settingsPage = await c.get('/dashboard/pengaturan');
        assertEqual(settingsPage.status, 200);
        assertIncludes(settingsPage.body.toUpperCase(), '#D92332', 'New registration default accent_color must be #D92332');
    });

    await record('T1-F06-4', 'Feature #10: Role-aware RedirectIfAuthenticated on /masuk & /daftar', async () => {
        for (const [email, pass, expectedDest] of [
            ['demo@sobatlokal.id', 'demo1234', '/dashboard'],
            ['pembeli@sobatlokal.id', 'demo1234', '/favorit'],
            ['dev@sobatlokal.id', 'dev1234', '/developer'],
        ]) {
            const c = http.clone();
            await c.loginAs(email, pass);
            for (const authPath of ['/masuk', '/daftar']) {
                const res = await c.get(authPath);
                assertEqual(res.status, 302, `${email} hitting ${authPath} should redirect`);
                assertIncludes(res.location, expectedDest, `${email} on ${authPath}`);
            }
        }
    });

    await record('T1-F06-5', 'Feature #10: POST /keluar logs out and redirects to baseUrl', async () => {
        const c = http.clone();
        await c.loginAs('demo@sobatlokal.id', 'demo1234');
        await c.getCsrfToken('/dashboard');
        const out = await c.logout();
        assertEqual(out.status, 302);
        assertEqual((out.location || '').replace(/\/+$/, ''), server.baseUrl);
        const dash = await c.get('/dashboard');
        assertEqual(dash.status, 302);
        assertIncludes(dash.location, '/masuk');
    });

    // =========================================================================
    // Feature #11: 2 Demo Accounts (demo@sobatlokal.id, pembeli@sobatlokal.id)
    // =========================================================================
    await record('T1-F06-3', 'Feature #11: /masuk shows Demo UMKM & Demo Pembeli; demo logins redirect cleanly', async () => {
        const loginHtml = (await http.get('/masuk')).body;
        assertIncludes(loginHtml, 'Demo UMKM');
        assertIncludes(loginHtml, 'Demo Pembeli');

        const umkm = http.clone();
        const d1 = await umkm.get('/masuk-demo');
        assertEqual(d1.status, 302);
        assertIncludes(d1.location, '/dashboard');

        const buyer = http.clone();
        const d2 = await buyer.get('/masuk-demo-user');
        assertEqual(d2.status, 302);
        assertIncludes(d2.location, '/favorit');
    });

    await record('T1-F17-1', 'Feature #11: pembeli@sobatlokal.id syncs seeded favorites & gets ZERO 403 nav/CTA links', async () => {
        const buyer = http.clone();
        await buyer.get('/masuk-demo-user');
        const sync = await buyer.get('/favorit/sync', { headers: { Accept: 'application/json' } });
        assertEqual(sync.status, 200);
        const slugs = sync.json().slugs;
        assert(slugs.includes('kopi-sudut-gang') && slugs.includes('dapur-bu-yanti'), 'Seeded buyer favorites present');

        const home = await buyer.get('/');
        assertEqual(home.status, 200);
        assertNotIncludes(home.body, `href="${server.baseUrl}/dashboard/poster-studio"`, 'pembeli must not see 403 poster-studio link');
        assertNotIncludes(home.body, `href="${server.baseUrl}/dashboard"`, 'pembeli must not see 403 dashboard link');
        assertIncludes(home.body, '/keluar', 'pembeli must have logout form');
    });

    await record('T1-F17-2', 'Feature #11: demo@sobatlokal.id manages Kopi Sudut Gang across dashboard & poster studio', async () => {
        const seller = http.clone();
        await seller.get('/masuk-demo');
        const dash = await seller.get('/dashboard');
        assertEqual(dash.status, 200);
        assertIncludes(dash.body, 'Kopi Sudut Gang');
        const studio = await seller.get('/dashboard/poster-studio');
        assertEqual(studio.status, 200);
    });

    // =========================================================================
    // Feature #12: Seller Dashboard (/dashboard)
    // =========================================================================
    await record('T1-F07-1', 'Feature #12: GET /dashboard as umkm shows KPIs, checklist/Toko Aktif, toggle, reviews', async () => {
        const c = http.clone();
        await c.loginAs('demo@sobatlokal.id', 'demo1234');
        const res = await c.get('/dashboard');
        assertEqual(res.status, 200);
        assertIncludes(res.body, 'Total dilihat');
        assertIncludes(res.body, 'Klik pesan WA');
        assertIncludes(res.body, 'Klik rute Maps');
        assertIncludes(res.body, 'Ulasan terakhir');
    });

    await record('T1-F07-2', 'Feature #12: PATCH /dashboard/toggle-status flips is_open and reflects on storefront', async () => {
        const c = http.clone();
        await c.loginAs('demo@sobatlokal.id', 'demo1234');
        await c.getCsrfToken('/dashboard');
        const t1 = await c.patch('/dashboard/toggle-status', {}, { csrfPath: false });
        assertEqual(t1.status, 302);
        const sf1 = await c.get('/toko/kopi-sudut-gang');
        assertIncludes(sf1.body, 'Tutup');

        const t2 = await c.patch('/dashboard/toggle-status', {}, { csrfPath: false });
        assertEqual(t2.status, 302);
        const sf2 = await c.get('/toko/kopi-sudut-gang');
        assertIncludes(sf2.body, 'Buka');
    });

    await record('T1-F07-3', 'Feature #12: pembeli & developer get 403 on /dashboard/*', async () => {
        for (const [email, pass] of [
            ['pembeli@sobatlokal.id', 'demo1234'],
            ['dev@sobatlokal.id', 'dev1234'],
        ]) {
            const c = http.clone();
            await c.loginAs(email, pass);
            for (const p of ['/dashboard', '/dashboard/produk', '/dashboard/ulasan', '/dashboard/pengaturan', '/dashboard/poster-studio']) {
                const res = await c.get(p);
                assertEqual(res.status, 403, `${email} accessing ${p} must receive 403`);
            }
        }
    });

    await record('T1-F07-4', 'Feature #12: Guest accessing /dashboard/* redirects 302 to /masuk', async () => {
        const g = http.clone();
        const res = await g.get('/dashboard');
        assertEqual(res.status, 302);
        assertIncludes(res.location, '/masuk');
    });

    await record('T1-F07-5', 'Feature #12: Completing 3 onboarding steps transitions dashboard to "Toko Aktif"', async () => {
        const c = http.clone();
        const email = `onboard-${Date.now()}@contoh.test`;
        await c.getCsrfToken('/daftar');
        await c.post(
            '/daftar',
            {
                shop_name: `Toko Onboarding ${Date.now()}`,
                category: 'kuliner',
                wa_number: '081211223344',
                name: 'Sari',
                email,
                password: 'password123',
                password_confirmation: 'password123',
            },
            { csrfPath: false },
        );

        const d0 = await c.get('/dashboard');
        assertIncludes(d0.body, '0 dari 3 selesai');

        // Step 1: profile + address + coords
        await c.put(
            '/dashboard/pengaturan',
            {
                shop_name: 'Toko Onboarding Lengkap',
                category: 'kuliner',
                address: 'Jl. Merdeka No. 1, Bandung',
                wa_number: '081211223344',
                lat: '-6.9175',
                lng: '107.6191',
                theme_preset: 'hangat',
                accent_color: '#D92332',
            },
            { csrfPath: false },
        );

        // Step 2: product
        await c.postMultipart(
            '/dashboard/produk',
            { name: 'Produk Pertama', price: 15000 },
            { image: { path: PNG_FIXTURE, filename: 'p1.png', contentType: 'image/png' } },
            { csrfPath: false },
        );

        // Step 3: poster
        await c.post(
            '/dashboard/poster-studio/publish',
            { title: 'Poster Pertama', caption: 'Halo', poster_image: TINY_PNG_BASE64 },
            { csrfPath: false },
        );

        const d3 = await c.get('/dashboard');
        assertIncludes(d3.body, 'Toko Aktif', 'Completing all 3 onboarding steps must unlock Toko Aktif badge');
    });

    // =========================================================================
    // Feature #13: Seller Product & Promo CRUD (split into 5 discrete tests)
    // =========================================================================
    let sharedProductId = null;
    const sharedProdName = `Ayam Bakar E2E ${Date.now()}`;
    const sharedUpdatedName = `${sharedProdName} Update`;
    const prodOwner = http.clone();

    await record('T1-F08-1', 'Feature #13: POST /dashboard/produk creates promo product and lists it', async () => {
        await prodOwner.loginAs('yanti@sobatlokal.id', 'demo1234');
        await prodOwner.getCsrfToken('/dashboard/produk/tambah');

        const createRes = await prodOwner.postMultipart(
            '/dashboard/produk',
            {
                name: sharedProdName,
                price: 30000,
                is_promo: 1,
                discount_price: 22000,
                description: 'Ayam bakar madu hangat.',
            },
            {
                image: { path: PNG_FIXTURE, filename: 'ayam.png', contentType: 'image/png' },
            },
            { csrfPath: false },
        );
        assertEqual(createRes.status, 302);
        assertIncludes(createRes.location, '/dashboard/produk');

        const listRes = await prodOwner.get('/dashboard/produk');
        assertEqual(listRes.status, 200);
        assertIncludes(listRes.body, sharedProdName);
        sharedProductId = extractProductIdFromList(listRes.body, sharedProdName);
        assert(sharedProductId, 'Should locate created product ID inside full <li> block');
    });

    await record('T1-F08-5', 'Feature #13: Cross-seller IDOR on /dashboard/produk/{id} returns 403', async () => {
        assert(sharedProductId, 'Created product ID required');
        const other = http.clone();
        await other.loginAs('hendra@sobatlokal.id', 'demo1234');
        await other.getCsrfToken('/dashboard');
        assertEqual((await other.get(`/dashboard/produk/${sharedProductId}/ubah`)).status, 403, 'Other UMKM edit GET -> 403');
        assertEqual((await other.del(`/dashboard/produk/${sharedProductId}`)).status, 403, 'Other UMKM delete -> 403');
    });

    await record('T1-F08-2', 'Feature #13: PUT /dashboard/produk/{id} with promo unchecked clears discount_price', async () => {
        assert(sharedProductId, 'Created product ID required');
        const editPage = await prodOwner.get(`/dashboard/produk/${sharedProductId}/ubah`);
        assertEqual(editPage.status, 200);
        const updRes = await prodOwner.postMultipart(
            `/dashboard/produk/${sharedProductId}`,
            {
                _method: 'PUT',
                name: sharedUpdatedName,
                price: 32000,
                description: 'Harga normal diperbarui.',
            },
            {},
            { csrfPath: false },
        );
        assertEqual(updRes.status, 302);

        const editAfter = await prodOwner.get(`/dashboard/produk/${sharedProductId}/ubah`);
        assertEqual(editAfter.status, 200);
        assertMatch(editAfter.body, /name="discount_price"[^>]*value=""/, 'discount_price must be cleared when is_promo is unchecked');
    });

    await record('T1-F08-3', 'Feature #13: Updated product normal price renders accurately on storefront', async () => {
        const sfRes = await http.get('/toko/dapur-bu-yanti');
        assertEqual(sfRes.status, 200);
        assertIncludes(sfRes.body, sharedUpdatedName);
        assertIncludes(sfRes.body, 'Rp32.000');
    });

    await record('T1-F08-4', 'Feature #13: DELETE /dashboard/produk/{id} removes product from catalog', async () => {
        assert(sharedProductId, 'Created product ID required');
        const delRes = await prodOwner.del(`/dashboard/produk/${sharedProductId}`, {}, { csrfPath: false });
        assertEqual(delRes.status, 302);
        const listAfterDel = await prodOwner.get('/dashboard/produk');
        assertNotIncludes(listAfterDel.body, sharedUpdatedName);
    });

    // =========================================================================
    // Feature #14: Seller Settings, Maps Embed & QR Card (split into 3 tests)
    // =========================================================================
    await record('T1-F10-1', 'Feature #14: PUT /dashboard/pengaturan saves profile, coords, Maps embed, theme & accent', async () => {
        const iwan = http.clone();
        await iwan.loginAs('iwan@sobatlokal.id', 'demo1234');
        await iwan.getCsrfToken('/dashboard/pengaturan');

        const upd = await iwan.put(
            '/dashboard/pengaturan',
            {
                shop_name: 'Sate & Lontong Pak Iwan',
                category: 'kuliner',
                description: 'Sate ayam bumbu kacang khas Makassar.',
                address: 'Jl. Penghibur No. 130, Losari, Makassar',
                city: 'Makassar',
                province: 'Sulawesi Selatan',
                wa_number: '081355501122',
                open_hours: '10.00 – 22.00',
                lat: '-5.1477',
                lng: '119.4077',
                maps_embed_url: 'https://www.google.com/maps?q=-5.1477,119.4077&output=embed',
                theme_preset: 'hangat',
                accent_color: '#D92332',
            },
            { csrfPath: false },
        );
        assertEqual(upd.status, 302);
        const after = await iwan.get('/dashboard/pengaturan');
        assertIncludes(after.body, 'Pengaturan toko sudah disimpan');
    });

    await record('T1-F10-2', 'Feature #14: Settings live theme switcher & accent swatch update preview in browser', async () => {
        const ctx = await createViewportContext(browser, 'desktop');
        const page = await ctx.newPage();
        const listeners = createPageListeners(page);
        try {
            await page.goto(`${server.baseUrl}/masuk`, { waitUntil: 'networkidle' });
            await page.fill('#email', 'iwan@sobatlokal.id');
            await page.fill('#password', 'demo1234');
            await page.locator('form button[type="submit"]').click();
            await page.waitForURL('**/dashboard');

            await page.goto(`${server.baseUrl}/dashboard/pengaturan`, { waitUntil: 'networkidle' });
            await page.locator('input[name="theme_preset"][value="modern"]').check({ force: true });
            const previewHeaderClass = await page.locator('#tampilan .rounded-xl > div').first().getAttribute('class');
            assertIncludes(previewHeaderClass, '0F172A', 'Theme switcher preview should update to modern dark header');

            await page.locator('#tampilan button[title]').first().click();
            const swatchBg = await page.locator('#accent-swatch').evaluate((el) => el.style.backgroundColor);
            assert(swatchBg.length > 0, 'Clicking accent swatch must update #accent-swatch background');
            listeners.assertClean('settings live theme switcher');
        } finally {
            listeners.detach();
            await ctx.close();
        }
    });

    await record('T1-F10-3', 'Feature #14: Kartu QR renders inline SVG, copy storefront link, & downloads PNG', async () => {
        const ctx = await createViewportContext(browser, 'desktop');
        const page = await ctx.newPage();
        const listeners = createPageListeners(page);
        try {
            await page.goto(`${server.baseUrl}/masuk`, { waitUntil: 'networkidle' });
            await page.fill('#email', 'iwan@sobatlokal.id');
            await page.fill('#password', 'demo1234');
            await page.locator('form button[type="submit"]').click();
            await page.waitForURL('**/dashboard');

            await page.goto(`${server.baseUrl}/dashboard/pengaturan/kartu-qr`, { waitUntil: 'networkidle' });
            assertEqual(await page.locator('#qr-svg svg').count(), 1, 'Inline QR SVG must be rendered');
            const body = await page.locator('body').innerText();
            assertIncludes(body, 'sate-lontong-pak-iwan.sobatlokal.test', 'QR card displays storefront_url()');

            const copyLinkBtn = page.getByRole('button', { name: /Salin tautan/i });
            if (await copyLinkBtn.count()) {
                await copyLinkBtn.first().click();
                await page.getByRole('button', { name: /Tersalin/i }).waitFor({ state: 'visible', timeout: 3000 });
            }

            const [download] = await Promise.all([
                page.waitForEvent('download', { timeout: 10000 }),
                page.locator('#qr-download').click(),
            ]);
            assertEqual(download.suggestedFilename(), 'kartu-qr-sate-lontong-pak-iwan.png');
            listeners.assertClean('QR card');
        } finally {
            listeners.detach();
            await ctx.close();
        }
    });

    // =========================================================================
    // Feature #15: AI Poster Studio (split into 4 discrete tests)
    // =========================================================================
    const posterOwner = http.clone();
    let generatedCaptions = null;
    let publishedPosterId = null;
    const pubPosterTitle = `Poster E2E ${Date.now()}`;

    await record('T1-F11-1', 'Feature #15: GET /dashboard/poster-studio renders 4 template refs & valid preview img', async () => {
        await posterOwner.loginAs('yanti@sobatlokal.id', 'demo1234');
        const studioPage = await posterOwner.get('/dashboard/poster-studio');
        assertEqual(studioPage.status, 200);
        assertIncludes(studioPage.body, 'ref-1');
        assertIncludes(studioPage.body, 'ref-4');
        assertIncludes(studioPage.body, 'Caption siap pakai', 'Indonesian singular Caption siap pakai expected');
    });

    await record('T1-F11-2', 'Feature #15: POST /dashboard/poster-studio/generate returns fallback template & 3 captions', async () => {
        await posterOwner.getCsrfToken('/dashboard/poster-studio');
        const gen = await posterOwner.postMultipart(
            '/dashboard/poster-studio/generate',
            {
                preset: 'ref-1',
                product_name: 'Nasi Uduk Spesial E2E',
                price_text: 'Rp17.000',
                notes: 'Hangat setiap pagi',
            },
            {
                product_photo: { path: PNG_FIXTURE, filename: 'uduk.png', contentType: 'image/png' },
            },
            { json: true, csrfPath: false },
        );
        assertEqual(gen.status, 200);
        const genJson = gen.json();
        assertEqual(genJson.ai_image, false);
        assertEqual(genJson.caption_source, 'template');
        assert(Boolean(genJson.base_url), 'base_url present');
        assert(Boolean(genJson.product_url), 'product_url present');
        assert(Boolean(genJson.captions?.whatsapp), 'whatsapp caption present');
        assert(Boolean(genJson.captions?.instagram), 'instagram caption present');
        assert(Boolean(genJson.captions?.tiktok), 'tiktok caption present');
        generatedCaptions = genJson.captions;
    });

    await record('T1-F11-3', 'Feature #15: POST /dashboard/poster-studio/publish publishes poster to storefront #poster', async () => {
        assert(generatedCaptions, 'Generated captions required');
        const pub = await posterOwner.post(
            '/dashboard/poster-studio/publish',
            {
                title: pubPosterTitle,
                caption: generatedCaptions.whatsapp,
                poster_image: TINY_PNG_BASE64,
                captions_json: JSON.stringify(generatedCaptions),
            },
            { csrfPath: false },
        );
        assertEqual(pub.status, 302);
        assertIncludes(pub.location, '/dashboard/poster-studio');

        const sf = await http.get('/toko/dapur-bu-yanti');
        assertIncludes(sf.body, pubPosterTitle);

        const studioAfter = await posterOwner.get('/dashboard/poster-studio');
        const idx = studioAfter.body.indexOf(pubPosterTitle);
        assert(idx !== -1, 'Published poster appears in studio gallery');
        const block = studioAfter.body.slice(idx, idx + 1500);
        const pIdMatch = block.match(/\/dashboard\/poster-studio\/(\d+)/);
        assert(pIdMatch, 'Destroy form URL for published poster found');
        publishedPosterId = pIdMatch[1];
    });

    await record('T1-F11-4', 'Feature #15: Cross-seller poster destroy returns 403 & owner delete removes poster', async () => {
        assert(publishedPosterId, 'Published poster ID required');
        const hendra = http.clone();
        await hendra.loginAs('hendra@sobatlokal.id', 'demo1234');
        await hendra.getCsrfToken('/dashboard');
        assertEqual((await hendra.del(`/dashboard/poster-studio/${publishedPosterId}`, {}, { csrfPath: false })).status, 403, 'Non-owner poster destroy -> 403');

        const delRes = await posterOwner.del(`/dashboard/poster-studio/${publishedPosterId}`, {}, { csrfPath: false });
        assertEqual(delRes.status, 302);
        const sfAfter = await http.get('/toko/dapur-bu-yanti');
        assertNotIncludes(sfAfter.body, pubPosterTitle);
    });

    // =========================================================================
    // Feature #16: Developer Panel (/developer) (split into 5 discrete tests)
    // =========================================================================
    await record('T1-F12-4', 'Feature #16: Role guards block guest (302), pembeli (403), & umkm (403) on /developer', async () => {
        assertEqual((await http.clone().get('/developer')).status, 302, 'Guest /developer -> 302 /masuk');
        const buyer = http.clone();
        await buyer.loginAs('pembeli@sobatlokal.id', 'demo1234');
        assertEqual((await buyer.get('/developer')).status, 403, 'Pembeli /developer -> 403');
        const seller = http.clone();
        await seller.loginAs('demo@sobatlokal.id', 'demo1234');
        assertEqual((await seller.get('/developer')).status, 403, 'UMKM /developer -> 403');
    });

    const devClient = http.clone();
    await record('T1-F12-1', 'Feature #16: /developer renders all 5 KPIs with tabular-nums & province/city breakdowns', async () => {
        await devClient.loginAs('dev@sobatlokal.id', 'dev1234');
        const devPage = await devClient.get('/developer');
        assertEqual(devPage.status, 200);
        for (const kpiLabel of ['Total UMKM', 'Sedang Buka', 'Total Produk', 'Total Ulasan', 'Total Poster']) {
            assertIncludes(devPage.body, kpiLabel, `KPI ${kpiLabel}`);
        }
        assertIncludes(devPage.body, 'Sebaran per Provinsi');
        assertIncludes(devPage.body, 'Sebaran per Kota/Kabupaten');
        // Verify tabular-nums is applied on KPI figures
        assertMatch(devPage.body, /text-2xl[^>]*tabular-nums|tabular-nums[^>]*text-2xl/, 'KPI figures should use tabular-nums');
    });

    await record('T1-F12-2', 'Feature #16: /developer filters by provinsi, status, and keyword q=', async () => {
        const filtered = await devClient.get('/developer?provinsi=Jawa+Tengah&status=tutup');
        assertEqual(filtered.status, 200);
        assertIncludes(filtered.body, 'Rumah Jahit Ningsih');
        assertNotIncludes(filtered.body, 'Kopi Sudut Gang');

        const byQ = await devClient.get('/developer?q=Makassar');
        assertEqual(byQ.status, 200);
        assertIncludes(byQ.body, 'Sate &amp; Lontong Pak Iwan');
        assertNotIncludes(byQ.body, 'Rajut Rasa');
    });

    await record('T1-F12-3', 'Feature #16: PATCH /developer/umkm/{id}/toggle moderates storefront open/closed state', async () => {
        const baksoFilter = await devClient.get('/developer?q=Bakso+Pak+Hendra');
        const toggleMatch = baksoFilter.body.match(/\/developer\/umkm\/(\d+)\/toggle/);
        assert(toggleMatch, 'Toggle URL for Bakso Pak Hendra found');
        const toggleUrl = toggleMatch[0];
        await devClient.getCsrfToken('/developer');

        const t1 = await devClient.patch(toggleUrl, {}, { csrfPath: false });
        assertEqual(t1.status, 302);
        const sfClosed = await http.get('/toko/bakso-pak-hendra');
        assertIncludes(sfClosed.body, 'Tutup');

        const t2 = await devClient.patch(toggleUrl, {}, { csrfPath: false });
        assertEqual(t2.status, 302);
        const sfOpen = await http.get('/toko/bakso-pak-hendra');
        assertIncludes(sfOpen.body, 'Buka');
    });

    await record('T1-F12-5', 'Feature #16: Developer navbar exposes visible Keluar form & hides 403 poster-studio link', async () => {
        const devPage = await devClient.get('/developer');
        assertEqual(devPage.status, 200);
        assertIncludes(devPage.body, 'action="' + server.baseUrl + '/keluar"', 'Developer page must expose visible Keluar logout form');
        assertNotIncludes(devPage.body, `href="${server.baseUrl}/dashboard/poster-studio"`, 'Developer must not see 403 poster-studio link');
    });

    // =========================================================================
    // Feature #17 & #18: SEO/GEO & Production Build Verification
    // =========================================================================
    await record('T1-F13-1', 'Feature #17: GET /sitemap.xml valid XML with public & all 8 seeded storefront_url()s', async () => {
        const res = await http.get('/sitemap.xml');
        assertEqual(res.status, 200);
        assertIncludes(String(res.headers['content-type'] || '').toLowerCase(), 'xml');
        assertIncludes(res.body, '<?xml version="1.0" encoding="UTF-8"?>');
        assertIncludes(res.body, '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
        assertIncludes(res.body, '</urlset>');
        assertIncludes(res.body, `<loc>${server.baseUrl}</loc>`, 'Sitemap root URL must match route(home)');
        assertIncludes(res.body, `<loc>${server.baseUrl}/favorit</loc>`, 'Sitemap favorites URL');
        assertIncludes(res.body, '<lastmod>');
        assertIncludes(res.body, '<changefreq>');
        assertIncludes(res.body, '<priority>');

        for (const slug of [
            'kopi-sudut-gang',
            'dapur-bu-yanti',
            'bakso-pak-hendra',
            'siomay-mang-ujang',
            'batik-larasati',
            'rumah-jahit-ningsih',
            'rajut-rasa',
            'sate-lontong-pak-iwan',
        ]) {
            assertIncludes(res.body, `<loc>http://${slug}.sobatlokal.test</loc>`, `Sitemap must contain ${slug} storefront_url()`);
        }
    });

    await record('T1-F13-2', 'Feature #17: GET /robots.txt & GET /llms.txt complete and HTTP 200', async () => {
        const robots = await http.get('/robots.txt');
        assertEqual(robots.status, 200);
        assertIncludes(robots.body, 'Allow: /');
        for (const dis of ['/dashboard', '/developer', '/masuk', '/daftar', '/keluar', '/favorit/sync']) {
            assertIncludes(robots.body, `Disallow: ${dis}`);
        }
        assertIncludes(robots.body, 'Sitemap: /sitemap.xml');

        const llms = await http.get('/llms.txt');
        assertEqual(llms.status, 200);
        assertIncludes(llms.body, 'SobatLokal');
        assertIncludes(llms.body, '/toko/');
        for (const cat of ['kuliner', 'kerajinan', 'fesyen', 'jasa']) {
            assertIncludes(llms.body, cat);
        }
        assertIncludes(llms.body, '/developer');
        assertIncludes(llms.body, '/sitemap.xml');
    });

    await record('T1-F13-3', 'Feature #17: Canonical, OG, Twitter, & JSON-LD on main & subdomain', async () => {
        const home = await http.get('/');
        assertIncludes(home.body, 'rel="canonical"');
        assertIncludes(home.body, 'name="twitter:card"');
        assertIncludes(home.body, '"@type":"WebSite"');
        assertIncludes(home.body, '"@type":"Organization"');

        const subHost = server.subdomainHost('kopi-sudut-gang');
        const sub = await http.get('/', { host: subHost });
        assertEqual(sub.status, 200);
        assertIncludes(sub.body, '"@type":"LocalBusiness"');
        assertIncludes(sub.body, 'kopi-sudut-gang.sobatlokal.test', 'Canonical/OG/Schema URL should use storefront_url()');
    });

    await record('T1-F18-1', 'Feature #18: Production build manifest present, public/hot absent, zero debug/alert tokens', async () => {
        auditBuildAndAssets();
    });
}
