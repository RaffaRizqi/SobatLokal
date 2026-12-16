<?php

use Illuminate\Support\Facades\Storage;

if (! function_exists('media_url')) {
    /**
     * URL untuk berkas yang tersimpan di public/images atau storage/app/public.
     */
    function media_url(?string $path): ?string
    {
        if (! $path) {
            return null;
        }

        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            return $path;
        }

        if (str_starts_with($path, '/')) {
            return asset(ltrim($path, '/'));
        }

        if (str_starts_with($path, 'images/')) {
            return asset($path);
        }

        return Storage::disk('public')->url($path);
    }
}

if (! function_exists('area_name')) {
    /**
     * Ambil nama kawasan dari alamat, mis. "Jl. Cigadung Raya No. 18, Dago, Bandung" => "Dago".
     */
    function area_name(?string $address): string
    {
        $parts = array_values(array_filter(array_map('trim', explode(',', (string) $address))));

        if ($parts === []) {
            return 'Indonesia';
        }

        $cities = ['bandung', 'cimahi', 'jakarta', 'bogor', 'depok', 'bekasi', 'tangerang', 'surabaya', 'yogyakarta', 'semarang', 'surakarta', 'solo', 'malang', 'makassar', 'denpasar', 'medan', 'palembang', 'balikpapan', 'samarinda', 'banjarmasin', 'manado', 'padang', 'pekanbaru', 'bandar lampung', 'mataram', 'kupang', 'ambon', 'jayapura', 'pontianak', 'batam', 'cirebon', 'pekalongan', 'sleman', 'bantul', 'badung', 'gianyar'];
        $last = end($parts);

        if (count($parts) > 1 && in_array(strtolower($last), $cities, true)) {
            $last = $parts[count($parts) - 2];
        }

        $last = preg_replace('/^jl\.?\s*/i', '', $last) ?? $last;
        $last = preg_replace('/\bno\.?\s*\d+.*$/i', '', $last) ?? $last;

        return \Illuminate\Support\Str::title(trim($last)) ?: 'Indonesia';
    }
}

if (! function_exists('rupiah')) {
    function rupiah(int|float|null $amount): string
    {
        return 'Rp'.number_format((int) $amount, 0, ',', '.');
    }
}

if (! function_exists('initials')) {
    function initials(string $name): string
    {
        $words = preg_split('/\s+/', trim($name)) ?: [];
        $letters = array_map(fn ($word) => mb_strtoupper(mb_substr($word, 0, 1)), array_slice($words, 0, 2));

        return implode('', $letters) ?: 'SL';
    }
}

if (! function_exists('storefront_url')) {
    /**
     * URL etalase UMKM: memakai subdomain jika APP_STOREFRONT_DOMAIN aktif, fallback ke /toko/{slug}.
     */
    function storefront_url(\App\Models\UmkmProfile $umkm): string
    {
        $domain = config('app.storefront_domain');

        if (is_string($domain) && $domain !== '') {
            $scheme = app()->environment('production') ? 'https' : (request()?->getScheme() ?: 'http');

            return $scheme.'://'.$umkm->slug.'.'.$domain;
        }

        return route('storefront', $umkm);
    }
}

if (! function_exists('main_app_url')) {
    /**
     * URL absolut ke aplikasi utama (di luar subdomain etalase).
     */
    function main_app_url(string $path = '/'): string
    {
        $base = rtrim((string) config('app.url'), '/');

        if ($base === '') {
            $fallback = rtrim(url('/'), '/');
            $parts = parse_url($fallback);
            $scheme = $parts['scheme'] ?? 'http';
            $host = strtolower((string) ($parts['host'] ?? ''));
            $port = isset($parts['port']) ? ':'.$parts['port'] : '';
            $domain = strtolower((string) (config('app.storefront_domain') ?: 'sobatlokal.test'));

            if ($host !== '' && str_ends_with($host, '.'.$domain)) {
                $host = $domain;
            }

            $base = $host !== '' ? $scheme.'://'.$host.$port : $fallback;
        }

        $trimmed = ltrim($path, '/');

        if ($trimmed === '') {
            return $base.'/';
        }

        if (! str_contains($trimmed, '?') && ! str_contains($trimmed, '#')) {
            $trimmed = rtrim($trimmed, '/');
        }

        return $base.'/'.$trimmed;
    }
}

if (! function_exists('escape_like')) {
    /**
     * Escape karakter wildcard LIKE (\, %, _) sebelum dipakai di query SQL.
     */
    function escape_like(string $value): string
    {
        return str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $value);
    }
}

