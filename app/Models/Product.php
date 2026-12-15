<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'umkm_id', 'name', 'price', 'discount_price', 'description', 'image_path', 'is_promo',
    'stock', 'sku', 'unit',
])]
class Product extends Model
{
    public function umkm(): BelongsTo
    {
        return $this->belongsTo(UmkmProfile::class, 'umkm_id');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_promo' => 'boolean',
            'price' => 'integer',
            'discount_price' => 'integer',
            'stock' => 'integer',
        ];
    }

    public function getImageUrlAttribute(): ?string
    {
        return media_url($this->image_path);
    }

    public function getFinalPriceAttribute(): int
    {
        return (int) ($this->is_promo && $this->discount_price ? $this->discount_price : $this->price);
    }

    public function waLink(): ?string
    {
        return $this->umkm?->waLink($this->name, $this->final_price);
    }
}
