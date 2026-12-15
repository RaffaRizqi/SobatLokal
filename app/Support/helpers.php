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
