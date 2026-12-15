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
