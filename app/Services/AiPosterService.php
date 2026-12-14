<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class AiPosterService
{
    private ?string $key;

    private string $textModel;

    private string $imageModel;

    public function __construct()
    {
        $this->key = config('services.gemini.key');
        $this->textModel = config('services.gemini.text_model', 'gemini-2.5-flash');
        $this->imageModel = config('services.gemini.image_model', 'gemini-2.5-flash-image');
    }

    public function isConfigured(): bool
    {
        return filled($this->key);
    }

    /**
     * Buat visual dasar poster lewat AI. Mengembalikan path storage, atau null
     * bila AI tidak aktif / gagal (front-end akan memakai gambar referensi).
     */
    public function generateBasePoster(string $referencePath, string $productPath, array $data): ?string
    {
        $extension = strtolower(pathinfo($referencePath, PATHINFO_EXTENSION));

        if (! $this->isConfigured() || ! in_array($extension, ['jpg', 'jpeg', 'png', 'webp'], true)) {
            return null;
        }

        $reference = $this->inlineImage($referencePath);
        $product = $this->inlineImage($productPath);

        if (! $reference || ! $product) {
            return null;
        }

        $prompt = <<<PROMPT
        Kamu adalah desainer grafis profesional khusus promosi UMKM Indonesia.
        Buat satu visual poster promosi berdasarkan dua gambar masukan:
        1. Gambar referensi: gunakan palet warna, suasana pencahayaan, dan gaya komposisi dari gambar ini.
        2. Gambar produk: jadikan produk pada gambar ini fokus utama tanpa mengubah bentuk aslinya.

        Nama usaha: {$data['shop_name']}
        Nama produk: {$data['product_name']}
        Harga / promo: {$data['price_text']}
        Catatan tambahan: {$data['notes']}

        Aturan ketat:
        - Tampilan bersih, menggugah, siap diposting di WhatsApp/Instagram.
        - Sisakan ruang kosong yang kontras di bagian bawah untuk teks judul dan harga.
        - Jangan menambahkan teks, watermark, atau elemen yang menutupi produk.
        PROMPT;

        $response = $this->callGemini($this->imageModel, [
            ['text' => $prompt],
            ['inline_data' => $reference],
            ['inline_data' => $product],
        ], ['responseModalities' => ['TEXT', 'IMAGE']]);

        if (! $response) {
            return null;
        }

        foreach (data_get($response, 'candidates.0.content.parts', []) as $part) {
            $binary = data_get($part, 'inlineData.data') ?? data_get($part, 'inline_data.data');

            if ($binary) {
                $path = 'posters/base/'.Str::slug($data['shop_name']).'-'.time().'.png';
                Storage::disk('public')->put($path, base64_decode($binary));

                return $path;
            }
        }

        return null;
    }

    /**
     * Tiga opsi caption. Selalu mengembalikan array valid, dengan fallback
     * lokal bila API belum diatur sehingga demo tetap berjalan.
     *
     * @return array{whatsapp: string, instagram: string, tiktok: string, source: string}
     */
    public function generateCaptions(array $data): array
    {
        $fallback = $this->fallbackCaptions($data);

        if (! $this->isConfigured()) {
            return [...$fallback, 'source' => 'template'];
        }

        $prompt = <<<PROMPT
        Buatkan 3 pilihan caption promosi bahasa Indonesia yang natural (tidak kaku seperti robot) untuk UMKM berikut:
        - Nama Usaha: {$data['shop_name']}
        - Produk/Promo: {$data['product_name']} — {$data['price_text']}
        - Lokasi: {$data['address']}
        - Catatan Tambahan: {$data['notes']}

        Kembalikan HANYA JSON valid tanpa teks tambahan:
        {"whatsapp": "...", "instagram": "...", "tiktok": "..."}
        WhatsApp: santai, ramah, singkat, ada ajakan memesan.
        Instagram: rapi, 2–3 poin keunggulan singkat, 5 hashtag lokal relevan.
        TikTok: sangat singkat, punchy, 3 hashtag.
        Jangan memakai emoji berlebihan dan jangan mengarang klaim yang tidak ada di data.
        PROMPT;

        $response = $this->callGemini($this->textModel, [['text' => $prompt]], [
            'responseMimeType' => 'application/json',
        ]);

        $text = data_get($response, 'candidates.0.content.parts.0.text');
        $parsed = $this->parseJson($text);

        if (! $parsed || blank($parsed['whatsapp'] ?? null)) {
            return [...$fallback, 'source' => 'template'];
        }

        return [
            'whatsapp' => trim((string) $parsed['whatsapp']),
            'instagram' => trim((string) ($parsed['instagram'] ?? $fallback['instagram'])),
            'tiktok' => trim((string) ($parsed['tiktok'] ?? $fallback['tiktok'])),
            'source' => 'ai',
        ];
    }

    /**
     * @return array{whatsapp: string, instagram: string, tiktok: string}
     */
    public function fallbackCaptions(array $data): array
    {
        $shop = $data['shop_name'];
        $product = $data['product_name'];
        $price = $data['price_text'] ?: 'harga ramah kantong';
        $notes = $data['notes'] ?: 'Dibuat fresh setiap hari, langsung dari dapur kami.';
        $area = area_name($data['address'] ?? '');
        $tags = $this->hashtags($data['category'] ?? 'kuliner', $area);

        return [
            'whatsapp' => "Halo warga {$area}, {$shop} lagi buka!\n\n{$product} — {$price}. {$notes}\n\nMau pesan? Langsung chat nomor ini ya. Bisa diambil di tempat atau diantar sekitar.",
            'instagram' => "{$product} dari {$shop} sudah siap lagi.\n\n• {$price}\n• Dibuat sendiri, bukan produksi pabrik\n• {$notes}\n\nPesan lewat WhatsApp atau mampir langsung ke {$area}.\n\n".implode(' ', $tags),
            'tiktok' => "{$product} {$price}, bikin nagih. {$shop} — {$area}. ".implode(' ', array_slice($tags, 0, 3)),
        ];
    }

    private function inlineImage(string $path): ?array
    {
        $absolute = Storage::disk('public')->exists($path)
            ? Storage::disk('public')->path($path)
            : public_path($path);

        if (! is_file($absolute)) {
            return null;
        }

        $mime = mime_content_type($absolute) ?: 'image/jpeg';

        return [
            'mime_type' => $mime,
            'data' => base64_encode(file_get_contents($absolute)),
        ];
    }

    private function callGemini(string $model, array $parts, array $generationConfig = []): ?array
    {
        try {
            $response = Http::timeout(90)
                ->acceptJson()
                ->post(
                    "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key={$this->key}",
                    [
                        'contents' => [['parts' => $parts]],
                        'generationConfig' => (object) $generationConfig,
                    ],
                );

            if (! $response->successful()) {
                Log::warning('Gemini request gagal', ['status' => $response->status()]);

                return null;
            }

            return $response->json();
        } catch (\Throwable $e) {
            Log::warning('Gemini request error: '.$e->getMessage());

            return null;
        }
    }

    private function parseJson(?string $text): ?array
    {
        if (! $text) {
            return null;
        }

        $clean = trim(preg_replace('/^```(?:json)?|```$/m', '', $text) ?? $text);
        $decoded = json_decode($clean, true);

        return is_array($decoded) ? $decoded : null;
    }

    /**
     * @return array<int, string>
     */
    private function hashtags(string $category, string $area): array
    {
        $areaTag = '#'.Str::studly($area);
        $base = match ($category) {
            'fesyen' => ['#FesyenLokal', '#BatikIndonesia', '#OOTD'],
            'jasa' => ['#JasaLokal', '#UsahaLokal', '#SolusiSekitar'],
            'kerajinan' => ['#KerajinanTangan', '#HandmadeIndonesia', '#KaryaLokal'],
            default => ['#KulinerLokal', '#MakananEnak', '#WarungLokal'],
        };

        return array_values(array_unique([...$base, $areaTag, '#UMKMIndonesia']));
    }
}
