<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'order_code',
    'umkm_id',
    'user_id',
    'customer_name',
    'customer_phone',
    'delivery_type',
    'delivery_address',
    'delivery_lat',
    'delivery_lng',
    'notes',
    'subtotal',
    'delivery_fee',
    'total',
    'status',
])]
class Order extends Model
{
    public const STATUSES = ['baru', 'diproses', 'siap', 'selesai', 'dibatalkan'];

    public const DELIVERY_TYPES = ['takeaway', 'ojol'];

    public const OJOL_FLAT_FEE = 10000;

    public function umkm(): BelongsTo
    {
        return $this->belongsTo(UmkmProfile::class, 'umkm_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'delivery_lat' => 'float',
            'delivery_lng' => 'float',
            'subtotal' => 'integer',
            'delivery_fee' => 'integer',
            'total' => 'integer',
        ];
    }
}
