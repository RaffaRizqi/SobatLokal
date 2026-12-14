<?php

namespace App\Http\Controllers;

use App\Models\UmkmProfile;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;

class StorefrontController extends Controller
{
    public function show(UmkmProfile $umkm): View
    {
        $umkm->increment('views_count');

        $umkm->load([
            'products' => fn ($query) => $query->orderByDesc('is_promo')->orderBy('id'),
            'posters' => fn ($query) => $query->where('is_published', true)->latest(),
            'reviews' => fn ($query) => $query->latest(),
        ]);

        $umkm->loadAvg('reviews', 'rating')->loadCount('reviews');

        $theme = in_array($umkm->theme_preset, array_keys(config('umkm.themes')), true)
            ? $umkm->theme_preset
            : 'minimalis';

        return view('storefront.themes.'.$theme, [
            'umkm' => $umkm,
            'theme' => $theme,
        ]);
    }

    public function track(Request $request, UmkmProfile $umkm, string $type): JsonResponse
    {
        if (! in_array($type, ['wa', 'maps'], true)) {
            abort(404);
        }

        $umkm->increment($type === 'wa' ? 'wa_clicks' : 'maps_clicks');

        return response()->json(['ok' => true]);
    }
}
