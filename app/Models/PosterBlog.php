<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'umkm_id', 'title', 'caption', 'auto_captions_json', 'poster_image_path', 'is_published',
])]
class PosterBlog extends Model
{
    protected $table = 'posters_blog';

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
            'auto_captions_json' => 'array',
            'is_published' => 'boolean',
        ];
    }

    public function getImageUrlAttribute(): ?string
    {
        return media_url($this->poster_image_path);
    }
}
