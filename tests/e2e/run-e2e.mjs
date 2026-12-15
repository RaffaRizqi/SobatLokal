import { startIsolatedServer } from './lib/server.mjs';
import { launchE2EBrowser } from './lib/browser.mjs';
import { assertionStats } from './lib/assertions.mjs';
import { runTier1 } from './specs/tier1-features.mjs';
import { runTier2, runTier2RateLimits } from './specs/tier2-boundaries.mjs';
import { runTier3 } from './specs/tier3-cross-feature.mjs';
import { runTier4 } from './specs/tier4-journeys-responsive.mjs';

function parseArgs(argv) {
    let tier = 'all';
    let only = '';
    for (const arg of argv) {
        if (arg.startsWith('--tier=')) {
            tier = arg.slice('--tier='.length).toLowerCase();
        } else if (arg.startsWith('--only=')) {
            only = arg.slice('--only='.length).toLowerCase();
        }
    }
    if (!['all', '1', '2', '3', '4'].includes(tier)) {
        throw new Error(`Invalid --tier="${tier}". Expected 1, 2, 3, 4, or all.`);
    }
    return { tier, only };
}

async function main() {
    const { tier, only } = parseArgs(process.argv.slice(2));
    const startedAt = Date.now();

    console.log(`SobatLokal E2E Suite (tier=${tier}${only ? `, only="${only}"` : ''})`);
    console.log('Starting isolated PHP server & temp SQLite DB...');

    const server = await startIsolatedServer();
    let browser = null;
    const results = [];

    const record = async (id, title, fn) => {
        if (only && !`${id} ${title}`.toLowerCase().includes(only)) {
            return;
        }
        const t0 = Date.now();
        const beforeAsserts = assertionStats.count;
        try {
            await fn();
            const ms = Date.now() - t0;
            const checks = assertionStats.count - beforeAsserts;
            results.push({ id, title, status: 'PASS', ms, checks });
            console.log(`  [PASS] ${id} (${ms}ms) - ${title}`);
        } catch (err) {
            const ms = Date.now() - t0;
            const message = err?.stack || err?.message || String(err);
            results.push({ id, title, status: 'FAIL', ms, error: err?.message || String(err) });
            console.error(`  [FAIL] ${id} (${ms}ms) - ${title}\n         ${message.split('\n').join('\n         ')}`);
        }
    };

    try {
        browser = await launchE2EBrowser();
        console.log(`Server ready at ${server.baseUrl} (DB: ${server.tmpDbPath})`);

        const ctx = { server, browser, record };

        if (tier === 'all' || tier === '1') {
            console.log('\n--- Tier 1: Isolated Feature & Contract Checks ---');
            await runTier1(ctx);
        }
        if (tier === 'all' || tier === '2') {
            console.log('\n--- Tier 2: Boundary, Validation, Security & Edge Checks ---');
            await runTier2(ctx);
        }
        if (tier === 'all' || tier === '3') {
            console.log('\n--- Tier 3: Pairwise Combinatorial Matrices ---');
            await runTier3(ctx);
        }
        if (tier === 'all' || tier === '4') {
            console.log('\n--- Tier 4: Real-World Journeys & 390/768/1280px Audit ---');
            await runTier4(ctx);
        }
        if (tier === 'all' || tier === '2') {
            console.log('\n--- Tier 2 (Final): Rate-Limit Exhaustion Checks (429) ---');
            await runTier2RateLimits(ctx);
        }
    } finally {
        if (browser) {
            await browser.close().catch(() => {});
        }
        await server.cleanup();
    }

    const totalMs = Date.now() - startedAt;
    const passed = results.filter((r) => r.status === 'PASS');
    const failed = results.filter((r) => r.status === 'FAIL');

    console.log('\n============================================================');
    console.log(
        `Summary: ${passed.length} passed, ${failed.length} failed, ${results.length} total | ${assertionStats.count} explicit assertions | ${(totalMs / 1000).toFixed(2)}s`,
    );
    if (failed.length > 0) {
        console.log('Failed tests:');
        for (const f of failed) {
            console.log(` - ${f.id}: ${f.error}`);
        }
    }
    console.log('============================================================');

    if (results.length === 0) {
        console.error('No tests matched filter.');
        process.exit(1);
    }
    process.exit(failed.length > 0 ? 1 : 0);
}

main().catch((err) => {
    console.error(err?.stack || err);
    process.exit(1);
});
