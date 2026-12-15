import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import net from 'node:net';
import http from 'node:http';
import { spawn, execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '..', '..', '..');
export const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
export const STORAGE_PUBLIC_DIR = path.join(ROOT_DIR, 'storage', 'app', 'public');

function walkFiles(dir, baseDir = dir, files = new Set(), dirs = []) {
    if (!fs.existsSync(dir)) return { files, dirs };
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        const rel = path.relative(baseDir, full);
        if (entry.isDirectory()) {
            dirs.push(rel);
            walkFiles(full, baseDir, files, dirs);
        } else {
            files.add(rel);
        }
    }
    return { files, dirs };
}

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function isPortInUse(port) {
    return new Promise((resolve) => {
        const socket = net.createConnection({ host: '127.0.0.1', port });
        socket.setTimeout(1000);
        socket.once('connect', () => {
            socket.destroy();
            resolve(true);
        });
        socket.once('timeout', () => {
            socket.destroy();
            resolve(false);
        });
        socket.once('error', () => resolve(false));
    });
}

function probeUp(port) {
    return new Promise((resolve) => {
        const req = http.get(
            { hostname: '127.0.0.1', port, path: '/up', timeout: 1500 },
            (res) => {
                res.resume();
                resolve(res.statusCode === 200);
            },
        );
        req.on('error', () => resolve(false));
        req.on('timeout', () => {
            req.destroy();
            resolve(false);
        });
    });
}

async function removeFileWithRetry(filePath, retries = 10) {
    for (let i = 0; i < retries; i++) {
        if (!fs.existsSync(filePath)) return;
        try {
            fs.unlinkSync(filePath);
            return;
        } catch {
            await sleep(120);
        }
    }
    try {
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } catch {
        // Ignore stubborn lock after retries
    }
}

export function runPreflightChecks() {
    const configCache = path.join(ROOT_DIR, 'bootstrap', 'cache', 'config.php');
    if (fs.existsSync(configCache)) {
        throw new Error(
            `Preflight failed: ${configCache} exists. Run "php artisan config:clear" before E2E so isolated DB_DATABASE and APP_URL overrides take effect.`,
        );
    }

    const routesCache = path.join(ROOT_DIR, 'bootstrap', 'cache', 'routes-v7.php');
    if (fs.existsSync(routesCache)) {
        throw new Error(
            `Preflight failed: ${routesCache} exists. Run "php artisan route:clear" before E2E so APP_STOREFRONT_DOMAIN overrides take effect.`,
        );
    }

    const manifestPath = path.join(PUBLIC_DIR, 'build', 'manifest.json');
    if (!fs.existsSync(manifestPath)) {
        throw new Error(
            `Preflight failed: ${manifestPath} is missing. Run "npm run build" before running E2E tests.`,
        );
    }

    const hotPath = path.join(PUBLIC_DIR, 'hot');
    if (fs.existsSync(hotPath)) {
        throw new Error(
            `Preflight failed (AS-10): ${hotPath} exists. Stop Vite dev server or remove public/hot and run "npm run build".`,
        );
    }

    const dbPath = path.join(ROOT_DIR, 'database', 'database.sqlite');
    if (!fs.existsSync(dbPath)) {
        throw new Error(`Preflight failed: ${dbPath} not found.`);
    }
}

