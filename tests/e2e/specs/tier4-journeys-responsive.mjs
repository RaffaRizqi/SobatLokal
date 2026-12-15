import path from 'node:path';
import { createViewportContext } from '../lib/browser.mjs';
import { HttpClient } from '../lib/http.mjs';
import {
    assert,
    assertEqual,
    assertIncludes,
    createPageListeners,
    auditCurrentPage,
} from '../lib/assertions.mjs';
import { ROOT_DIR } from '../lib/server.mjs';

const PNG_FIXTURE = path.join(ROOT_DIR, 'tests', 'e2e', 'fixtures', 'sample-product.png');

export async function runTier4({ server, browser, record }) {
    const http = new HttpClient(server);

    // =========================================================================
    // J1: Pembeli Discovery, Filter, Favorites (Guest -> Auth), & Storefront
    // =========================================================================
    await record('T4-J1', 'Journey J1: Pembeli discovery, filters, guest->auth favorites sync/toggle/clear, storefront, & logout', async () => {
        for (const vp of ['mobile', 'tablet', 'desktop']) {
            const ctx = await createViewportContext(browser, vp);
            const page = await ctx.newPage();
            const listeners = createPageListeners(page);
            listeners.setAllowExternalErrors(true); // External google maps iframe after explicit click
            try {
                await page.goto(`${server.baseUrl}/`, { waitUntil: 'networkidle' });
                await auditCurrentPage(page, { label: `J1 Home (${vp})`, viewportName: vp });

                // Search & filter in directory
                await page.fill('input[name="q"]', 'kopi');
                await page.locator('form button[type="submit"]').first().click();
                await page.waitForLoadState('networkidle');
                assertIncludes(await page.locator('#direktori').innerText(), 'Kopi Sudut Gang');

                // Filtered directory + favorite toggle as guest
                await page.goto(`${server.baseUrl}/?kota=Bandung&buka=1&promo=1#direktori`, { waitUntil: 'networkidle' });
                const favBtns = page.locator('#direktori .favorit-btn');
                const btnCount = await favBtns.count();
                assert(btnCount >= 1, 'Expected at least 1 filtered shop card with favorit button');
                await favBtns.first().click();

                await page.goto(`${server.baseUrl}/favorit`, { waitUntil: 'networkidle' });
                assertIncludes(await page.locator('body').innerText(), 'Kopi Sudut Gang');

                if (vp === 'desktop') {
                    // Login via /masuk-demo-user -> verify DB-seeded Dapur Bu Yanti syncs BEFORE clearing
                    await page.goto(`${server.baseUrl}/masuk-demo-user`, { waitUntil: 'networkidle' });
                    await page.waitForURL('**/favorit');
                    const syncedText = await page.locator('body').innerText();
                    assertIncludes(syncedText, 'Kopi Sudut Gang');
                    assertIncludes(syncedText, 'Dapur Bu Yanti', 'DB-seeded favorite Dapur Bu Yanti must sync on pembeli login');

                    // Clear all -> DELETE /favorit/clear -> 200
                    const clearBtn = page.getByRole('button', { name: /Hapus semua/i });
                    assert(await clearBtn.isVisible(), 'Hapus semua button must be visible when favorites exist');
                    const [clearResp] = await Promise.all([
                        page.waitForResponse((r) => r.url().includes('/favorit/clear') && r.request().method() === 'DELETE', { timeout: 5000 }),
                        clearBtn.click(),
                    ]);
                    assertEqual(clearResp.status(), 200, 'Clicking Hapus semua when auth must call DELETE /favorit/clear -> 200');
                    await page.reload({ waitUntil: 'networkidle' });
                    assertIncludes(await page.locator('body').innerText(), 'Belum ada favorit', 'Cleared DB favorites stay empty after reload');

                    // Toggle favorite ON while authenticated -> POST /favorit/toggle/{slug} -> 200
                    await page.goto(`${server.baseUrl}/`, { waitUntil: 'networkidle' });
                    const [toggleResp] = await Promise.all([
                        page.waitForResponse((r) => r.url().includes('/favorit/toggle/') && r.request().method() === 'POST', { timeout: 5000 }),
                        page.locator('#direktori .favorit-btn').first().click(),
                    ]);
                    assertEqual(toggleResp.status(), 200, 'Authenticated favorite toggle must persist to DB');

                    // Verify ZERO 403 links (/dashboard, /dashboard/poster-studio) for pembeli on / & /favorit & bottom-nav DOM
                    for (const authPage of [`${server.baseUrl}/`, `${server.baseUrl}/favorit`]) {
                        await page.goto(authPage, { waitUntil: 'networkidle' });
                        const forbiddenLinks = await page.locator('a[href*="/dashboard"]').count();
                        assertEqual(forbiddenLinks, 0, `pembeli must see 0 links to /dashboard* on ${authPage}`);
                    }

                    // Subdomain storefront check: canonical, main_app_url() return link, lazy Maps, poster lightbox, review
                    // Note: 127.0.0.1 session cookie is not shared across *.sobatlokal.test, so subdomain review uses guest cookie bucket.
                    await page.goto(server.subdomainUrl('kopi-sudut-gang', '/'), { waitUntil: 'networkidle' });
                    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
                    assertIncludes(canonical, 'kopi-sudut-gang.sobatlokal.test', 'Subdomain canonical URL uses storefront_url()');
                    const mainAppLinks = await page.locator(`a[href^="${server.baseUrl}"]`).count();
                    assert(mainAppLinks >= 1, 'Subdomain storefront must link back to main_app_url()');

                    assertEqual(await page.locator('iframe').count(), 0, 'Lazy maps iframe absent before click');
                    const mapBtn = page.getByRole('button', { name: /Lihat peta interaktif/i });
                    await mapBtn.scrollIntoViewIfNeeded();
                    await mapBtn.click();
                    await page.locator('iframe').waitFor({ state: 'attached', timeout: 5000 });

                    const posterTile = page.locator('#poster button[data-poster]').first();
                    await posterTile.scrollIntoViewIfNeeded();
                    await posterTile.click();
                    await page.getByRole('button', { name: /Salin caption/i }).click();
                    await page.getByRole('button', { name: /Caption tersalin/i }).waitFor({ state: 'visible', timeout: 3000 });
                    await page.getByRole('button', { name: /Tutup poster/i }).click();

                    const reviewer = `J1 Tamu ${Date.now().toString().slice(-4)}`;
                    await page.fill('#reviewer_name', reviewer);
                    await page.fill('#comment', 'Kopinya harum, tempatnya nyaman buat mampir.');
                    await page.locator('#ulasan form button[type="submit"]').click();
                    await page.waitForLoadState('networkidle');
                    assertIncludes(await page.locator('#ulasan').innerText(), reviewer);
                    assertIncludes(await page.locator('#ulasan').innerText(), 'Ulasanmu sudah terkirim');

                    // Return to main app and exercise visible pembeli logout (POST /keluar)
                    await page.goto(`${server.baseUrl}/`, { waitUntil: 'networkidle' });
                    const logoutBtn = page.locator('header form[action*="/keluar"] button[type="submit"]').first();
                    assert(await logoutBtn.isVisible(), 'pembeli desktop header must show Keluar button');
                    await logoutBtn.click();
                    await page.waitForLoadState('networkidle');
                    assertEqual(await page.locator('meta[name="auth-user"]').getAttribute('content'), '0', 'pembeli logged out');
                }

                listeners.assertClean(`J1 (${vp})`);
            } finally {
                listeners.detach();
                await ctx.close();
            }
        }
    });

    // =========================================================================
    // J2: UMKM Lifecycle (Demo -> Toggle -> Product -> Settings/QR -> Poster -> Reply -> Logout)
    // =========================================================================
    await record('T4-J2', 'Journey J2: UMKM lifecycle (toggle, product CRUD, settings+address+theme, QR PNG, 4-step Poster, reply, logout)', async () => {
        // Mobile 390x844 check for sticky bar + bottom nav non-overlap + dashboard navigation
        {
            const mCtx = await createViewportContext(browser, 'mobile');
            const mPage = await mCtx.newPage();
            const mListeners = createPageListeners(mPage);
            try {
                await mPage.goto(`${server.baseUrl}/masuk-demo`, { waitUntil: 'networkidle' });
                await mPage.waitForURL('**/dashboard');
                await auditCurrentPage(mPage, { label: 'J2 Dashboard (mobile)', viewportName: 'mobile' });

                await mPage.goto(`${server.baseUrl}/dashboard/pengaturan`, { waitUntil: 'networkidle' });
                await auditCurrentPage(mPage, { label: 'J2 Settings Sticky Bar (mobile)', viewportName: 'mobile' });
                mListeners.assertClean('J2 mobile');
            } finally {
                mListeners.detach();
                await mCtx.close();
            }
        }

        // Desktop full UMKM lifecycle
        const ctx = await createViewportContext(browser, 'desktop');
        const page = await ctx.newPage();
        const listeners = createPageListeners(page);
        try {
            await page.goto(`${server.baseUrl}/masuk-demo`, { waitUntil: 'networkidle' });
            await page.waitForURL('**/dashboard');

            // Toggle open -> closed -> open
            await page.locator('form[action*="toggle-status"] button[type="submit"]').click();
            await page.waitForLoadState('networkidle');
            assertIncludes(await page.locator('body').innerText(), 'Tutup sementara');
            await page.locator('form[action*="toggle-status"] button[type="submit"]').click();
            await page.waitForLoadState('networkidle');
            assertIncludes(await page.locator('body').innerText(), 'Sedang buka');

            // Create promo product via UI
            await page.goto(`${server.baseUrl}/dashboard/produk/tambah`, { waitUntil: 'networkidle' });
            const prodName = `Matcha Latte J2 ${Date.now()}`;
            await page.setInputFiles('#image', PNG_FIXTURE);
            await page.fill('#name', prodName);
            await page.fill('#price', '24000');
            await page.locator('input[name="is_promo"]').check();
            await page.fill('input[name="discount_price"]', '19000');
            await page.locator('form button[type="submit"]').click();
            await page.waitForURL('**/dashboard/produk');
            assertIncludes(await page.locator('body').innerText(), prodName);

            // Edit to uncheck promo -> verify storefront shows normal price Rp24.000 -> delete
            const itemRow = page.locator('li').filter({ hasText: prodName });
            await itemRow.getByRole('link', { name: /Ubah/i }).click();
            await page.waitForLoadState('networkidle');
            await page.locator('input[name="is_promo"]').uncheck();
            await page.locator('form button[type="submit"]').first().click();
            await page.waitForURL('**/dashboard/produk');

            await page.goto(`${server.baseUrl}/toko/kopi-sudut-gang`, { waitUntil: 'networkidle' });
            assertIncludes(await page.locator('body').innerText(), prodName);
            assertIncludes(await page.locator('body').innerText(), 'Rp24.000');

            // Delete the test product
            await page.goto(`${server.baseUrl}/dashboard/produk`, { waitUntil: 'networkidle' });
            await page.locator('li').filter({ hasText: prodName }).getByRole('link', { name: /Ubah/i }).click();
            await page.waitForLoadState('networkidle');
            const delBtn = page.getByRole('button', { name: /Hapus/i });
            if (await delBtn.count()) {
                await delBtn.first().click();
                const confirmYa = page.getByRole('button', { name: /^Ya/i });
                if (await confirmYa.count()) await confirmYa.first().click();
                await page.waitForLoadState('networkidle');
            }

            // Settings: exercise street_address, district, city, province + switch theme to modern & verify storefront -> back hangat
            await page.goto(`${server.baseUrl}/dashboard/pengaturan`, { waitUntil: 'networkidle' });
            const streetField = page.locator('input[name="street_address"]');
            const districtField = page.locator('input[name="district"]');
            assertEqual(await streetField.count(), 1, 'settings.blade.php must render street_address field');
            assertEqual(await districtField.count(), 1, 'settings.blade.php must render district field');
            await streetField.fill('  Jl.   Cigadung Raya   No. 18  ');
            await districtField.fill('  Cibeunying Kaler  ');
            await page.fill('input[name="city"]', '  bandung  ');
            await page.fill('input[name="province"]', '  jawa   barat  ');
            await page.locator('input[name="theme_preset"][value="modern"]').check({ force: true });
            await page.locator('form[action*="pengaturan"] button[type="submit"]').click();
            await page.waitForLoadState('networkidle');
            assertEqual(await page.locator('input[name="city"]').inputValue(), 'Bandung');
            assertEqual(await page.locator('input[name="province"]').inputValue(), 'Jawa Barat');

            // Verify /toko/kopi-sudut-gang reflects modern theme before switching back to hangat
            await page.goto(`${server.baseUrl}/toko/kopi-sudut-gang`, { waitUntil: 'networkidle' });
            const modernHtml = await page.content();
            assertIncludes(modernHtml, '#0F172A', 'Storefront must reflect modern theme after saving settings');

            await page.goto(`${server.baseUrl}/dashboard/pengaturan`, { waitUntil: 'networkidle' });
            await page.locator('input[name="theme_preset"][value="hangat"]').check({ force: true });
            await page.locator('form[action*="pengaturan"] button[type="submit"]').click();
            await page.waitForLoadState('networkidle');

            // QR Card download
            await page.goto(`${server.baseUrl}/dashboard/pengaturan/kartu-qr`, { waitUntil: 'networkidle' });
            const [qrDownload] = await Promise.all([
                page.waitForEvent('download', { timeout: 10000 }),
                page.locator('#qr-download').click(),
            ]);
            assertEqual(qrDownload.suggestedFilename(), 'kartu-qr-kopi-sudut-gang.png');

            // 4-Step Poster Studio wizard -> JPG download -> Publish -> Storefront check -> Delete
            await page.goto(`${server.baseUrl}/dashboard/poster-studio`, { waitUntil: 'networkidle' });
            await page.locator('#ps-next').click();
            const posterTitle = `Poster J2 ${Date.now()}`;
            await page.setInputFiles('#product_photo', PNG_FIXTURE);
            await page.fill('#product_name', posterTitle);
            await page.fill('#price_text', 'Rp15.000');
            await page.locator('#ps-next').click();
            await page.locator('section[data-step="3"]').waitFor({ state: 'visible', timeout: 15000 });
            await page.locator('#ps-next').click();
            await page.locator('section[data-step="4"]').waitFor({ state: 'visible', timeout: 5000 });

            const [jpgDownload] = await Promise.all([
                page.waitForEvent('download', { timeout: 10000 }),
                page.locator('#download-poster').click(),
            ]);
            assertEqual(jpgDownload.suggestedFilename(), 'poster-kopi-sudut-gang.jpg');

            await page.locator('#publish-form button[type="submit"]').click();
            await page.waitForLoadState('networkidle');
            assertIncludes(await page.locator('body').innerText(), posterTitle);

            await page.goto(`${server.baseUrl}/toko/kopi-sudut-gang#poster`, { waitUntil: 'networkidle' });
            assertIncludes(await page.locator('#poster').innerText(), posterTitle);

            await page.goto(`${server.baseUrl}/dashboard/poster-studio`, { waitUntil: 'networkidle' });
            const card = page.locator('section').filter({ hasText: 'Poster yang sudah terbit' }).locator('.group').filter({ hasText: posterTitle });
            await card.getByRole('button', { name: 'Hapus' }).click();
            await card.getByRole('button', { name: 'Ya' }).click();
            await page.waitForLoadState('networkidle');

            // Reply to unanswered review
            await page.goto(`${server.baseUrl}/dashboard/ulasan`, { waitUntil: 'networkidle' });
            const replyTextarea = page.locator('textarea[name="seller_reply"]').first();
            if (await replyTextarea.count()) {
                const replyMsg = `Terima kasih kak sudah mampir! (${Date.now()})`;
                await replyTextarea.fill(replyMsg);
                await page.locator('form[action*="/balas"] button[type="submit"]').first().click();
                await page.waitForLoadState('networkidle');
                assertIncludes(await page.locator('body').innerText(), replyMsg);
            }

            // Seller logout via dashboard sidebar Keluar button
            await page.locator('aside form[action*="/keluar"] button[type="submit"]').click();
            await page.waitForLoadState('networkidle');
            assertEqual(await page.locator('meta[name="auth-user"]').getAttribute('content'), '0', 'Seller logged out via Keluar');

            listeners.assertClean('J2 desktop');
        } finally {
            listeners.detach();
            await ctx.close();
        }
    });

    // =========================================================================
    // J3: Developer Moderation, Search/Breakdowns, Cross-Role Isolation & Visible Logout
    // =========================================================================
    await record('T4-J3', 'Journey J3: Developer role guards, KPI tabular-nums, city breakdown, search/filter, toggle & visible logout', async () => {
        // Role guards via HTTP
        assertIncludes((await http.clone().get('/developer')).location || '', '/masuk');
        const buyer = http.clone();
        await buyer.loginAs('pembeli@sobatlokal.id', 'demo1234');
        assertEqual((await buyer.get('/developer')).status, 403);
        const seller = http.clone();
        await seller.loginAs('demo@sobatlokal.id', 'demo1234');
        assertEqual((await seller.get('/developer')).status, 403);

        for (const vp of ['mobile', 'desktop']) {
            const ctx = await createViewportContext(browser, vp);
            const page = await ctx.newPage();
            const listeners = createPageListeners(page);
            try {
                await page.goto(`${server.baseUrl}/masuk`, { waitUntil: 'networkidle' });
                await page.fill('#email', 'dev@sobatlokal.id');
                await page.fill('#password', 'dev1234');
                await page.locator('form button[type="submit"]').click();
                await page.waitForURL('**/developer');

                // Check 5 KPI tabular-nums + city breakdown
                const kpiNums = await page.locator('section p.font-display.text-2xl').evaluateAll((els) =>
                    els.map((el) => ({
                        cls: el.className,
                        fvn: getComputedStyle(el).fontVariantNumeric,
                    })),
                );
                assert(kpiNums.length >= 5, 'Developer panel must render 5 KPI cards');
                for (const k of kpiNums) {
                    assert(
                        k.cls.includes('tabular-nums') || k.fvn.includes('tabular-nums'),
                        `Developer KPI counter must use tabular-nums (got cls="${k.cls}", fvn="${k.fvn}")`,
                    );
                }
                assertIncludes(await page.locator('body').innerText(), 'Sebaran per Kota/Kabupaten');

                if (vp === 'desktop') {
                    // Test #dev-search (q=) filter
                    await page.fill('#dev-search', 'Makassar');
                    await page.getByRole('button', { name: 'Terapkan' }).click();
                    await page.waitForLoadState('networkidle');
                    assertIncludes(await page.locator('body').innerText(), 'Sate & Lontong Pak Iwan');
                    await page.getByRole('link', { name: 'Reset' }).click();
                    await page.waitForLoadState('networkidle');

                    // Test provinsi + status filter + moderation toggle
                    await page.selectOption('#dev-province', 'Jawa Timur');
                    await page.selectOption('#dev-status', 'buka');
                    await page.getByRole('button', { name: 'Terapkan' }).click();
                    await page.waitForLoadState('networkidle');
                    assertIncludes(await page.locator('body').innerText(), 'Bakso Pak Hendra');

                    const row = page.locator('tbody tr').filter({ hasText: 'Bakso Pak Hendra' });
                    await row.getByRole('button', { name: 'Tutup Toko' }).click();
                    await page.waitForLoadState('networkidle');
                    await page.goto(`${server.baseUrl}/toko/bakso-pak-hendra`, { waitUntil: 'networkidle' });
                    assertIncludes(await page.locator('body').innerText(), 'Tutup');

                    await page.goto(`${server.baseUrl}/developer?q=Bakso+Pak+Hendra`, { waitUntil: 'networkidle' });
                    await page.locator('tbody tr').filter({ hasText: 'Bakso Pak Hendra' }).getByRole('button', { name: 'Buka Toko' }).click();
                    await page.waitForLoadState('networkidle');

                    // Visible desktop Keluar logout for developer
                    const devLogoutBtn = page.locator('header form[action*="/keluar"] button[type="submit"]').first();
                    assert(await devLogoutBtn.isVisible(), 'Developer desktop header must expose visible Keluar button');
                    await devLogoutBtn.click();
                    await page.waitForLoadState('networkidle');
                    assertEqual(await page.locator('meta[name="auth-user"]').getAttribute('content'), '0', 'Developer logged out on desktop');
                } else {
                    // Visible mobile drawer Keluar logout for developer
                    await page.getByRole('button', { name: /Buka menu/i }).click();
                    const mobileLogoutBtn = page.locator('header div.md\\:hidden form[action*="/keluar"] button[type="submit"]').first();
                    assert(await mobileLogoutBtn.isVisible(), 'Developer mobile drawer must expose visible Keluar button');
                    await mobileLogoutBtn.click();
                    await page.waitForLoadState('networkidle');
                    assertEqual(await page.locator('meta[name="auth-user"]').getAttribute('content'), '0', 'Developer logged out on mobile');
                }

                listeners.assertClean(`J3 (${vp})`);
            } finally {
                listeners.detach();
                await ctx.close();
            }
        }
    });

    // =========================================================================
    // J4: Full-Site 3x16 Responsive, BH-01..BH-09, & AS-01..AS-09 Audit
    // =========================================================================
    const publicAndStorefrontPages = [
        { name: 'Home', url: `${server.baseUrl}/` },
        { name: 'Favorit', url: `${server.baseUrl}/favorit` },
        { name: 'Storefront Hangat', url: `${server.baseUrl}/toko/kopi-sudut-gang` },
        { name: 'Storefront Minimalis', url: `${server.baseUrl}/toko/siomay-mang-ujang` },
        { name: 'Storefront Modern', url: `${server.baseUrl}/toko/batik-larasati` },
        { name: 'Subdomain Hangat', url: server.subdomainUrl('kopi-sudut-gang', '/') },
        { name: 'Masuk', url: `${server.baseUrl}/masuk` },
        { name: 'Daftar', url: `${server.baseUrl}/daftar` },
    ];

    const dashboardPages = [
        { name: 'Dashboard Ringkasan', url: `${server.baseUrl}/dashboard` },
        { name: 'Dashboard Produk', url: `${server.baseUrl}/dashboard/produk` },
        { name: 'Dashboard Tambah Produk', url: `${server.baseUrl}/dashboard/produk/tambah` },
        { name: 'Dashboard Ulasan', url: `${server.baseUrl}/dashboard/ulasan` },
        { name: 'Dashboard Pengaturan', url: `${server.baseUrl}/dashboard/pengaturan` },
        { name: 'Dashboard Kartu QR', url: `${server.baseUrl}/dashboard/pengaturan/kartu-qr` },
        { name: 'Dashboard Poster Studio', url: `${server.baseUrl}/dashboard/poster-studio` },
    ];

    for (const vp of ['mobile', 'tablet', 'desktop']) {
        await record(`T4-J4-PUB-${vp}`, `Journey J4 (${vp}): Public, 3 Themes, Subdomain, Auth BH-01..BH-09 & AS-01..AS-09`, async () => {
            const ctx = await createViewportContext(browser, vp);
            const page = await ctx.newPage();
            const listeners = createPageListeners(page);
            try {
                for (const p of publicAndStorefrontPages) {
                    listeners.reset();
                    await page.goto(p.url, { waitUntil: 'networkidle' });
                    await auditCurrentPage(page, { label: p.name, viewportName: vp });
                    listeners.assertClean(`${p.name} (${vp})`);
                }
            } finally {
                listeners.detach();
                await ctx.close();
            }
        });

        await record(`T4-J4-DASH-${vp}`, `Journey J4 (${vp}): All 7 UMKM Dashboard pages BH-01..BH-09 & AS-01..AS-09`, async () => {
            const ctx = await createViewportContext(browser, vp);
            const page = await ctx.newPage();
            const listeners = createPageListeners(page);
            try {
                await page.goto(`${server.baseUrl}/masuk-demo`, { waitUntil: 'networkidle' });
                await page.waitForURL('**/dashboard');
                for (const p of dashboardPages) {
                    listeners.reset();
                    await page.goto(p.url, { waitUntil: 'networkidle' });
                    await auditCurrentPage(page, { label: p.name, viewportName: vp });
                    listeners.assertClean(`${p.name} (${vp})`);
                }
            } finally {
                listeners.detach();
                await ctx.close();
            }
        });

        await record(`T4-J4-DEV-${vp}`, `Journey J4 (${vp}): Panel Developer BH-01..BH-09 & AS-01..AS-09`, async () => {
            const ctx = await createViewportContext(browser, vp);
            const page = await ctx.newPage();
            const listeners = createPageListeners(page);
            try {
                await page.goto(`${server.baseUrl}/masuk`, { waitUntil: 'networkidle' });
                await page.fill('#email', 'dev@sobatlokal.id');
                await page.fill('#password', 'dev1234');
                await page.locator('form button[type="submit"]').click();
                await page.waitForURL('**/developer');
                listeners.reset();
                await auditCurrentPage(page, { label: 'Panel Developer', viewportName: vp });
                listeners.assertClean(`Panel Developer (${vp})`);
            } finally {
                listeners.detach();
                await ctx.close();
            }
        });
    }
}
