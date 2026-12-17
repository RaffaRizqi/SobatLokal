<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'user_id', 'slug', 'shop_name', 'category', 'description', 'address',
    'street_address', 'district', 'city', 'province',
    'lat', 'lng', 'maps_embed_url', 'wa_number', 'external_order_url',
    'open_hours', 'is_open', 'theme_preset', 'accent_color', 'layout_config',
    'logo_path', 'cover_path', 'qris_image_path',
])]
class UmkmProfile extends Model
{
    public const HERO_LAYOUTS = ['split', 'centered', 'banner'];

    public const CATALOG_LAYOUTS = ['grid', 'list'];

    public const SECTION_KEYS = ['katalog', 'poster', 'ulasan', 'lokasi'];
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function favoritedBy(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'favorites', 'umkm_id', 'user_id')->withTimestamps();
    }

    public function products(): HasMany
    {
        return $this->hasMany(Product::class, 'umkm_id');
    }

    public function posters(): HasMany
    {
        return $this->hasMany(PosterBlog::class, 'umkm_id');
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class, 'umkm_id');
    }

    public function sales(): HasMany
    {
        return $this->hasMany(Sale::class, 'umkm_id');
    }

    public function cashiers(): HasMany
    {
        return $this->hasMany(User::class, 'umkm_id');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_open' => 'boolean',
            'lat' => 'float',
            'lng' => 'float',
            'layout_config' => 'array',
        ];
    }

    /**
     * Kembalikan konfigurasi layout etalase yang sudah dinormalisasi dengan nilai bawaan.
     *
     * @return array{
     *   hero_layout: string,
     *   catalog_layout: string,
     *   section_order: array<int, string>,
     *   hidden_sections: array<int, string>,
     *   tagline: ?string,
     *   cta_label: ?string
     * }
     */
    public function resolvedLayoutConfig(): array
    {
        return self::normalizeLayoutConfig(is_array($this->layout_config) ? $this->layout_config : []);
    }

    /**
     * Normalisasi konfigurasi layout etalase agar selalu valid dan lengkap.
     *
     * @param  array<string, mixed>  $config
     * @return array{
     *   hero_layout: string,
     *   catalog_layout: string,
     *   section_order: array<int, string>,
     *   hidden_sections: array<int, string>,
     *   tagline: ?string,
     *   cta_label: ?string
     * }
     */
    public static function normalizeLayoutConfig(array $config): array
    {
        $heroLayout = in_array($config['hero_layout'] ?? null, self::HERO_LAYOUTS, true)
            ? $config['hero_layout']
            : 'split';

        $catalogLayout = in_array($config['catalog_layout'] ?? null, self::CATALOG_LAYOUTS, true)
            ? $config['catalog_layout']
            : 'grid';

        $rawOrder = is_array($config['section_order'] ?? null) ? $config['section_order'] : [];
        $sectionOrder = [];
        foreach ($rawOrder as $key) {
            if (is_string($key) && in_array($key, self::SECTION_KEYS, true) && ! in_array($key, $sectionOrder, true)) {
                $sectionOrder[] = $key;
            }
        }
        foreach (self::SECTION_KEYS as $defaultKey) {
            if (! in_array($defaultKey, $sectionOrder, true)) {
                $sectionOrder[] = $defaultKey;
            }
        }

        $rawHidden = is_array($config['hidden_sections'] ?? null) ? $config['hidden_sections'] : [];
        $hiddenSections = [];
        foreach ($rawHidden as $key) {
            if (is_string($key) && in_array($key, self::SECTION_KEYS, true) && ! in_array($key, $hiddenSections, true)) {
                $hiddenSections[] = $key;
            }
        }

        $tagline = is_string($config['tagline'] ?? null) ? trim($config['tagline']) : '';
        $ctaLabel = is_string($config['cta_label'] ?? null) ? trim($config['cta_label']) : '';

        return [
            'hero_layout' => $heroLayout,
            'catalog_layout' => $catalogLayout,
            'section_order' => $sectionOrder,
            'hidden_sections' => $hiddenSections,
            'tagline' => $tagline !== '' ? mb_substr($tagline, 0, 120, 'UTF-8') : null,
            'cta_label' => $ctaLabel !== '' ? mb_substr($ctaLabel, 0, 40, 'UTF-8') : null,
        ];
    }

    /**
     * Ubah nomor WA lokal (08xx) menjadi format internasional 62xx.
     */
    public function cleanWaNumber(): string
    {
        $number = preg_replace('/\D+/', '', $this->wa_number) ?? '';
        $number = ltrim($number, '0');

        if (str_starts_with($number, '62')) {
            return $number;
        }

        return '62'.$number;
    }

    /**
     * Tautan pesan WhatsApp otomatis sesuai algoritma BuildOrderLink.
     */
    public function waLink(?string $productName = null, ?int $price = null): string
    {
        $message = 'Halo '.$this->shop_name.', saya mau pesan ';

        if ($productName) {
            $message .= $productName;
            if ($price) {
                $message .= ' (Rp'.number_format($price, 0, ',', '.').')';
            }
        } else {
            $message .= 'produk yang ada di etalase';
        }

        $message .= '. Terima kasih!';

        return 'https://wa.me/'.$this->cleanWaNumber().'?text='.rawurlencode($message);
    }

    public function orderUrl(?Product $product = null): string
    {
        if ($product && $product->waLink()) {
            return $product->waLink();
        }

        return $this->external_order_url ?: $this->waLink();
    }

    public function mapsRouteUrl(): string
    {
        if ($this->lat && $this->lng) {
            return 'https://www.google.com/maps/dir/?api=1&destination='.$this->lat.','.$this->lng;
        }

        return 'https://www.google.com/maps/search/?api=1&query='.rawurlencode($this->shop_name.' '.$this->address);
    }

    public function mapsEmbedSrc(): string
    {
        if ($this->maps_embed_url) {
            return $this->maps_embed_url;
        }

        if ($this->lat && $this->lng) {
            return 'https://maps.google.com/maps?q='.$this->lat.','.$this->lng.'&z=16&output=embed';
        }

        return 'https://maps.google.com/maps?q='.rawurlencode($this->address ?: 'Indonesia').'&z=15&output=embed';
    }

    public function averageRating(): ?float
    {
        $avg = array_key_exists('reviews_avg_rating', $this->attributes)
            ? $this->attributes['reviews_avg_rating']
            : $this->reviews()->avg('rating');

        return $avg ? round((float) $avg, 1) : null;
    }

    public function hasActivePromo(): bool
    {
        return $this->products->contains(fn (Product $product) => $product->is_promo && $product->discount_price);
    }

    public function promoProduct(): ?Product
    {
        return $this->products->first(fn (Product $product) => $product->is_promo && $product->discount_price);
    }

    public function coverImage(): ?string
    {
        return media_url($this->cover_path) ?? $this->products->first()?->image_url;
    }

    public function coverUrl(): ?string
    {
        return media_url($this->cover_path);
    }

    public function logoUrl(): ?string
    {
        return media_url($this->logo_path);
    }

    public function qrisUrl(): ?string
    {
        return media_url($this->qris_image_path);
    }

    public function initials(): string
    {
        $words = preg_split('/\s+/', trim((string) $this->shop_name)) ?: [];
        $letters = '';

        foreach (array_slice($words, 0, 2) as $word) {
            $letters .= mb_strtoupper(mb_substr($word, 0, 1));
        }

        return $letters !== '' ? $letters : 'SL';
    }

    public function isNew(): bool
    {
        return $this->created_at?->gt(now()->subDays(30)) ?? false;
    }
}