if (! function_exists('gemini_ca_bundle_path')) {
    /**
     * Resolusi path CA bundle yang valid untuk cURL/TLS tanpa menonaktifkan verifikasi SSL.
     */
    function gemini_ca_bundle_path(): ?string
    {
        foreach (['CURL_CA_BUNDLE', 'SSL_CERT_FILE'] as $envKey) {
            $envPath = getenv($envKey) ?: ($_ENV[$envKey] ?? $_SERVER[$envKey] ?? null);
            if (is_string($envPath) && $envPath !== '' && is_file($envPath)) {
                return $envPath;
            }
        }

        foreach (['curl.cainfo', 'openssl.cafile'] as $iniKey) {
            $iniPath = ini_get($iniKey);
            if (is_string($iniPath) && $iniPath !== '' && is_file($iniPath)) {
                return $iniPath;
            }
        }

        if (class_exists(\Composer\CaBundle\CaBundle::class)) {
            $composerCa = \Composer\CaBundle\CaBundle::getSystemCaRootBundlePath();
            if (is_string($composerCa) && $composerCa !== '' && is_file($composerCa)) {
                return $composerCa;
            }
        }

        $candidates = [
            dirname(PHP_BINARY).DIRECTORY_SEPARATOR.'extras'.DIRECTORY_SEPARATOR.'ssl'.DIRECTORY_SEPARATOR.'cacert.pem',
            dirname(PHP_BINARY).DIRECTORY_SEPARATOR.'cacert.pem',
            'C:\\Program Files\\Git\\mingw64\\etc\\ssl\\certs\\ca-bundle.crt',
            'C:\\Program Files\\Git\\usr\\ssl\\certs\\ca-bundle.crt',
            'C:\\Program Files (x86)\\Git\\mingw64\\etc\\ssl\\certs\\ca-bundle.crt',
            '/etc/ssl/certs/ca-certificates.crt',
            '/etc/pki/tls/certs/ca-bundle.crt',
        ];

        foreach ($candidates as $candidate) {
            if (is_file($candidate)) {
                return $candidate;
            }
        }

        return null;
    }
}

if (! function_exists('gemini_http_client')) {
    /**
     * HTTP client untuk Gemini API dengan verifikasi SSL selalu aktif.
     */
    function gemini_http_client(int $timeout = 45): \Illuminate\Http\Client\PendingRequest
    {
        $client = \Illuminate\Support\Facades\Http::timeout($timeout)->acceptJson();
        $options = [];
        $caBundle = gemini_ca_bundle_path();

        if ($caBundle !== null) {
            $options['verify'] = $caBundle;
        }

        $httpsProxy = getenv('HTTPS_PROXY') ?: getenv('https_proxy');
        if (is_string($httpsProxy) && $httpsProxy !== '') {
            $options['proxy'] = ['https' => $httpsProxy];
        }

        if ($options !== []) {
            $client = $client->withOptions($options);
        }

        return $client;
    }
}

if (! function_exists('gemini_extract_text')) {
    /**
     * Ambil seluruh teks dari candidates.0.content.parts pada respons Gemini.
     *
     * @param  array<string, mixed>|null  $payload
     */
    function gemini_extract_text(?array $payload): string
    {
        $parts = data_get($payload, 'candidates.0.content.parts', []);

        if (! is_array($parts)) {
            return '';
        }

        return collect($parts)
            ->filter(fn ($part) => is_array($part) && is_string($part['text'] ?? null))
            ->map(fn (array $part) => $part['text'])
            ->implode("\n");
    }
}

if (! function_exists('gemini_extract_json')) {
    /**
     * Parse JSON dari respons teks Gemini (termasuk bila dibungkus markdown code fence).
     *
     * @return array<string, mixed>|null
     */
    function gemini_extract_json(?string $text): ?array
    {
        if (! is_string($text) || trim($text) === '') {
            return null;
        }

        $clean = trim(preg_replace('/^```(?:json)?\s*|\s*```$/m', '', trim($text)) ?? $text);
        $decoded = json_decode($clean, true);

        if (is_array($decoded)) {
            return $decoded;
        }

        if (preg_match('/\{[\s\S]*\}/', $clean, $matches) === 1) {
            $decoded = json_decode($matches[0], true);

            if (is_array($decoded)) {
                return $decoded;
            }
        }

        return null;
    }
}
