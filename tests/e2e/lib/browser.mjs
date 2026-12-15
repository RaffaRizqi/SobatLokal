import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { ROOT_DIR } from './server.mjs';

const require = createRequire(import.meta.url);

function findPlaywrightCorePath() {
    const candidates = [
        path.join(ROOT_DIR, 'node_modules', 'playwright-core', 'index.js'),
        path.join(ROOT_DIR, 'node_modules', 'playwright', 'index.js'),
    ];

    try {
        const globalRoot = execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
        if (globalRoot) {
            candidates.push(
                path.join(globalRoot, 'playwright-core', 'index.js'),
                path.join(globalRoot, 'playwright', 'index.js'),
                path.join(globalRoot, '@playwright', 'cli', 'node_modules', 'playwright-core', 'index.js'),
                path.join(globalRoot, '@playwright', 'cli', 'node_modules', 'playwright', 'index.js'),
            );
        }
    } catch {
        // Ignore npm root failure and continue with npx cache search
    }

    const localAppData = process.env.LOCALAPPDATA || '';
    if (localAppData) {
        const npxDir = path.join(localAppData, 'npm-cache', '_npx');
        if (fs.existsSync(npxDir)) {
            for (const hashDir of fs.readdirSync(npxDir)) {
                candidates.push(
                    path.join(npxDir, hashDir, 'node_modules', 'playwright-core', 'index.js'),
                    path.join(npxDir, hashDir, 'node_modules', 'playwright', 'index.js'),
                );
            }
        }
    }

    for (const candidate of candidates) {
        if (fs.existsSync(candidate)) {
            return candidate;
        }
    }

    throw new Error(
        `Could not locate playwright-core. Checked:\n${candidates.map((c) => ` - ${c}`).join('\n')}`,
    );
}

export function findBrowserExecutable() {
    const candidates = [
        process.env.E2E_CHROME_PATH,
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
        process.env.LOCALAPPDATA
            ? path.join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe')
            : null,
        'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
        '/usr/bin/google-chrome',
        '/usr/bin/chromium',
        '/usr/bin/chromium-browser',
    ].filter(Boolean);

    for (const exe of candidates) {
        if (fs.existsSync(exe)) {
            return exe;
        }
    }

    return undefined;
}

export async function launchE2EBrowser() {
    const pwPath = findPlaywrightCorePath();
    const { chromium } = require(pwPath);
    const executablePath = findBrowserExecutable();

    const browser = await chromium.launch({
        headless: true,
        executablePath,
        args: ['--host-resolver-rules=MAP *.sobatlokal.test 127.0.0.1'],
    });

    return browser;
}

export const VIEWPORTS = {
    mobile: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
    tablet: { viewport: { width: 768, height: 1024 }, hasTouch: true, isMobile: false },
    desktop: { viewport: { width: 1280, height: 800 }, hasTouch: false, isMobile: false },
};

export async function createViewportContext(browser, viewportKey = 'desktop') {
    const config = VIEWPORTS[viewportKey] ?? VIEWPORTS.desktop;
    const context = await browser.newContext({
        ...config,
        locale: 'id-ID',
        acceptDownloads: true,
    });
    return context;
}
