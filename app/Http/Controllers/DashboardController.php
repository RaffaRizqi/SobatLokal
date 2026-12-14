<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;

class DashboardController extends Controller
{
    public function index(Request $request): View
    {
        $profile = $request->user()->profile()->firstOrFail();
        $profile->load(['products', 'posters']);

        $reviews = $profile->reviews()->latest()->take(4)->get();
        $average = $profile->reviews()->avg('rating');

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

        return view('dashboard.index', [
            'profile' => $profile,
            'reviews' => $reviews,
            'average' => $average,
            'steps' => $steps,
            'doneSteps' => collect($steps)->where('done', true)->count(),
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
