import path from 'node:path';
import { HttpClient } from '../lib/http.mjs';
import { createViewportContext } from '../lib/browser.mjs';
import {
    assert,
    assertEqual,
    assertIncludes,
    assertNotIncludes,
    createPageListeners,
    auditCurrentPage,
} from '../lib/assertions.mjs';
import { ROOT_DIR } from '../lib/server.mjs';

const PNG_FIXTURE = path.join(ROOT_DIR, 'tests', 'e2e', 'fixtures', 'sample-product.png');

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

export async function runTier3({ server, browser, record }) {
    const http = new HttpClient(server);

    await record('T3-01', 'Combinatorial #1/#2/#3: Directory filters (kategori x promo x buka x provinsi x kota x urut)', async () => {
        const cases = [
            {
                qs: '?kategori=kuliner&promo=1&buka=1&kota=Bandung&urut=rating',
                expect: ['Kopi Sudut Gang'],
                exclude: ['Batik Larasati', 'Rumah Jahit Ningsih'],
                hiddenInputs: [
                    'name="kategori" value="kuliner"',
                    'name="kota" value="Bandung"',
                    'name="promo" value="1"',
                    'name="buka" value="1"',
                ],
            },
            {
                qs: '?kategori=fesyen&buka=1&provinsi=Jawa+Tengah&kota=Surakarta&urut=terbaru',
                expect: ['Batik Larasati'],
                exclude: ['Kopi Sudut Gang', 'Rajut Rasa'],
                hiddenInputs: ['name="kategori" value="fesyen"', 'name="kota" value="Surakarta"'],
            },
            {
                qs: '?kategori=kuliner&kota=Makassar&urut=promo',
                expect: ['Sate &amp; Lontong Pak Iwan'],
                exclude: ['Siomay Mang Ujang'],
                hiddenInputs: ['name="kategori" value="kuliner"', 'name="kota" value="Makassar"'],
            },
            {
                qs: '?kategori=jasa&kota=Semarang&urut=relevan',
                expect: ['Rumah Jahit Ningsih'],
                exclude: ['Batik Larasati'],
                hiddenInputs: ['name="kategori" value="jasa"', 'name="kota" value="Semarang"'],
            },
            {
                qs: '?provinsi=Jawa+Barat&kota=Bandung&lat=-6.8907&lng=107.6175&urut=terdekat',
                expect: ['Kopi Sudut Gang', 'km'],
                exclude: ['Dapur Bu Yanti'],
                hiddenInputs: ['name="kota" value="Bandung"'],
            },
        ];

        for (const c of cases) {
            const res = await http.get(`/${c.qs}`);
            assertEqual(res.status, 200, `GET /${c.qs}`);
            const dirHtml = extractDirectorySection(res.body);
            assert(dirHtml.length > 0, `#direktori must exist for ${c.qs}`);
            for (const inc of c.expect) assertIncludes(dirHtml, inc, `${c.qs} must include ${inc}`);
            for (const exc of c.exclude) assertNotIncludes(dirHtml, exc, `${c.qs} must exclude ${exc}`);
            for (const hid of c.hiddenInputs) assertIncludes(res.body, hid, `${c.qs} must preserve hidden input ${hid}`);
        }
    });

    await record('T3-02', 'Combinatorial #10/#11/#16: Auth Role x Route Group x Redirect & Role-Gated Nav CTAs', async () => {
        const guest = http.clone();
        assertEqual((await guest.get('/masuk')).status, 200);
        assertEqual((await guest.get('/daftar')).status, 200);
        assertIncludes((await guest.get('/dashboard')).location || '', '/masuk');
        assertIncludes((await guest.get('/developer')).location || '', '/masuk');
        assertEqual((await guest.get('/favorit/sync', { headers: { Accept: 'application/json' } })).status, 401);

        const matrix = [
            {
                email: 'pembeli@sobatlokal.id',
                pass: 'demo1234',
                masukDest: '/favorit',
                dashStatus: 403,
                devStatus: 403,
                syncStatus: 200,
                forbiddenHomeHrefs: ['/dashboard/poster-studio', '/dashboard'],
                expectLogoutOnHome: true,
            },
            {
                email: 'demo@sobatlokal.id',
                pass: 'demo1234',
                masukDest: '/dashboard',
                dashStatus: 200,
                devStatus: 403,
                syncStatus: 200,
                forbiddenHomeHrefs: [],
                expectLogoutOnHome: false,
            },
            {
                email: 'dev@sobatlokal.id',
                pass: 'dev1234',
                masukDest: '/developer',
                dashStatus: 403,
                devStatus: 200,
                syncStatus: 200,
                forbiddenHomeHrefs: ['/dashboard/poster-studio', '/dashboard'],
                expectLogoutOnHome: true,
            },
        ];

        for (const row of matrix) {
            const c = http.clone();
            await c.loginAs(row.email, row.pass);
            assertIncludes((await c.get('/masuk')).location || '', row.masukDest, `${row.email} /masuk`);
            assertIncludes((await c.get('/daftar')).location || '', row.masukDest, `${row.email} /daftar`);
            assertEqual((await c.get('/dashboard')).status, row.dashStatus, `${row.email} /dashboard`);
            assertEqual((await c.get('/developer')).status, row.devStatus, `${row.email} /developer`);
            assertEqual(
                (await c.get('/favorit/sync', { headers: { Accept: 'application/json' } })).status,
                row.syncStatus,
                `${row.email} /favorit/sync`,
            );
            const home = await c.get('/');
            for (const badHref of row.forbiddenHomeHrefs) {
                assertNotIncludes(
                    home.body,
                    `href="${server.baseUrl}${badHref}"`,
                    `${row.email} home nav/hero/bottom-nav must NOT link to 403 ${badHref}`,
                );
            }
            if (row.expectLogoutOnHome) {
                assertIncludes(home.body, `${server.baseUrl}/keluar`, `${row.email} must have logout form`);
            }
        }
    });

    await record('T3-03', 'Combinatorial #6/#7: Storefront Theme x Route Mode (path/subdomain) x State (open/closed)', async () => {
        const combos = [
            { slug: 'kopi-sudut-gang', mode: 'path', state: 'open' },
            { slug: 'siomay-mang-ujang', mode: 'subdomain', state: 'open' },
            { slug: 'batik-larasati', mode: 'path', state: 'open' },
            { slug: 'rumah-jahit-ningsih', mode: 'subdomain', state: 'closed' },
        ];

        const ctx = await createViewportContext(browser, 'desktop');
        const page = await ctx.newPage();
        const listeners = createPageListeners(page);
        try {
            for (const combo of combos) {
                const url =
                    combo.mode === 'subdomain'
                        ? server.subdomainUrl(combo.slug, '/')
                        : `${server.baseUrl}/toko/${combo.slug}`;

                await page.goto(url, { waitUntil: 'networkidle' });
                const body = await page.locator('body').innerText();
                if (combo.state === 'open') {
                    // Match explicit status phrases (avoid false pass from "Jam buka")
                    assert(
                        /\b(Sedang buka|Buka sekarang)\b/i.test(body) || /\bBuka\b/.test(body),
                        `Open status badge must render on ${combo.slug}`,
                    );
                    assertNotIncludes(body, 'Tutup sementara', `Open shop ${combo.slug} must not show Tutup sementara`);
                } else {
                    assertIncludes(body, 'Tutup sementara', `Closed status on ${combo.slug}`);
                }

                if (combo.mode === 'subdomain') {
                    const homeLinks = await page.locator(`a[href^="${server.baseUrl}"]`).count();
                    assert(homeLinks >= 1, `Subdomain ${combo.slug} must have main_app_url() directory link`);
                    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
                    assertIncludes(canonical, `${combo.slug}.sobatlokal.test`, 'Subdomain canonical URL');
                }
                listeners.assertClean(`T3-03 ${combo.slug} (${combo.mode})`);
            }
        } finally {
            listeners.detach();
            await ctx.close();
        }
    });

    await record('T3-04', 'Combinatorial #13: Product Promo Toggle x Discount x Image Replace Lifecycle', async () => {
        const yanti = http.clone();
        await yanti.loginAs('yanti@sobatlokal.id', 'demo1234');
        await yanti.getCsrfToken('/dashboard/produk/tambah');

        const prodName = `Sambal Combo ${Date.now()}`;
        await yanti.postMultipart(
            '/dashboard/produk',
            { name: prodName, price: 25000, is_promo: 1, discount_price: 19000 },
            { image: { path: PNG_FIXTURE, filename: 's1.png', contentType: 'image/png' } },
            { csrfPath: false },
        );

        const list = await yanti.get('/dashboard/produk');
        const productId = extractProductIdFromList(list.body, prodName);
        assert(productId, 'Should extract product ID from full <li> block');

        await yanti.postMultipart(
            `/dashboard/produk/${productId}`,
            { _method: 'PUT', name: prodName, price: 25000 },
            {},
            { csrfPath: false },
        );
        const editHtml = (await yanti.get(`/dashboard/produk/${productId}/ubah`)).body;
        assert(editHtml.includes('name="discount_price"') && /name="discount_price"[^>]*value=""/.test(editHtml), 'discount_price cleared');

        await yanti.postMultipart(
            `/dashboard/produk/${productId}`,
            { _method: 'PUT', name: prodName, price: 25000, is_promo: 1, discount_price: 20000 },
            { image: { path: PNG_FIXTURE, filename: 's2.png', contentType: 'image/png' } },
            { csrfPath: false },
        );
        const sf = await http.get('/toko/dapur-bu-yanti');
        assertIncludes(sf.body, 'Rp20.000');

        await yanti.del(`/dashboard/produk/${productId}`, {}, { csrfPath: false });
    });

    await record('T3-05', 'Combinatorial #15: Poster Preset x Quick-Pick / Manual+Ref x Caption Tabs in Browser', async () => {
        const ctx = await createViewportContext(browser, 'desktop');
        const page = await ctx.newPage();
        const listeners = createPageListeners(page);
        try {
            await page.goto(`${server.baseUrl}/masuk`, { waitUntil: 'networkidle' });
            await page.fill('#email', 'yanti@sobatlokal.id');
            await page.fill('#password', 'demo1234');
            await page.locator('form button[type="submit"]').click();
            await page.waitForURL('**/dashboard');

            await page.goto(`${server.baseUrl}/dashboard/poster-studio`, { waitUntil: 'networkidle' });
            await page.locator('label:has(input[name="preset"][value="ref-2"])').click();
            await page.locator('#ps-next').click();
            await page.locator('#ps-product-quick').selectOption({ index: 1 });
            await page.setInputFiles('#product_photo', PNG_FIXTURE);
            await page.locator('#ps-next').click();

            await page.locator('section[data-step="3"]').waitFor({ state: 'visible', timeout: 15000 });
            await page.locator('[data-cap-tab="instagram"]').click();
            const igCap = (await page.locator('#ps-caption-preview').innerText()).trim();
            assert(igCap.length > 0, 'Instagram caption populated');
            await page.locator('#ps-next').click();
            await page.locator('section[data-step="4"]').waitFor({ state: 'visible', timeout: 5000 });
            const canvasHidden = await page.locator('#poster-canvas').evaluate((el) => el.classList.contains('hidden'));
            assertEqual(canvasHidden, false, 'Poster canvas must be visible after generation');

            await page.locator('#ps-back').click();
            await page.locator('#ps-back').click();
            await page.locator('#ps-back').click();
            await page.locator('section[data-step="1"]').waitFor({ state: 'visible', timeout: 5000 });
            await page.locator('label:has(input[name="preset"][value="ref-4"])').click();
            await page.locator('#ps-next').click();
            const uniqueTitle = `Poster T3 ${Date.now()}`;
            await page.fill('#product_name', uniqueTitle);
            await page.fill('#price_text', 'Rp17.000');
            await page.setInputFiles('#reference_upload', PNG_FIXTURE);
            await page.locator('#ps-next').click();
            await page.locator('section[data-step="3"]').waitFor({ state: 'visible', timeout: 15000 });
            await page.locator('[data-cap-tab="tiktok"]').click();
            const ttCap = (await page.locator('#ps-caption-preview').innerText()).trim();
            assert(ttCap.length > 0, 'TikTok caption populated');
            await page.locator('#ps-next').click();

            await page.locator('#publish-form button[type="submit"]').click();
            await page.waitForLoadState('networkidle');
            assertIncludes(await page.locator('body').innerText(), uniqueTitle);

            const card = page.locator('section').filter({ hasText: 'Poster yang sudah terbit' }).locator('.group').filter({ hasText: uniqueTitle });
            await card.getByRole('button', { name: 'Hapus' }).click();
            await card.getByRole('button', { name: 'Ya' }).click();
            await page.waitForLoadState('networkidle');
            listeners.assertClean('T3-05 poster studio combinations');
        } finally {
            listeners.detach();
            await ctx.close();
        }
    });

    await record('T3-06', 'Combinatorial #18: Representative Viewport x Page Group pairwise check', async () => {
        const pairs = [
            { vp: 'mobile', url: `${server.baseUrl}/`, label: 'T3-06 Home (mobile)' },
            { vp: 'tablet', url: `${server.baseUrl}/favorit`, label: 'T3-06 Favorit (tablet)' },
            { vp: 'desktop', url: `${server.baseUrl}/toko/batik-larasati`, label: 'T3-06 Modern Storefront (desktop)', brandButtons: false },
        ];
        for (const p of pairs) {
            const ctx = await createViewportContext(browser, p.vp);
            const page = await ctx.newPage();
            const listeners = createPageListeners(page);
            try {
                await page.goto(p.url, { waitUntil: 'networkidle' });
                await auditCurrentPage(page, {
                    label: p.label,
                    viewportName: p.vp,
                    checkBrandButtons: p.brandButtons !== false,
                });
                listeners.assertClean(p.label);
            } finally {
                listeners.detach();
                await ctx.close();
            }
        }
    });

    await record('T3-07', 'Combinatorial #4 x #3 x #6: Settings Address Normalization -> Directory Filter -> Storefront', async () => {
        const seller = http.clone();
        const email = `combo-addr-${Date.now()}@contoh.test`;
        await seller.getCsrfToken('/daftar');
        await seller.post(
            '/daftar',
            {
                shop_name: 'Gudeg Bu Tini Combo',
                category: 'kuliner',
                wa_number: '081266778899',
                name: 'Tini',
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
                shop_name: 'Gudeg Bu Tini Combo',
                category: 'kuliner',
                address: '',
                street_address: '  Jl.   Malioboro   No. 42  ',
                district: '  Danurejan  ',
                city: '  yogyakarta  ',
                province: '  di   yogyakarta  ',
                wa_number: '081266778899',
                theme_preset: 'hangat',
                accent_color: '#D92332',
            },
            { csrfPath: false },
        );

        const dir = await http.get('/?provinsi=DI+Yogyakarta&kota=Yogyakarta');
        assertEqual(dir.status, 200);
        const dirHtml = extractDirectorySection(dir.body);
        assertIncludes(dirHtml, 'Gudeg Bu Tini Combo');

        const slugMatch = (await seller.get('/dashboard')).body.match(/\/toko\/([a-z0-9-]+)/);
        assert(slugMatch, 'Shop slug found');
        const sf = await http.get(`/toko/${slugMatch[1]}`);
        assertIncludes(sf.body, 'Jl. Malioboro No. 42, Danurejan, Yogyakarta');
    });

    await record('T3-08', 'Combinatorial #8 x #12: Storefront Review -> Seller Reply -> Storefront Display', async () => {
        const guest = http.clone();
        await guest.getCsrfToken('/toko/rajut-rasa');
        const revName = `ComboRev ${Date.now().toString().slice(-4)}`;
        const revRes = await guest.post(
            '/toko/rajut-rasa/reviews',
            { reviewer_name: revName, rating: 5, comment: 'Rajutannya rapi dan warnanya cantik!' },
            { csrfPath: false },
        );
        assertEqual(revRes.status, 302);

        const dinda = http.clone();
        await dinda.loginAs('dinda@sobatlokal.id', 'demo1234');
        const ulasan = await dinda.get('/dashboard/ulasan');
        const m = ulasan.body.match(/\/dashboard\/ulasan\/(\d+)\/balas/);
        assert(m, 'Unanswered review form found on Rajut Rasa dashboard');
        const replyMsg = `Makasih kak ${revName} sudah order!`;
        await dinda.patch(m[0], { seller_reply: replyMsg }, { csrfPath: false });

        const sf = await http.get('/toko/rajut-rasa');
        assertIncludes(sf.body, revName);
        assertIncludes(sf.body, replyMsg);
    });

    await record('T3-09', 'Combinatorial #16 x #1 x #6: Developer Moderation Toggle -> Directory ?buka=1 -> Storefront', async () => {
        const dev = http.clone();
        await dev.loginAs('dev@sobatlokal.id', 'dev1234');
        const list = await dev.get('/developer?q=Bakso+Pak+Hendra');
        const toggleMatch = list.body.match(/\/developer\/umkm\/(\d+)\/toggle/);
        assert(toggleMatch, 'Toggle endpoint found');
        await dev.getCsrfToken('/developer');

        // Toggle closed
        await dev.patch(toggleMatch[0], {}, { csrfPath: false });
        const openDir = await http.get('/?buka=1');
        assertNotIncludes(extractDirectorySection(openDir.body), 'Bakso Pak Hendra', 'Toggled-closed shop excluded from ?buka=1');
        const sfClosed = await http.get('/toko/bakso-pak-hendra');
        assertIncludes(sfClosed.body, 'Tutup');

        // Restore open
        await dev.patch(toggleMatch[0], {}, { csrfPath: false });
        const openDir2 = await http.get('/?buka=1');
        assertIncludes(extractDirectorySection(openDir2.body), 'Bakso Pak Hendra');
    });

    await record('T3-10', 'Combinatorial #10 x #17: New Shop Registration -> /sitemap.xml includes storefront_url()', async () => {
        const c = http.clone();
        const uniqueShop = `Sitemap Shop ${Date.now()}`;
        await c.getCsrfToken('/daftar');
        const reg = await c.post(
            '/daftar',
            {
                shop_name: uniqueShop,
                category: 'kerajinan',
                wa_number: '081299001122',
                name: 'Dewi',
                email: `sitemap-${Date.now()}@contoh.test`,
                password: 'password123',
                password_confirmation: 'password123',
            },
            { csrfPath: false },
        );
        assertEqual(reg.status, 302);
        const dash = await c.get('/dashboard');
        const slugMatch = dash.body.match(/\/toko\/([a-z0-9-]+)/);
        assert(slugMatch, 'Registered shop slug found');

        const sitemap = await http.get('/sitemap.xml');
        assertEqual(sitemap.status, 200);
        assertIncludes(sitemap.body, `<loc>http://${slugMatch[1]}.sobatlokal.test</loc>`);
    });
}
