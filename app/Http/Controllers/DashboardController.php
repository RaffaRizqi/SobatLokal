<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $profile = $request->user()->profile()->firstOrFail();
        $profile->load(['products', 'posters']);

        $reviews = $profile->reviews()->latest()->take(4)->get();
        $reviewsCount = $profile->reviews()->count();
        $average = $profile->reviews()->avg('rating');

        $todaySales = $profile->sales()
            ->whereBetween('sold_at', [now()->startOfDay(), now()->endOfDay()]);

        $todayRevenue = (int) (clone $todaySales)->sum('total');
        $todayTransactions = (clone $todaySales)->count();

        $steps = [
            [
                'label' => 'Lengkapi profil, jam buka, dan titik peta',
                'hint' => 'Pembeli perlu tahu lokasi dan kapan kamu buka.',
                'done' => filled($profile->address) && filled($profile->wa_number) && $profile->lat,
                'url' => route('settings.edit'),
                'action' => 'Lengkapi profil',
            ],
            [
                'label' => 'Tambah produk pertama',
                'hint' => 'Mulai dari satu produk andalan, foto dari HP juga cukup.',
                'done' => $profile->products->isNotEmpty(),
                'url' => route('products.index'),
                'action' => 'Tambah produk',
            ],
            [
                'label' => 'Buat satu poster promosi',
                'hint' => 'Hasil poster bisa langsung dipasang di etalase.',
                'done' => $profile->posters->isNotEmpty(),
                'url' => route('poster.index'),
                'action' => 'Buat poster',
            ],
        ];

        return Inertia::render('Dashboard/Index', [
            'profile' => [
                'id' => $profile->id,
                'slug' => $profile->slug,
                'shop_name' => $profile->shop_name,
                'is_open' => (bool) $profile->is_open,
                'views_count' => (int) $profile->views_count,
                'wa_clicks' => (int) $profile->wa_clicks,
                'maps_clicks' => (int) $profile->maps_clicks,
                'theme_preset' => $profile->theme_preset,
                'logo_url' => $profile->logoUrl(),
            ],
            'reviews' => $reviews->map(fn ($review) => [
                'id' => $review->id,
                'reviewer_name' => $review->reviewer_name,
                'rating' => (int) $review->rating,
                'comment' => $review->comment,
                'seller_reply' => $review->seller_reply,
                'created_at_label' => $review->created_at?->translatedFormat('j M Y'),
            ])->values(),
            'reviewsCount' => $reviewsCount,
            'average' => $average !== null ? (float) $average : null,
            'steps' => $steps,
            'doneSteps' => collect($steps)->where('done', true)->count(),
            'themes' => config('umkm.themes'),
            'todayRevenue' => $todayRevenue,
            'todayTransactions' => $todayTransactions,
        ]);
    }

    public function toggleStatus(Request $request): RedirectResponse
    {
        $profile = $request->user()->profile()->firstOrFail();
        $profile->update(['is_open' => ! $profile->is_open]);

        return back()->with('status', $profile->is_open
            ? 'Toko kamu sekarang bertanda Sedang Buka.'
            : 'Toko kamu ditandai Tutup Sementara. Etalase tetap bisa dilihat pembeli.');
    }
}
