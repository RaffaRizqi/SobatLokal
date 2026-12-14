<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'user_id', 'slug', 'shop_name', 'category', 'description', 'address',
    'lat', 'lng', 'maps_embed_url', 'wa_number', 'external_order_url',
    'open_hours', 'is_open', 'theme_preset', 'accent_color',
])]
class UmkmProfile extends Model
{
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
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

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_open' => 'boolean',
            'lat' => 'float',
            'lng' => 'float',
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
            $message .= 'produk yang ada di etalase. ';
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

        return 'https://maps.google.com/maps?q='.rawurlencode(($this->address ?? '').' Bandung').'&z=15&output=embed';
    }

    public function averageRating(): ?float
    {
        $avg = $this->reviews_avg_rating ?? $this->reviews()->avg('rating');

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
        return $this->products->first()?->image_url;
    }

    public function isNew(): bool
    {
        return $this->created_at?->gt(now()->subDays(30)) ?? false;
    }
}