export async function startIsolatedServer({ port = Number(process.env.E2E_PORT || 8097) } = {}) {
    runPreflightChecks();

    if (await isPortInUse(port)) {
        throw new Error(
            `Port 127.0.0.1:${port} is already in use. Stop the existing server or set E2E_PORT to an unused port.`,
        );
    }

    const sourceDb = path.join(ROOT_DIR, 'database', 'database.sqlite');
    const serverPhp = path.join(
        ROOT_DIR,
        'vendor',
        'laravel',
        'framework',
        'src',
        'Illuminate',
        'Foundation',
        'resources',
        'server.php',
    );
    if (!fs.existsSync(serverPhp)) {
        throw new Error(`Laravel server.php not found at ${serverPhp}`);
    }

    const preRunSnapshot = walkFiles(STORAGE_PUBLIC_DIR);

    const uniqueTag = `sobatlokal-e2e-${process.pid}-${Date.now()}`;
    const tmpDbPath = path.join(os.tmpdir(), `${uniqueTag}.sqlite`);
    fs.copyFileSync(sourceDb, tmpDbPath);
    for (const suffix of ['-wal', '-shm']) {
        if (fs.existsSync(`${sourceDb}${suffix}`)) {
            fs.copyFileSync(`${sourceDb}${suffix}`, `${tmpDbPath}${suffix}`);
        }
    }

    const env = {
        ...process.env,
        APP_ENV: 'local',
        DB_CONNECTION: 'sqlite',
        DB_DATABASE: tmpDbPath,
        APP_URL: `http://127.0.0.1:${port}`,
        APP_STOREFRONT_DOMAIN: 'sobatlokal.test',
        GEMINI_API_KEY: '',
    };

    const migrateRes = spawnSync('php', ['artisan', 'migrate', '--force'], {
        cwd: ROOT_DIR,
        env,
        encoding: 'utf8',
    });
    if (migrateRes.status !== 0) {
        await removeFileWithRetry(tmpDbPath);
        throw new Error(
            `Isolated DB migration failed (exit ${migrateRes.status}):\n${migrateRes.stdout}\n${migrateRes.stderr}`,
        );
    }

    const proc = spawn('php', ['-S', `127.0.0.1:${port}`, serverPhp], {
        cwd: PUBLIC_DIR,
        env,
        stdio: ['ignore', 'pipe', 'pipe'],
    });

    let stderrLog = '';
    proc.stderr?.on('data', (chunk) => {
        stderrLog += chunk.toString();
        if (stderrLog.length > 8000) stderrLog = stderrLog.slice(-8000);
    });

    let exitedEarly = false;
    proc.once('exit', (code) => {
        exitedEarly = code !== null;
    });

    const baseUrl = `http://127.0.0.1:${port}`;
    let cleaned = false;

    async function cleanup() {
        if (cleaned) return;
        cleaned = true;

        if (proc.pid && !proc.killed) {
            if (process.platform === 'win32') {
                try {
                    execFileSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], {
                        stdio: 'ignore',
                    });
                } catch {
                    try {
                        proc.kill('SIGKILL');
                    } catch {
                        // Ignore
                    }
                }
            } else {
                try {
                    proc.kill('SIGTERM');
                } catch {
                    // Ignore
                }
            }
        }

        await sleep(150);

        for (const suffix of ['', '-wal', '-shm', '-journal']) {
            await removeFileWithRetry(`${tmpDbPath}${suffix}`);
        }

        // Remove only files added under storage/app/public since pre-run snapshot
        const postRun = walkFiles(STORAGE_PUBLIC_DIR);
        for (const rel of postRun.files) {
            if (!preRunSnapshot.files.has(rel)) {
                const target = path.join(STORAGE_PUBLIC_DIR, rel);
                try {
                    fs.unlinkSync(target);
                } catch {
                    // Ignore
                }
            }
        }
        // Remove newly created empty directories (deepest first)
        const newDirs = postRun.dirs
            .filter((d) => !preRunSnapshot.dirs.includes(d))
            .sort((a, b) => b.length - a.length);
        for (const relDir of newDirs) {
            const targetDir = path.join(STORAGE_PUBLIC_DIR, relDir);
            try {
                if (fs.existsSync(targetDir) && fs.readdirSync(targetDir).length === 0) {
                    fs.rmdirSync(targetDir);
                }
            } catch {
                // Ignore
            }
        }
    }

    const onSignal = async (signal) => {
        await cleanup();
        process.exit(signal === 'SIGINT' ? 130 : 143);
    };
    process.once('SIGINT', onSignal);
    process.once('SIGTERM', onSignal);

    const deadline = Date.now() + 15000;
    let ready = false;
    while (Date.now() < deadline) {
        if (exitedEarly) {
            await cleanup();
            throw new Error(`PHP server exited prematurely on port ${port}:\n${stderrLog}`);
        }
        if (await probeUp(port)) {
            ready = true;
            break;
        }
        await sleep(150);
    }

    if (!ready) {
        await cleanup();
        throw new Error(`Timed out waiting for ${baseUrl}/up\n${stderrLog}`);
    }

    return {
        port,
        baseUrl,
        host: `127.0.0.1:${port}`,
        storefrontDomain: 'sobatlokal.test',
        subdomainHost(slug) {
            return `${slug}.sobatlokal.test:${port}`;
        },
        subdomainUrl(slug, reqPath = '/') {
            const p = reqPath.startsWith('/') ? reqPath : `/${reqPath}`;
            return `http://${slug}.sobatlokal.test:${port}${p}`;
        },
        tmpDbPath,
        getStderr: () => stderrLog,
        async cleanup() {
            process.removeListener('SIGINT', onSignal);
            process.removeListener('SIGTERM', onSignal);
            await cleanup();
        },
    };
}
