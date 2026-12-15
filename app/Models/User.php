<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

#[Fillable(['name', 'email', 'password', 'role', 'umkm_id', 'avatar_path'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'role' => 'umkm',
    ];

    public function profile(): HasOne
    {
        return $this->hasOne(UmkmProfile::class);
    }

    public function kasirShop(): BelongsTo
    {
        return $this->belongsTo(UmkmProfile::class, 'umkm_id');
    }

    public function favorites(): BelongsToMany
    {
        return $this->belongsToMany(UmkmProfile::class, 'favorites', 'user_id', 'umkm_id')->withTimestamps();
    }

    public function isDeveloper(): bool
    {
        return $this->role === 'developer';
    }

    public function isKasir(): bool
    {
        return $this->role === 'kasir';
    }

    public function operatedProfile(): ?UmkmProfile
    {
        if ($this->role === 'umkm') {
            return $this->profile;
        }

        if ($this->role === 'kasir') {
            return $this->kasirShop;
        }

        return null;
    }

    public function avatarUrl(): ?string
    {
        return media_url($this->avatar_path);
    }

    public function hasRole(string $role): bool
    {
        return $this->role === $role;
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }
}
