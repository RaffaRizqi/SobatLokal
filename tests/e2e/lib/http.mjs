import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

export function extractCsrfToken(html) {
    if (!html) return null;
    const metaMatch = html.match(/<meta\s+name=["']csrf-token["']\s+content=["']([^"']+)["']/i);
    if (metaMatch) return metaMatch[1];
    const inputMatch = html.match(/<input[^>]+name=["']_token["'][^>]+value=["']([^"']+)["']/i)
        || html.match(/<input[^>]+value=["']([^"']+)["'][^>]+name=["']_token["']/i);
    return inputMatch ? inputMatch[1] : null;
}

function buildMultipartBody(fields = {}, files = {}) {
    const boundary = `----SobatLokalE2E${Math.random().toString(36).slice(2)}${Date.now()}`;
    const chunks = [];

    for (const [key, value] of Object.entries(fields)) {
        if (value === undefined || value === null) continue;
        chunks.push(
            Buffer.from(
                `--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${String(value)}\r\n`,
            ),
        );
    }

    for (const [key, fileSpec] of Object.entries(files)) {
        if (!fileSpec) continue;
        const buffer = Buffer.isBuffer(fileSpec.data)
            ? fileSpec.data
            : fs.readFileSync(fileSpec.path);
        const filename = fileSpec.filename || (fileSpec.path ? path.basename(fileSpec.path) : 'upload.bin');
        const contentType = fileSpec.contentType || 'application/octet-stream';
        chunks.push(
            Buffer.from(
                `--${boundary}\r\nContent-Disposition: form-data; name="${key}"; filename="${filename}"\r\nContent-Type: ${contentType}\r\n\r\n`,
            ),
        );
        chunks.push(buffer);
        chunks.push(Buffer.from('\r\n'));
    }

    chunks.push(Buffer.from(`--${boundary}--\r\n`));
    return {
        boundary,
        body: Buffer.concat(chunks),
    };
}

export class HttpClient {
    constructor(server) {
        this.server = server;
        this.cookiesByHost = new Map();
        this.lastCsrf = null;
        this.lastCsrfByHost = new Map();
    }

    clone() {
        return new HttpClient(this.server);
    }

    _hostKey(host) {
        const raw = host || this.server.host;
        return raw.split(':')[0].toLowerCase();
    }

    _getCookieHeader(host) {
        const jar = this.cookiesByHost.get(this._hostKey(host));
        if (!jar || jar.size === 0) return '';
        return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
    }

    _storeSetCookies(host, setCookieHeaders) {
        if (!setCookieHeaders) return;
        const list = Array.isArray(setCookieHeaders) ? setCookieHeaders : [setCookieHeaders];
        const key = this._hostKey(host);
        if (!this.cookiesByHost.has(key)) {
            this.cookiesByHost.set(key, new Map());
        }
        const jar = this.cookiesByHost.get(key);
        for (const header of list) {
            const firstPart = header.split(';')[0];
            const eqIdx = firstPart.indexOf('=');
            if (eqIdx <= 0) continue;
            const name = firstPart.slice(0, eqIdx).trim();
            const value = firstPart.slice(eqIdx + 1).trim();
            if (/max-age=0/i.test(header) || value === '' || value === 'deleted') {
                jar.delete(name);
            } else {
                jar.set(name, value);
            }
        }
    }

    _rawRequest({ method = 'GET', reqPath = '/', host, headers = {}, body = null }) {
        const targetHost = host || this.server.host;
        const cookieHeader = this._getCookieHeader(targetHost);
        const reqHeaders = {
            Host: targetHost,
            'User-Agent': 'SobatLokal-E2E/1.0',
            ...headers,
        };
        if (cookieHeader) {
            reqHeaders.Cookie = cookieHeader;
        }
        if (body && !reqHeaders['Content-Length']) {
            reqHeaders['Content-Length'] = Buffer.byteLength(body);
        }

        return new Promise((resolve, reject) => {
            const req = http.request(
                {
                    hostname: '127.0.0.1',
                    port: this.server.port,
                    path: reqPath,
                    method,
                    headers: reqHeaders,
                    timeout: 20000,
                },
                (res) => {
                    const chunks = [];
                    res.on('data', (chunk) => chunks.push(chunk));
                    res.on('end', () => {
                        const buf = Buffer.concat(chunks);
                        const text = buf.toString('utf8');
                        this._storeSetCookies(targetHost, res.headers['set-cookie']);
                        const token = extractCsrfToken(text);
                        if (token) {
                            this.lastCsrf = token;
                            this.lastCsrfByHost.set(this._hostKey(targetHost), token);
                        }
                        resolve({
                            status: res.statusCode ?? 0,
                            headers: res.headers,
                            location: res.headers.location || null,
                            body: text,
                            buffer: buf,
                            json() {
                                return JSON.parse(text);
                            },
                        });
                    });
                },
            );
            req.on('error', reject);
            req.on('timeout', () => {
                req.destroy(new Error(`HTTP timeout on ${method} ${reqPath}`));
            });
            if (body) req.write(body);
            req.end();
        });
    }

    async request({
        method = 'GET',
        path: reqPath = '/',
        host,
        headers = {},
        body = null,
        followRedirects = false,
        maxRedirects = 5,
    } = {}) {
        let currentMethod = method;
        let currentPath = reqPath;
        let currentHost = host || this.server.host;
        let currentBody = body;
        let currentHeaders = { ...headers };

        for (let hop = 0; hop <= maxRedirects; hop++) {
            const res = await this._rawRequest({
                method: currentMethod,
                reqPath: currentPath,
                host: currentHost,
                headers: currentHeaders,
                body: currentBody,
            });
            if (!followRedirects || !res.location || ![301, 302, 303, 307, 308].includes(res.status)) {
                return res;
            }
            const parsed = new URL(res.location, `http://${currentHost}${currentPath}`);
            currentHost = parsed.host;
            currentPath = `${parsed.pathname}${parsed.search}`;
            if ([301, 302, 303].includes(res.status)) {
                currentMethod = 'GET';
                currentBody = null;
                delete currentHeaders['Content-Type'];
                delete currentHeaders['Content-Length'];
            }
        }

        throw new Error(`Exceeded maxRedirects (${maxRedirects}) starting from ${reqPath}`);
    }

    get(reqPath, opts = {}) {
        return this.request({ method: 'GET', path: reqPath, ...opts });
    }

    async getCsrfToken(reqPath = '/', opts = {}) {
        const res = await this.get(reqPath, opts);
        const hostKey = this._hostKey(opts.host);
        const token = extractCsrfToken(res.body) || this.lastCsrfByHost.get(hostKey) || this.lastCsrf;
        if (!token) {
            throw new Error(`CSRF token not found at ${reqPath} (HTTP ${res.status})`);
        }
        return { token, res };
    }

    async _sendForm(method, reqPath, fields = {}, opts = {}) {
        const { host, headers = {}, json = false, followRedirects = false, csrfPath } = opts;
        const hostKey = this._hostKey(host);
        let token = fields._token || this.lastCsrfByHost.get(hostKey) || this.lastCsrf;
        if (!token && csrfPath !== false) {
            const fetched = await this.getCsrfToken(csrfPath || '/', { host });
            token = fetched.token;
        }

        if (json) {
            const payload = JSON.stringify(fields);
            return this.request({
                method,
                path: reqPath,
                host,
                followRedirects,
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    ...(token ? { 'X-CSRF-TOKEN': token } : {}),
                    ...headers,
                },
                body: payload,
            });
        }

        const params = new URLSearchParams();
        if (token && fields._token === undefined) {
            params.set('_token', token);
        }
        for (const [k, v] of Object.entries(fields)) {
            if (v === undefined || v === null) continue;
            params.set(k, String(v));
        }

        return this.request({
            method,
            path: reqPath,
            host,
            followRedirects,
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                ...headers,
            },
            body: params.toString(),
        });
    }

    post(reqPath, fields = {}, opts = {}) {
        return this._sendForm('POST', reqPath, fields, opts);
    }

    put(reqPath, fields = {}, opts = {}) {
        if (opts.json) return this._sendForm('PUT', reqPath, fields, opts);
        return this._sendForm('POST', reqPath, { ...fields, _method: 'PUT' }, opts);
    }

    patch(reqPath, fields = {}, opts = {}) {
        if (opts.json) return this._sendForm('PATCH', reqPath, fields, opts);
        return this._sendForm('POST', reqPath, { ...fields, _method: 'PATCH' }, opts);
    }

    del(reqPath, fields = {}, opts = {}) {
        if (opts.json) return this._sendForm('DELETE', reqPath, fields, opts);
        return this._sendForm('POST', reqPath, { ...fields, _method: 'DELETE' }, opts);
    }

    async postMultipart(reqPath, fields = {}, files = {}, opts = {}) {
        const { host, headers = {}, json = false, followRedirects = false, csrfPath } = opts;
        const hostKey = this._hostKey(host);
        let token = fields._token || this.lastCsrfByHost.get(hostKey) || this.lastCsrf;
        if (!token && csrfPath !== false) {
            const fetched = await this.getCsrfToken(csrfPath || '/', { host });
            token = fetched.token;
        }
        const allFields = token && fields._token === undefined ? { _token: token, ...fields } : { ...fields };
        const { boundary, body } = buildMultipartBody(allFields, files);

        return this.request({
            method: 'POST',
            path: reqPath,
            host,
            followRedirects,
            headers: {
                'Content-Type': `multipart/form-data; boundary=${boundary}`,
                ...(json ? { Accept: 'application/json' } : {}),
                ...(token ? { 'X-CSRF-TOKEN': token } : {}),
                ...headers,
            },
            body,
        });
    }

    async loginAs(email, password) {
        await this.getCsrfToken('/masuk');
        const res = await this.post(
            '/masuk',
            { email, password },
            { csrfPath: false, followRedirects: false },
        );
        return res;
    }

    async logout() {
        const hostKey = this._hostKey();
        if (!this.lastCsrfByHost.get(hostKey) && !this.lastCsrf) {
            await this.getCsrfToken('/');
        }
        return this.post('/keluar', {}, { csrfPath: false, followRedirects: false });
    }
}
