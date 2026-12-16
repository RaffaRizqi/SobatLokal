<?php

namespace App\Http\Controllers;

use App\Models\Sale;
use App\Models\UmkmProfile;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use SimpleSoftwareIO\QrCode\Facades\QrCode;

class SettingsController extends Controller
{
    public function edit(Request $request): Response
    {
        $profile = $request->user()->profile()->firstOrFail();

        $kasirStats = Sale::query()
            ->where('umkm_id', $profile->id)
            ->whereNotNull('cashier_id')
            ->selectRaw('cashier_id, COUNT(*) as sales_count, COALESCE(SUM(total), 0) as sales_sum_total, MAX(sold_at) as last_sale_at')
            ->groupBy('cashier_id')
            ->get()
            ->keyBy('cashier_id');

        $kasirAccounts = $profile->cashiers()
            ->select('id', 'name', 'email', 'created_at')
            ->latest()
            ->get()
            ->map(function ($kasir) use ($kasirStats) {
                $stat = $kasirStats->get($kasir->id);
                $lastSaleAt = $stat && $stat->last_sale_at
                    ? Carbon::parse($stat->last_sale_at)
                    : null;

                return [
                    'id' => $kasir->id,
                    'name' => $kasir->name,
                    'email' => $kasir->email,
                    'created_at' => $kasir->created_at?->toIso8601String(),
                    'sales_count' => (int) ($stat->sales_count ?? 0),
                    'sales_sum_total' => (int) ($stat->sales_sum_total ?? 0),
                    'last_sale_at' => $lastSaleAt?->toIso8601String(),
                    'last_sale_label' => $lastSaleAt?->locale('id')->translatedFormat('d M Y · H:i'),
                ];
            })
            ->values();

        return Inertia::render('Dashboard/Settings', [
            'profile' => [
                'id' => $profile->id,
                'slug' => $profile->slug,
                'shop_name' => $profile->shop_name,
                'category' => $profile->category,
                'description' => $profile->description,
                'address' => $profile->address,
                'street_address' => $profile->street_address,
                'district' => $profile->district,
                'city' => $profile->city,
                'province' => $profile->province,
                'wa_number' => $profile->wa_number,
                'open_hours' => $profile->open_hours,
                'maps_embed_url' => $profile->maps_embed_url,
                'external_order_url' => $profile->external_order_url,
                'lat' => $profile->lat,
                'lng' => $profile->lng,
                'theme_preset' => $profile->theme_preset,
                'accent_color' => $profile->accent_color,
                'layout_config' => $profile->resolvedLayoutConfig(),
                'is_open' => (bool) $profile->is_open,
                'storefront_url' => storefront_url($profile),
                'logo_url' => $profile->logoUrl(),
                'cover_url' => $profile->coverUrl(),
                'qris_url' => $profile->qrisUrl(),
                'shop_initials' => $profile->initials(),
            ],
            'categories' => config('umkm.categories'),
            'themes' => config('umkm.themes'),
            'accents' => config('umkm.accents'),
            'kasirAccounts' => $kasirAccounts,
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $profile = $request->user()->profile()->firstOrFail();

        $data = $request->validate([
            'shop_name' => ['required', 'string', 'max:100'],
            'category' => ['required', 'in:'.implode(',', array_keys(config('umkm.categories')))],
            'description' => ['nullable', 'string', 'max:600'],
            'address' => ['nullable', 'string', 'max:255'],
            'street_address' => ['nullable', 'string', 'max:200'],
            'district' => ['nullable', 'string', 'max:80'],
            'city' => ['nullable', 'string', 'max:80'],
            'province' => ['nullable', 'string', 'max:80'],
            'wa_number' => ['required', 'string', 'max:20'],
            'open_hours' => ['nullable', 'string', 'max:100'],
            'maps_embed_url' => [
                'nullable',
                'url',
                'max:500',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if (! is_string($value) || $value === '') {
                        return;
                    }

                    $parts = parse_url($value);
                    if (! is_array($parts)) {
                        $fail('Tautan peta harus berupa URL embed Google Maps yang valid (misalnya https://www.google.com/maps/embed?...).');

                        return;
                    }

                    if (isset($parts['user']) || isset($parts['pass']) || isset($parts['port'])) {
                        $fail('Tautan peta tidak boleh menyertakan kredensial atau port khusus.');

                        return;
                    }

                    $scheme = strtolower((string) ($parts['scheme'] ?? ''));
                    $host = strtolower((string) ($parts['host'] ?? ''));
                    $path = (string) ($parts['path'] ?? '');
                    $query = (string) ($parts['query'] ?? '');

                    if ($scheme !== 'https') {
                        $fail('Tautan peta harus menggunakan HTTPS dari Google Maps.');

                        return;
                    }

                    if (
                        preg_match('#(?:^|/)\.\.(?:/|$)#', $path)
                        || preg_match('#(?:^|/)\.\.(?:/|$)#', rawurldecode($path))
                        || str_contains($path, '\\')
                    ) {
                        $fail('Tautan peta harus berupa URL embed Google Maps yang valid.');

                        return;
                    }

                    parse_str($query, $queryParams);
                    $isGoogleMapsHost = (bool) preg_match('/^(?:www\.|maps\.)?google\.(?:com|co\.id)$/', $host);
                    $isEmbedEndpoint = $path === '/maps/embed' || str_starts_with($path, '/maps/embed/');
                    $isOutputEmbed = $path === '/maps' && (($queryParams['output'] ?? null) === 'embed');

                    if (! $isGoogleMapsHost || (! $isEmbedEndpoint && ! $isOutputEmbed)) {
                        $fail('Tautan peta harus berupa URL embed Google Maps yang valid (misalnya https://www.google.com/maps/embed?...).');
                    }
                },
            ],
            'external_order_url' => ['nullable', 'url', 'max:255'],
            'lat' => ['nullable', 'numeric', 'between:-90,90'],
            'lng' => ['nullable', 'numeric', 'between:-180,180'],
            'theme_preset' => ['required', 'in:'.implode(',', array_keys(config('umkm.themes')))],
            'accent_color' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'layout_config' => ['nullable', 'array'],
            'layout_config.hero_layout' => ['nullable', 'in:'.implode(',', UmkmProfile::HERO_LAYOUTS)],
            'layout_config.catalog_layout' => ['nullable', 'in:'.implode(',', UmkmProfile::CATALOG_LAYOUTS)],
            'layout_config.section_order' => ['nullable', 'array', 'size:'.count(UmkmProfile::SECTION_KEYS)],
            'layout_config.section_order.*' => ['required', 'string', 'distinct', 'in:'.implode(',', UmkmProfile::SECTION_KEYS)],
            'layout_config.hidden_sections' => ['nullable', 'array'],
            'layout_config.hidden_sections.*' => ['required', 'string', 'distinct', 'in:'.implode(',', UmkmProfile::SECTION_KEYS)],
            'layout_config.tagline' => ['nullable', 'string', 'max:120'],
            'layout_config.cta_label' => ['nullable', 'string', 'max:40'],
            'logo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'cover' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'qris_image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'remove_logo' => ['nullable', 'boolean'],
            'remove_cover' => ['nullable', 'boolean'],
            'remove_qris' => ['nullable', 'boolean'],
        ], [], [
            'shop_name' => 'nama usaha',
            'street_address' => 'alamat jalan',
            'district' => 'kecamatan',
            'city' => 'kota/kabupaten',
            'province' => 'provinsi',
            'wa_number' => 'nomor WhatsApp',
            'theme_preset' => 'tema etalase',
            'accent_color' => 'warna aksen',
            'layout_config.hero_layout' => 'tata letak hero',
            'layout_config.catalog_layout' => 'tata letak katalog',
            'layout_config.section_order' => 'urutan bagian',
            'layout_config.hidden_sections' => 'bagian tersembunyi',
            'layout_config.tagline' => 'tagline toko',
            'layout_config.cta_label' => 'label tombol utama',
            'maps_embed_url' => 'tautan peta',
            'external_order_url' => 'tautan pemesanan',
        ]);

        $digits = preg_replace('/\D+/', '', $data['wa_number']) ?? '';        if (strlen($digits) < 9 || strlen($digits) > 15) {
            return back()
                ->withInput()
                ->withErrors(['wa_number' => 'Nomor WhatsApp belum valid. Contoh: 081234567890.']);
        }

        foreach (['address', 'street_address', 'district'] as $field) {
            if (array_key_exists($field, $data)) {
                $data[$field] = $this->normalizeWhitespace($data[$field]);
            }
        }

        foreach (['city', 'province'] as $field) {
            if (array_key_exists($field, $data)) {
                $data[$field] = $this->normalizeRegionName($data[$field]);
            }
        }

        if (array_key_exists('address', $data) && $data['address'] === null) {
            $composedParts = array_values(array_filter([
                $data['street_address'] ?? null,
                $data['district'] ?? null,
                $data['city'] ?? null,
            ]));

            if ($composedParts === [] && ! empty($data['province'])) {
                $composedParts = [$data['province']];
            }

            if ($composedParts !== []) {
                $composed = implode(', ', $composedParts);
                if (mb_strlen($composed, 'UTF-8') > 255) {
                    $composed = $this->normalizeWhitespace(rtrim(mb_substr($composed, 0, 255, 'UTF-8'), ' ,'));
                }

                $data['address'] = $composed;
            } else {
                $data['address'] = null;
            }
        }

        if ($request->has('layout_config')) {
            $data['layout_config'] = UmkmProfile::normalizeLayoutConfig(
                is_array($data['layout_config'] ?? null) ? $data['layout_config'] : []
            );
        } else {
            unset($data['layout_config']);
        }

        foreach ([
            'logo' => ['logo_path', 'remove_logo'],
            'cover' => ['cover_path', 'remove_cover'],
            'qris_image' => ['qris_image_path', 'remove_qris'],
        ] as $fileKey => [$column, $removeKey]) {
            $upload = $request->file($fileKey);
            $shouldRemove = $request->boolean($removeKey);

            if ($upload) {
                if ($profile->{$column}) {
                    Storage::disk('public')->delete($profile->{$column});
                }

                $data[$column] = $upload->store('shops/'.$profile->id, 'public');
            } elseif ($shouldRemove && $profile->{$column}) {
                Storage::disk('public')->delete($profile->{$column});
                $data[$column] = null;
            }

            unset($data[$fileKey], $data[$removeKey]);
        }

        $profile->update($data);

        return back()->with('status', 'Pengaturan toko sudah disimpan.');
    }

    private function normalizeWhitespace(?string $value): ?string
    {
        $trimmed = preg_replace('/^[\s\p{Z}]+|[\s\p{Z}]+$/u', '', (string) $value) ?? '';
        $clean = preg_replace('/[\s\p{Z}]+/u', ' ', $trimmed) ?? '';

        return $clean !== '' ? $clean : null;
    }

    private function normalizeRegionName(?string $value): ?string
    {
        $clean = $this->normalizeWhitespace($value);
        if ($clean === null) {
            return null;
        }

        $titled = Str::title(mb_strtolower($clean, 'UTF-8'));

        return preg_replace_callback(
            '/(?<!\p{L})(d\.?i\.?y\.?|d\.?i\.?|dki|diy|ntb|ntt|nad)(?!\p{L})/iu',
            fn (array $matches) => mb_strtoupper($matches[1], 'UTF-8'),
            $titled
        ) ?? $titled;
    }

    public function qrCard(Request $request): Response
    {
        $profile = $request->user()->profile()->firstOrFail();
        $url = storefront_url($profile);

        return Inertia::render('Dashboard/QrCard', [
            'profile' => [
                'id' => $profile->id,
                'slug' => $profile->slug,
                'shop_name' => $profile->shop_name,
                'category' => $profile->category,
                'category_label' => config('umkm.categories')[$profile->category]['label'] ?? ucfirst($profile->category),
                'open_hours' => $profile->open_hours,
                'address' => $profile->address,
                'is_open' => (bool) $profile->is_open,
            ],
            'url' => $url,
            'qrSvg' => (string) QrCode::format('svg')
                ->size(360)
                ->margin(1)
                ->errorCorrection('M')
                ->color(24, 24, 27)
                ->backgroundColor(255, 255, 255)
                ->generate($url),
        ]);
    }
}
