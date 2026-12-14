<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;
use SimpleSoftwareIO\QrCode\Facades\QrCode;

class SettingsController extends Controller
{
    public function edit(Request $request): View
    {
        return view('dashboard.settings', [
            'profile' => $request->user()->profile()->firstOrFail(),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $profile = $request->user()->profile()->firstOrFail();

        $data = $request->validate([
            'shop_name' => ['required', 'string', 'max:100'],
            'category' => ['required', 'in:'.implode(',', array_keys(config('umkm.categories')))],
            'description' => ['nullable', 'string', 'max:600'],
            'address' => ['nullable', 'string', 'max:200'],
            'wa_number' => ['required', 'string', 'max:20'],
            'open_hours' => ['nullable', 'string', 'max:100'],
            'maps_embed_url' => ['nullable', 'url', 'max:500'],
            'external_order_url' => ['nullable', 'url', 'max:255'],
            'lat' => ['nullable', 'numeric', 'between:-90,90'],
            'lng' => ['nullable', 'numeric', 'between:-180,180'],
            'theme_preset' => ['required', 'in:'.implode(',', array_keys(config('umkm.themes')))],
            'accent_color' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
        ], [], [
            'shop_name' => 'nama usaha',
            'wa_number' => 'nomor WhatsApp',
            'theme_preset' => 'tema etalase',
            'accent_color' => 'warna aksen',
            'maps_embed_url' => 'tautan peta',
            'external_order_url' => 'tautan pemesanan',
        ]);

        $digits = preg_replace('/\D+/', '', $data['wa_number']) ?? '';
        if (strlen($digits) < 9 || strlen($digits) > 15) {
            return back()
                ->withInput()
                ->withErrors(['wa_number' => 'Nomor WhatsApp belum valid. Contoh: 081234567890.']);
        }

        $profile->update($data);

        return back()->with('status', 'Pengaturan toko sudah disimpan.');
    }

    public function qrCard(Request $request): View
    {
        $profile = $request->user()->profile()->firstOrFail();
        $url = route('storefront', $profile);

        return view('dashboard.qr-card', [
            'profile' => $profile,
            'url' => $url,
            'qrSvg' => QrCode::format('svg')
                ->size(360)
                ->margin(1)
                ->errorCorrection('M')
                ->color(24, 24, 27)
                ->backgroundColor(255, 255, 255)
                ->generate($url),
        ]);
    }
}
