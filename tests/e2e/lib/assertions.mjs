import fs from 'node:fs';
import path from 'node:path';
import { PUBLIC_DIR } from './server.mjs';

export const assertionStats = { count: 0 };

export function assert(condition, message) {
    assertionStats.count++;
    if (!condition) {
        throw new Error(message || 'Assertion failed');
    }
}

export function assertEqual(actual, expected, message) {
    assertionStats.count++;
    if (actual !== expected) {
        throw new Error(`${message ? `${message}: ` : ''}expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
    }
}

export function assertIncludes(haystack, needle, message) {
    assertionStats.count++;
    const str = String(haystack ?? '');
    if (!str.includes(needle)) {
        throw new Error(`${message ? `${message}: ` : ''}expected string to include ${JSON.stringify(needle)}`);
    }
}

export function assertNotIncludes(haystack, needle, message) {
    assertionStats.count++;
    const str = String(haystack ?? '');
    if (str.includes(needle)) {
        throw new Error(`${message ? `${message}: ` : ''}expected string NOT to include ${JSON.stringify(needle)}`);
    }
}

export function assertMatch(haystack, regex, message) {
    assertionStats.count++;
    const str = String(haystack ?? '');
    if (!regex.test(str)) {
        throw new Error(`${message ? `${message}: ` : ''}expected string to match ${regex}`);
    }
}

export function createPageListeners(page) {
    const consoleErrors = [];
    const pageErrors = [];
    const httpErrors = [];
    const dialogs = [];
    let allowExternalErrors = false;

    const onConsole = (msg) => {
        if (msg.type() === 'error') {
            consoleErrors.push(msg.text());
        }
    };
    const onPageError = (err) => {
        pageErrors.push(err?.message || String(err));
    };
    const onDialog = async (dialog) => {
        dialogs.push(`${dialog.type()}: ${dialog.message()}`);
        try {
            await dialog.dismiss();
        } catch {
            // Ignore
        }
    };
    const onResponse = (res) => {
        const status = res.status();
        if (status < 400) return;
        const url = res.url();
        const isLocal = url.startsWith('http://127.0.0.1') || url.includes('.sobatlokal.test');
        if (isLocal || !allowExternalErrors) {
            httpErrors.push(`${status} ${res.request().method()} ${url}`);
        }
    };

    page.on('console', onConsole);
    page.on('pageerror', onPageError);
    page.on('dialog', onDialog);
    page.on('response', onResponse);

    return {
        setAllowExternalErrors(val) {
            allowExternalErrors = Boolean(val);
        },
        reset() {
            consoleErrors.length = 0;
            pageErrors.length = 0;
            httpErrors.length = 0;
            dialogs.length = 0;
        },
        getCounts() {
            return {
                consoleErrors: [...consoleErrors],
                pageErrors: [...pageErrors],
                httpErrors: [...httpErrors],
                dialogs: [...dialogs],
            };
        },
        assertClean(contextLabel) {
            if (consoleErrors.length > 0) {
                throw new Error(`[BH-02] Console errors on ${contextLabel}:\n${consoleErrors.join('\n')}`);
            }
            if (pageErrors.length > 0) {
                throw new Error(`[BH-02] Uncaught page errors on ${contextLabel}:\n${pageErrors.join('\n')}`);
            }
            if (dialogs.length > 0) {
                throw new Error(`[AS-08] Unexpected browser dialog on ${contextLabel}:\n${dialogs.join('\n')}`);
            }
            if (httpErrors.length > 0) {
                throw new Error(`[BH-03] HTTP >= 400 responses on ${contextLabel}:\n${httpErrors.join('\n')}`);
            }
        },
        detach() {
            page.off('console', onConsole);
            page.off('pageerror', onPageError);
            page.off('dialog', onDialog);
            page.off('response', onResponse);
        },
    };
}

export async function scrollAndSettle(page) {
    await page.evaluate(async () => {
        const step = 360;
        const max = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
        for (let y = 0; y <= max; y += step) {
            window.scrollTo(0, y);
            await new Promise((r) => setTimeout(r, 90));
        }
        window.scrollTo(0, max);
        await new Promise((r) => setTimeout(r, 200));
    });
    await page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(800);
}

/**
 * Full BH-01..BH-09 + AS-01..AS-09 browser audit for the current page & viewport.
 */
export async function auditCurrentPage(page, {
    label,
    viewportName,
    checkPalette = true,
    checkBrandButtons = true,
} = {}) {
    // Scroll incrementally to trigger lazy images + reveal animations
    await scrollAndSettle(page);

    const report = await page.evaluate(async ({ viewportName, checkPalette, checkBrandButtons }) => {
        const failures = [];

        function isTrulyVisible(el) {
            let curr = el;
            while (curr && curr.nodeType === 1) {
                if (curr.hasAttribute('hidden')) return false;
                const cs = getComputedStyle(curr);
                if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) {
                    return false;
                }
                curr = curr.parentElement;
            }
            const rect = el.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
        }

        function isLayoutVisible(el) {
            let curr = el;
            while (curr && curr.nodeType === 1) {
                if (curr.hasAttribute('hidden')) return false;
                const cs = getComputedStyle(curr);
                if (cs.display === 'none' || cs.visibility === 'hidden') {
                    return false;
                }
                curr = curr.parentElement;
            }
            const rect = el.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
        }

        function rectsOverlap(a, b) {
            return !(
                a.right <= b.left + 1 ||
                b.right <= a.left + 1 ||
                a.bottom <= b.top + 1 ||
                b.bottom <= a.top + 1
            );
        }

        // BH-01: Horizontal overflow
        const docEl = document.documentElement;
        if (docEl.scrollWidth > docEl.clientWidth) {
            failures.push(`[BH-01] Horizontal overflow: scrollWidth=${docEl.scrollWidth} > clientWidth=${docEl.clientWidth}`);
        }

        // BH-04: Zero broken images & zero empty-src <img>
        const allImgs = [...document.querySelectorAll('img')];
        for (const img of allImgs) {
            const rawSrc = img.getAttribute('src');
            if (rawSrc === null || rawSrc.trim() === '') {
                failures.push(`[BH-04] <img> with empty or missing src (id=${img.id || '-'}, alt=${img.alt || '-'})`);
                continue;
            }
            if (isTrulyVisible(img)) {
                if (!img.complete || img.naturalWidth === 0) {
                    failures.push(`[BH-04] Broken visible <img>: src="${rawSrc}" complete=${img.complete} naturalWidth=${img.naturalWidth}`);
                }
            }
        }

        // BH-09: Scroll-reveal elements must be opacity 1 after scroll
        const reveals = [...document.querySelectorAll('[data-reveal], .reveal')];
        for (const el of reveals) {
            if (!isLayoutVisible(el)) continue;
            const op = parseFloat(getComputedStyle(el).opacity);
            if (op < 0.99) {
                failures.push(`[BH-09] Reveal element stuck at opacity=${op} (${el.tagName}.${el.className})`);
            }
        }

        // BH-05: Mobile touch targets >= 44px at 390x844
        if (viewportName === 'mobile') {
            const touchSelector = [
                'button',
                '[role="button"]',
                '[role="tab"]',
                'input:not([type="hidden"])',
                'select',
                'textarea',
                '.btn',
                '.pill',
                '.favorit-btn',
                'header a',
                'nav a',
                '.bottom-nav a',
                '.sticky-mobile a',
                '.fixed a',
            ].join(', ');

            const candidates = [...document.querySelectorAll(touchSelector)];
            for (const el of candidates) {
                if (!isTrulyVisible(el)) continue;
                if (el.classList.contains('sr-only') || el.classList.contains('pointer-events-none')) continue;
                if (getComputedStyle(el).pointerEvents === 'none') continue;
                // Exclude inline prose links inside <p>, <figcaption>, or breadcrumb nav
                if (el.tagName === 'A' && !el.classList.contains('btn') && !el.classList.contains('pill')) {
                    if (el.closest('p, figcaption, nav[aria-label="Remah roti"]')) continue;
                }

                const rect = el.getBoundingClientRect();
                let effectiveH = rect.height;
                let effectiveW = rect.width;

                // If checkbox/radio inside label, measure wrapping label touch area
                if (el.tagName === 'INPUT' && (el.type === 'checkbox' || el.type === 'radio')) {
                    const lbl = el.closest('label');
                    if (lbl && isTrulyVisible(lbl)) {
                        const lRect = lbl.getBoundingClientRect();
                        effectiveH = Math.max(effectiveH, lRect.height);
                        effectiveW = Math.max(effectiveW, lRect.width);
                    }
                }

                const text = (el.innerText || el.getAttribute('value') || '').trim();
                const isIconOnly = el.classList.contains('favorit-btn') || text.length === 0;
                const minRequired = 43.5;

                if (effectiveH < minRequired) {
                    failures.push(
                        `[BH-05] Touch target height ${effectiveH.toFixed(1)}px < 44px: <${el.tagName.toLowerCase()}> "${(text || el.getAttribute('aria-label') || el.id || el.className).slice(0, 45)}"`,
                    );
                } else if (isIconOnly && effectiveW < minRequired) {
                    failures.push(
                        `[BH-05] Icon-only touch target width ${effectiveW.toFixed(1)}px < 44px: <${el.tagName.toLowerCase()}> "${(el.getAttribute('aria-label') || el.id || el.className).slice(0, 45)}"`,
                    );
                }
            }
        }

        // BH-06: Tablet header (768x1024) integrity
        if (viewportName === 'tablet') {
            const header = document.querySelector('header');
            if (header && isTrulyVisible(header)) {
                const items = [...header.querySelectorAll('a, button')].filter(isTrulyVisible);
                for (let i = 0; i < items.length; i++) {
                    const rA = items[i].getBoundingClientRect();
                    if (rA.right > window.innerWidth + 1 || rA.left < -1) {
                        failures.push(`[BH-06] Tablet header item overflows viewport: "${(items[i].innerText || items[i].getAttribute('aria-label') || '').trim()}" right=${rA.right.toFixed(1)} innerWidth=${window.innerWidth}`);
                    }
                    for (let j = i + 1; j < items.length; j++) {
                        const rB = items[j].getBoundingClientRect();
                        if (rectsOverlap(rA, rB)) {
                            failures.push(`[BH-06] Tablet header items overlap: "${(items[i].innerText || '').trim()}" & "${(items[j].innerText || '').trim()}"`);
                        }
                    }
                }
            }
        }

        // BH-07: Fixed bottom nav / sticky bar non-overlap at 390x844
        if (viewportName === 'mobile') {
            const bottomBars = [...document.querySelectorAll('.bottom-nav, .sticky-mobile, div.fixed.bottom-0')].filter((el) => {
                if (!isTrulyVisible(el)) return false;
                const r = el.getBoundingClientRect();
                return r.top >= window.innerHeight - 160;
            });

            if (bottomBars.length > 0) {
                const barRect = bottomBars[0].getBoundingClientRect();
                // Check sticky action bars inside <main> (e.g. settings sticky save bar)
                const stickyBars = [...document.querySelectorAll('main .sticky, form .sticky')].filter(isTrulyVisible);
                for (const sb of stickyBars) {
                    const sr = sb.getBoundingClientRect();
                    if (rectsOverlap(sr, barRect)) {
                        failures.push(`[BH-07] Sticky action bar overlaps fixed bottom bar: sticky.bottom=${sr.bottom.toFixed(1)} > bar.top=${barRect.top.toFixed(1)}`);
                    }
                }
                // Check last visible submit/primary CTA inside <main>
                const mainCtas = [...document.querySelectorAll('main button[type="submit"], main .btn-primary')].filter(isTrulyVisible);
                if (mainCtas.length > 0) {
                    const lastCta = mainCtas[mainCtas.length - 1];
                    const cr = lastCta.getBoundingClientRect();
                    if (rectsOverlap(cr, barRect)) {
                        failures.push(`[BH-07] Last main CTA covered by fixed bottom bar: cta="${(lastCta.innerText || '').trim()}" cta.bottom=${cr.bottom.toFixed(1)} bar.top=${barRect.top.toFixed(1)}`);
                    }
                }
            }
        }

        // BH-08: No text clipping on interactive controls
        const textControls = [...document.querySelectorAll('button, .btn, .pill, [role="tab"]')];
        for (const el of textControls) {
            if (!isTrulyVisible(el)) continue;
            if (el.classList.contains('truncate')) continue;
            if (el.scrollWidth > el.clientWidth + 2) {
                failures.push(`[BH-08] Clipped control text: "${(el.innerText || '').trim()}" scrollWidth=${el.scrollWidth} > clientWidth=${el.clientWidth}`);
            }
        }

        // AS-01: Forbidden purple/indigo/violet/neon gradients
        const allEls = [...document.querySelectorAll('*')];
        for (const el of allEls) {
            if (!isTrulyVisible(el)) continue;
            const cls = typeof el.className === 'string' ? el.className : '';
            if (/\b(bg-(purple|indigo|violet)-\d+|from-(purple|indigo|violet)-\d+|to-cyan-\d+)\b/.test(cls)) {
                failures.push(`[AS-01] Forbidden purple/neon Tailwind class on <${el.tagName.toLowerCase()}>: "${cls}"`);
            }
            const bgImg = getComputedStyle(el).backgroundImage;
            if (bgImg && bgImg.includes('gradient')) {
                // Parse rgb/rgba stops inside gradient
                const rgbMatches = [...bgImg.matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)/g)];
                for (const m of rgbMatches) {
                    const r = Number(m[1]) / 255;
                    const g = Number(m[2]) / 255;
                    const b = Number(m[3]) / 255;
                    const max = Math.max(r, g, b);
                    const min = Math.min(r, g, b);
                    const d = max - min;
                    if (d === 0) continue;
                    const s = max === 0 ? 0 : d / max;
                    let h = 0;
                    if (max === r) h = ((g - b) / d) % 6;
                    else if (max === g) h = (b - r) / d + 2;
                    else h = (r - g) / d + 4;
                    h = Math.round(h * 60);
                    if (h < 0) h += 360;
                    if (h >= 245 && h <= 315 && s >= 0.45 && max >= 0.35) {
                        failures.push(`[AS-01] Purple/violet gradient detected (${bgImg.slice(0, 80)})`);
                    }
                }
            }
        }

        // AS-02: Emerald/green restricted strictly to "Buka" status badges (no dot inside card badges)
        for (const el of allEls) {
            if (!isTrulyVisible(el)) continue;
            const cls = typeof el.className === 'string' ? el.className : '';
            const styleAttr = el.getAttribute('style') || '';
            const hasEmerald = /\b(emerald|green|teal)-\d+|\bbadge-open\b/i.test(cls) || /#0f766e/i.test(styleAttr);
            if (!hasEmerald) continue;

            const text = (el.innerText || '').trim().toLowerCase();
            const isStatusContext =
                /\b(buka|sedang buka|buka sekarang)\b/.test(text) &&
                !/\btutup\b/.test(text) &&
                text.length <= 30;

            if (!isStatusContext) {
                failures.push(`[AS-02] Emerald/green/teal used outside Buka status: class="${cls}" text="${text.slice(0, 40)}"`);
            }

            if (cls.includes('badge') || /^(buka|sedang buka|buka sekarang|tutup|tutup sementara)$/.test(text)) {
                const dotChild = el.querySelector('.live-dot, span.rounded-full');
                if (dotChild && (dotChild.innerText || '').trim() === '') {
                    failures.push(`[AS-02] Status badge contains forbidden dot indicator: "${(el.innerText || '').trim()}"`);
                }
            }
        }

        // AS-03: Required Nusantara Palette tokens
        if (checkPalette) {
            const rootStyles = getComputedStyle(document.documentElement);
            const brand = rootStyles.getPropertyValue('--color-brand').trim().toLowerCase();
            const canvas = rootStyles.getPropertyValue('--color-canvas').trim().toLowerCase();
            const brandSoft = rootStyles.getPropertyValue('--color-brand-soft').trim().toLowerCase();
            const ink = rootStyles.getPropertyValue('--color-ink').trim().toLowerCase();
            if (brand && brand !== '#d92332' && brand !== 'rgb(217, 35, 50)') {
                failures.push(`[AS-03] --color-brand expected #d92332, got "${brand}"`);
            }
            if (canvas && !['#faf9f6', '#faf9f7', 'rgb(250, 249, 246)', 'rgb(250, 249, 247)'].includes(canvas)) {
                failures.push(`[AS-03] --color-canvas expected #faf9f6/#faf9f7, got "${canvas}"`);
            }
            if (brandSoft && brandSoft !== '#fef2f2' && brandSoft !== 'rgb(254, 242, 242)') {
                failures.push(`[AS-03] --color-brand-soft expected #fef2f2, got "${brandSoft}"`);
            }
            if (ink && ink !== '#18181b' && ink !== 'rgb(24, 24, 27)') {
                failures.push(`[AS-03] --color-ink expected #18181b, got "${ink}"`);
            }
        }
        if (checkBrandButtons) {
            const primaryBtns = [...document.querySelectorAll('.btn-primary, .btn-wa')].filter(isTrulyVisible);
            for (const btn of primaryBtns) {
                const bg = getComputedStyle(btn).backgroundColor;
                if (bg !== 'rgb(217, 35, 50)') {
                    failures.push(`[AS-03] .btn-primary/.btn-wa background expected rgb(217, 35, 50), got ${bg} on "${(btn.innerText || '').trim()}"`);
                }
            }
        }

        // AS-04: Anti-slop shadows, bounce, backdrop-blur restrictions
        for (const el of allEls) {
            if (!isTrulyVisible(el)) continue;
            const cls = typeof el.className === 'string' ? el.className : '';
            if (cls.includes('animate-bounce') && el.closest('article, .card, .card-lift')) {
                failures.push(`[AS-04] Forbidden animate-bounce on card element`);
            }
            if (/backdrop-blur/.test(cls)) {
                const allowed =
                    Boolean(el.closest('header, .bottom-nav, .sticky-mobile, .bg-batik-crimson, [role="dialog"]')) ||
                    cls.includes('favorit-btn') ||
                    cls.includes('backdrop-blur-sm') && el.classList.contains('fixed') ||
                    cls.includes('inset-0');
                if (!allowed) {
                    failures.push(`[AS-04] Disallowed backdrop-blur outside header/bottom-nav/modal/hero: "${cls}"`);
                }
            }
        }

        // AS-05: Zero emoji presentation characters in headings, buttons, badges
        const emojiRe = /\p{Emoji_Presentation}/u;
        const emojiTargets = [...document.querySelectorAll('h1, h2, h3, h4, button, .btn, [role="button"], .badge')];
        for (const el of emojiTargets) {
            if (!isTrulyVisible(el)) continue;
            const txt = (el.innerText || '').trim();
            if (emojiRe.test(txt)) {
                failures.push(`[AS-05] Emoji found in <${el.tagName.toLowerCase()}>: "${txt.slice(0, 60)}"`);
            }
        }

        // AS-06 & AS-07: Forbidden copy & Indonesian consistency
        if ((document.documentElement.getAttribute('lang') || '').toLowerCase() !== 'id') {
            failures.push(`[AS-07] <html lang="id"> missing (got "${document.documentElement.getAttribute('lang')}")`);
        }

        const bodyText = document.body.innerText || '';
        const lowerText = bodyText.toLowerCase();
        const forbiddenCopies = [
            'lorem ipsum',
            'dolor sit amet',
            'john doe',
            'jane smith',
            'revolusi digital masa depan',
            'solusi inovatif terintegrasi berbasis ai',
            'tingkatkan produktivitas anda ke level berikutnya',
        ];
        for (const phrase of forbiddenCopies) {
            if (lowerText.includes(phrase)) {
                failures.push(`[AS-06] Forbidden copy found: "${phrase}"`);
            }
        }
        // Word-boundary checks for brand & placeholder tokens (prevents "produk andalan" matching "produk a")
        for (const wordRe of [/\bacme\b/i, /\bnexus\b/i, /\bsmartflow\b/i, /\btoko test 1\b/i, /\bproduk a\b/i, /\buser 123\b/i]) {
            if (wordRe.test(bodyText)) {
                failures.push(`[AS-06] Forbidden brand placeholder matched ${wordRe}`);
            }
        }
        if (bodyText.includes('Captions siap pakai')) {
            failures.push(`[AS-07] English plural "Captions siap pakai" found (expected "Caption siap pakai")`);
        }
        if (/diunduh sebagai PNG|unduh sebagai PNG/i.test(bodyText) && lowerText.includes('poster')) {
            failures.push(`[AS-07] Poster Studio copy references PNG instead of JPG`);
        }
        if (/\b(Submit Product|Add Product)\b/.test(bodyText)) {
            failures.push(`[AS-07] Raw English UI label found in body text`);
        }

        // AS-08: Debug tokens in HTML (word-boundary safe so .add(...) does not match dd())
        const html = document.documentElement.outerHTML;
        for (const dbgRe of [/\bdd\(/, /\bvar_dump\(/, /\bconsole\.log\(/, /\b(window\.)?(alert|confirm|prompt)\(/]) {
            if (dbgRe.test(html)) {
                failures.push(`[AS-08] Debug/forbidden token ${dbgRe} found in rendered HTML`);
            }
        }

        // AS-09: Zero dead links & dead buttons
        const deadLinks = document.querySelectorAll('a[href="#"], a[href=""], a:not([href])');
        if (deadLinks.length > 0) {
            failures.push(`[AS-09] Found ${deadLinks.length} dead <a> link(s) (href="#", empty, or missing)`);
        }

        const visibleButtons = [...document.querySelectorAll('button')].filter(isTrulyVisible);
        const wiredIds = new Set([
            'ps-back',
            'ps-next',
            'ps-copy-caption',
            'download-poster',
            'download-poster-preview',
            'qr-download',
        ]);
        for (const btn of visibleButtons) {
            const type = (btn.getAttribute('type') || 'submit').toLowerCase();
            if (type === 'submit' && btn.closest('form')) continue;
            const hasAttrHandler = [...btn.attributes].some(
                (a) =>
                    a.name === 'onclick' ||
                    a.name.startsWith('@click') ||
                    a.name.startsWith('x-on:click') ||
                    a.name.startsWith('data-cap-tab'),
            );
            if (hasAttrHandler || wiredIds.has(btn.id)) continue;
            failures.push(
                `[AS-09] Potentially dead <button>: id="${btn.id || '-'}" text="${(btn.innerText || '').trim().slice(0, 40)}"`,
            );
        }

        return failures;
    }, { viewportName, checkPalette, checkBrandButtons });

    if (report.length > 0) {
        throw new Error(`Audit failed on ${label} (${viewportName}):\n - ${report.join('\n - ')}`);
    }
}

export function auditBuildAndAssets() {
    const manifestPath = path.join(PUBLIC_DIR, 'build', 'manifest.json');
    assert(fs.existsSync(manifestPath), '[AS-10] public/build/manifest.json must exist');
    assert(!fs.existsSync(path.join(PUBLIC_DIR, 'hot')), '[AS-10] public/hot must NOT exist');

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    for (const entry of Object.values(manifest)) {
        if (!entry?.file || !entry.file.endsWith('.js')) continue;
        const jsPath = path.join(PUBLIC_DIR, 'build', entry.file);
        if (!fs.existsSync(jsPath)) continue;
        const jsCode = fs.readFileSync(jsPath, 'utf8');
        for (const forbiddenRe of [/\b(window\.)?alert\(/, /\b(window\.)?confirm\(/, /\b(window\.)?prompt\(/, /\bdd\(/, /\bvar_dump\(/, /\bconsole\.log\(/]) {
            assert(!forbiddenRe.test(jsCode), `[AS-08] Built JS (${entry.file}) must not match ${forbiddenRe}`);
        }
    }
}
