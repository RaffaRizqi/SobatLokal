<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Product;
use App\Models\Review;
use App\Models\UmkmProfile;
use App\Services\DiscoveryRankingService;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class PublicPagesController extends Controller
{
    public function explore(Request $request, DiscoveryRankingService $ranking): Response
    {
        $search = $this->normalizeWhitespace($this->scalarQuery($request, 'q'));
        $category = $this->scalarQuery($request, 'kategori');
        $selectedProvince = $this->normalizeRegionName($this->scalarQuery($request, 'provinsi'));
        $selectedCity = $this->normalizeRegionName($this->scalarQuery($request, 'kota'));
        $onlyPromo = $request->boolean('promo');
        $onlyOpen = $request->boolean('buka');
        $minRating = is_numeric($request->query('rating')) ? (float) $request->query('rating') : null;
        $sort = $this->scalarQuery($request, 'urut', 'relevan');
        $lat = is_numeric($request->query('lat')) ? (float) $request->query('lat') : null;
        $lng = is_numeric($request->query('lng')) ? (float) $request->query('lng') : null;

        $locationRows = UmkmProfile::query()->get(['city', 'province', 'address']);

        $provinces = $locationRows
            ->pluck('province')
            ->map(fn (?string $province) => $this->normalizeRegionName($province))
            ->filter(fn (string $province) => $province !== '')
            ->unique(fn (string $province) => mb_strtolower($province, 'UTF-8'))
            ->sort()
            ->values();

        if ($selectedProvince !== '') {
            $scopedCities = $this->collectCities(
                $locationRows->filter(
                    fn (UmkmProfile $shop) => strcasecmp($this->normalizeRegionName($shop->province), $selectedProvince) === 0
                )
            );
            $cities = $scopedCities->isNotEmpty() ? $scopedCities : $this->collectCities($locationRows);
        } else {
            $cities = $this->collectCities($locationRows);
        }

        $categories = config('umkm.categories');

        $shops = UmkmProfile::query()
            ->with(['products' => fn ($query) => $query->orderByDesc('is_promo')->orderBy('id'), 'reviews'])
            ->withAvg('reviews', 'rating')
            ->withCount('reviews')
            ->when($search !== '', function ($query) use ($search) {
                $escaped = escape_like($search);
                $query->where(function ($inner) use ($escaped) {
                    $inner->where('shop_name', 'like', "%{$escaped}%")
                        ->orWhere('address', 'like', "%{$escaped}%")
                        ->orWhere('city', 'like', "%{$escaped}%")
                        ->orWhere('province', 'like', "%{$escaped}%")
                        ->orWhere('description', 'like', "%{$escaped}%")
                        ->orWhereHas('products', fn ($product) => $product->where('name', 'like', "%{$escaped}%"));
                });
            })
            ->when(array_key_exists($category, $categories), fn ($query) => $query->where('category', $category))
            ->when($onlyPromo, fn ($query) => $query->whereHas('products', fn ($product) => $product->where('is_promo', true)->whereNotNull('discount_price')))
            ->when($onlyOpen, fn ($query) => $query->where('is_open', true))
            ->get();

        if ($selectedProvince !== '') {
            $shops = $shops->filter(
                fn (UmkmProfile $shop) => strcasecmp($this->normalizeRegionName($shop->province), $selectedProvince) === 0
            )->values();
        }

        if ($selectedCity !== '') {
            $shops = $shops->filter(function (UmkmProfile $shop) use ($selectedCity) {
                $resolvedCity = $this->resolveShopCity($shop);

                return $resolvedCity !== '' && strcasecmp($resolvedCity, $selectedCity) === 0;
            })->values();
        }

        $ranked = $ranking->rank($shops, $lat, $lng);

        if ($minRating) {
            $ranked = $ranked->filter(fn (UmkmProfile $shop) => ($shop->averageRating() ?? 0) >= $minRating)->values();
        }

        $ranked = match ($sort) {
            'rating' => $ranked->sortByDesc(fn (UmkmProfile $shop) => $shop->averageRating() ?? 0)->values(),
            'terbaru' => $ranked->sortByDesc('created_at')->values(),
            'promo' => $ranked->sortByDesc(fn (UmkmProfile $shop) => $shop->hasActivePromo() ? 1 : 0)->values(),
            'terdekat' => $ranked->sortBy(fn (UmkmProfile $shop) => $shop->distance_km ?? PHP_INT_MAX)->values(),
            default => $ranked,
        };

        return Inertia::render('Public/Explore', [
            'shops' => $ranked->map(fn (UmkmProfile $shop) => $this->serializeShop($shop, $categories))->values(),
            'categories' => $categories,
            'provinces' => $provinces->values(),
            'cities' => $cities->values(),
            'search' => $search,
            'category' => $category,
            'selectedProvince' => $selectedProvince,
            'selectedCity' => $selectedCity,
            'onlyPromo' => $onlyPromo,
            'onlyOpen' => $onlyOpen,
            'minRating' => $minRating,
            'sort' => $sort,
            'lat' => $lat,
            'lng' => $lng,
            'totalShops' => UmkmProfile::count(),
        ]);
    }

    public function promos(Request $request): Response
    {
        $categories = config('umkm.categories');
        $selectedCategory = $this->scalarQuery($request, 'kategori');
        $selectedCity = $this->normalizeRegionName($this->scalarQuery($request, 'kota'));
        $search = $this->normalizeWhitespace($this->scalarQuery($request, 'q'));

        $allCities = $this->collectCities(UmkmProfile::query()->get(['city', 'province', 'address']));

        $promos = Product::query()
            ->with(['umkm' => fn ($query) => $query->withAvg('reviews', 'rating')->withCount('reviews')])
            ->where('is_promo', true)
            ->whereNotNull('discount_price')
            ->whereHas('umkm', function ($query) use ($selectedCategory, $categories) {
                if (array_key_exists($selectedCategory, $categories)) {
                    $query->where('category', $selectedCategory);
                }
            })
            ->when($search !== '', function ($query) use ($search) {
                $escaped = escape_like($search);
                $query->where(function ($inner) use ($escaped) {
                    $inner->where('name', 'like', "%{$escaped}%")
                        ->orWhere('description', 'like', "%{$escaped}%")
                        ->orWhereHas('umkm', fn ($umkm) => $umkm->where('shop_name', 'like', "%{$escaped}%"));
                });
            })
            ->orderByDesc('updated_at')
            ->get();

        if ($selectedCity !== '') {
            $promos = $promos->filter(function (Product $product) use ($selectedCity) {
                if (! $product->umkm) {
                    return false;
                }
                $resolvedCity = $this->resolveShopCity($product->umkm);

                return $resolvedCity !== '' && strcasecmp($resolvedCity, $selectedCity) === 0;
            })->values();
        }

        $serializedPromos = $promos->map(function (Product $promo) use ($categories) {
            $umkm = $promo->umkm;
            $discount = $promo->price > 0 && $promo->discount_price
                ? (int) round((1 - $promo->discount_price / $promo->price) * 100)
                : null;

            return [
                'id' => $promo->id,
                'name' => $promo->name,
                'description' => $promo->description,
                'price' => (int) $promo->price,
                'discount_price' => (int) $promo->discount_price,
                'final_price' => (int) $promo->final_price,
                'discount' => $discount,
                'image_url' => $promo->image_url ?? ($umkm?->coverImage() ?? asset('images/seed/hero-warung.jpg')),
                'wa_link' => $promo->waLink(),
                'umkm' => $umkm ? [
                    'id' => $umkm->id,
                    'slug' => $umkm->slug,
                    'shop_name' => $umkm->shop_name,
                    'category' => $umkm->category,
                    'category_label' => $categories[$umkm->category]['label'] ?? ucfirst($umkm->category),
                    'city' => $this->resolveShopCity($umkm),
                    'area' => area_name($umkm->address) ?: 'Indonesia',
                    'is_open' => (bool) $umkm->is_open,
                    'url' => storefront_url($umkm),
                    'rating' => $umkm->averageRating(),
                ] : null,
            ];
        })->values();

        return Inertia::render('Public/Promos', [
            'promos' => $serializedPromos,
            'categories' => $categories,
            'cities' => $allCities->values(),
            'selectedCategory' => $selectedCategory,
            'selectedCity' => $selectedCity,
            'search' => $search,
        ]);
    }

    public function trackOrder(Request $request): Response
    {
        $code = strtoupper($this->normalizeWhitespace($this->scalarQuery($request, 'kode')));
        $phone = $this->normalizeWhitespace($this->scalarQuery($request, 'hp'));
        $user = $request->user();

        $order = null;
        if ($code !== '') {
            $found = Order::query()
                ->with(['umkm', 'items'])
                ->where('order_code', $code)
                ->first();

            if ($found) {
                $order = $this->serializeOrder($found, $phone, $user?->id);
            }
        }

        $recentOrders = collect();
        if ($user) {
            $recentOrders = Order::query()
                ->with(['umkm', 'items'])
                ->where('user_id', $user->id)
                ->latest()
                ->take(10)
                ->get()
                ->map(fn (Order $item) => $this->serializeOrder($item, '', $user->id))
                ->values();
        }

        return Inertia::render('Public/OrderTrack', [
            'order' => $order,
            'recentOrders' => $recentOrders,
            'searchCode' => $code,
            'searchPhone' => $phone,
            'searched' => $code !== '',
        ]);
    }

    public function about(): Response
    {
        $citiesCount = $this->collectCities(
            UmkmProfile::query()->get(['city', 'province', 'address'])
        )->count();

        return Inertia::render('Public/About', [
            'stats' => [
                'shops' => UmkmProfile::count(),
                'products' => Product::count(),
                'cities' => $citiesCount,
                'orders' => Order::count(),
                'reviews' => Review::count(),
            ],
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeOrder(Order $order, string $providedPhone, ?int $userId): array
    {
        $cleanOrderPhone = preg_replace('/\D+/', '', (string) $order->customer_phone) ?? '';
        $cleanProvidedPhone = preg_replace('/\D+/', '', $providedPhone) ?? '';

        $isOwner = Auth::check() && (
            $order->user_id === Auth::id() ||
            $order->umkm?->user_id === Auth::id()
        );

        $phoneMatches = strlen($cleanProvidedPhone) >= 4 && (
            $cleanProvidedPhone === $cleanOrderPhone ||
            str_ends_with($cleanOrderPhone, $cleanProvidedPhone)
        );

        $isVerified = $isOwner || $phoneMatches;

        return [
            'id' => $order->id,
            'order_code' => $order->order_code,
            'status' => $order->status,
            'delivery_type' => $order->delivery_type,
            'is_verified' => $isVerified,
            'customer_name' => $isVerified
                ? $order->customer_name
                : $this->maskName((string) $order->customer_name),
            'customer_phone' => $isVerified
                ? $order->customer_phone
                : $this->maskPhone((string) $order->customer_phone),
            'delivery_address' => $isVerified ? $order->delivery_address : null,
            'notes' => $isVerified ? $order->notes : null,
            'subtotal' => (int) $order->subtotal,
            'delivery_fee' => (int) $order->delivery_fee,
            'total' => (int) $order->total,
            'created_at' => $order->created_at?->toIso8601String(),
            'created_label' => $order->created_at?->translatedFormat('d M Y, H:i'),
            'umkm' => $order->umkm ? [
                'id' => $order->umkm->id,
                'slug' => $order->umkm->slug,
                'shop_name' => $order->umkm->shop_name,
                'address' => $order->umkm->address,
                'url' => storefront_url($order->umkm),
                'maps_url' => $order->umkm->mapsRouteUrl(),
                'wa_url' => 'https://wa.me/'.$order->umkm->cleanWaNumber().'?text='.rawurlencode(
                    "Halo {$order->umkm->shop_name}, saya ingin menanyakan pesanan {$order->order_code}."
                ),
            ] : null,
            'items' => $order->items->map(fn ($item) => [
                'id' => $item->id,
                'product_name' => $item->product_name,
                'unit_price' => (int) $item->unit_price,
                'quantity' => (int) $item->quantity,
                'line_total' => (int) $item->line_total,
            ])->values(),
        ];
    }

    private function maskPhone(string $phone): string
    {
        $digits = preg_replace('/\D+/', '', $phone) ?? '';
        if (strlen($digits) <= 4) {
            return str_repeat('•', max(4, strlen($digits)));
        }

        return substr($digits, 0, 2).str_repeat('•', max(4, strlen($digits) - 2));
    }

    private function maskName(string $name): string
    {
        $trimmed = trim($name);
        if ($trimmed === '') {
            return '***';
        }

        return mb_substr($trimmed, 0, 1).'***';
    }

    /**
     * @param  array<string, array<string, string>>  $categories
     * @return array<string, mixed>
     */
    private function serializeShop(UmkmProfile $shop, array $categories): array
    {
        $promo = $shop->promoProduct();
        $discount = $promo && $promo->discount_price && $promo->price > 0
            ? (int) round((1 - $promo->discount_price / $promo->price) * 100)
            : null;

        return [
            'id' => $shop->id,
            'slug' => $shop->slug,
            'shop_name' => $shop->shop_name,
            'url' => storefront_url($shop),
            'maps_url' => $shop->mapsRouteUrl(),
            'maps_embed_src' => $shop->mapsEmbedSrc(),
            'lat' => $shop->lat,
            'lng' => $shop->lng,
            'category' => $shop->category,
            'category_label' => $categories[$shop->category]['label'] ?? ucfirst($shop->category),
            'area' => area_name($shop->address) ?: 'Indonesia',
            'city' => $this->resolveShopCity($shop),
            'province' => $this->normalizeRegionName($shop->province),
            'address' => $shop->address,
            'description' => $shop->description,
            'cover_image' => $shop->coverImage() ?? asset('images/seed/hero-warung.jpg'),
            'logo_url' => $shop->logoUrl(),
            'rating' => $shop->averageRating(),
            'reviews_count' => (int) ($shop->reviews_count ?? 0),
            'is_open' => (bool) $shop->is_open,
            'is_new' => $shop->isNew(),
            'open_hours' => $shop->open_hours,
            'distance_km' => isset($shop->distance_km) && $shop->distance_km !== null
                ? round((float) $shop->distance_km, 1)
                : null,
            'products_count' => $shop->products->count(),
            'promo' => $promo ? [
                'name' => $promo->name,
                'price' => (int) $promo->price,
                'discount_price' => (int) $promo->discount_price,
                'final_price' => (int) $promo->final_price,
                'discount' => $discount,
            ] : null,
        ];
    }

    /**
     * @param  Collection<int, UmkmProfile>  $rows
     * @return Collection<int, string>
     */
    private function collectCities(Collection $rows): Collection
    {
        return $rows
            ->map(fn (UmkmProfile $shop) => $this->resolveShopCity($shop))
            ->filter(fn (string $city) => $city !== '')
            ->unique(fn (string $city) => mb_strtolower($city, 'UTF-8'))
            ->sort()
            ->values();
    }

    private function resolveShopCity(UmkmProfile $shop): string
    {
        $city = $this->normalizeRegionName($shop->city);

        return $city !== '' ? $city : $this->extractCity($shop->address);
    }

    private function scalarQuery(Request $request, string $key, string $default = ''): string
    {
        $value = $request->query($key);

        if (is_string($value)) {
            return $value;
        }

        if (is_int($value) || is_float($value)) {
            return (string) $value;
        }

        return $default;
    }

    private function normalizeWhitespace(?string $value): string
    {
        $trimmed = preg_replace('/^[\s\p{Z}]+|[\s\p{Z}]+$/u', '', (string) $value) ?? '';

        return preg_replace('/[\s\p{Z}]+/u', ' ', $trimmed) ?? '';
    }

    private function normalizeRegionName(?string $value): string
    {
        $clean = $this->normalizeWhitespace($value);
        if ($clean === '') {
            return '';
        }

        $titled = Str::title(mb_strtolower($clean, 'UTF-8'));

        return preg_replace_callback(
            '/(?<!\p{L})(d\.?i\.?y\.?|d\.?i\.?|dki|diy|ntb|ntt|nad)(?!\p{L})/iu',
            fn (array $matches) => mb_strtoupper($matches[1], 'UTF-8'),
            $titled
        ) ?? $titled;
    }

    private function isStreetOrNonCity(string $segment): bool
    {
        $clean = $this->normalizeWhitespace($segment);
        if ($clean === '' || mb_strlen($clean, 'UTF-8') < 3 || ! preg_match('/[a-zA-Z]/', $clean)) {
            return true;
        }

        if (preg_match('/^(?:jl|jln|jalan|gg|gang|lrg|lorong|komp|komplek|kompleks|perum|perumahan|blok|kav|kavling|no|nomor|rt|rw|kec|kecamatan|kel|kelurahan|desa|ds|kp|kampung)(?:\.|\b)/i', $clean)) {
            return true;
        }

        return (bool) preg_match('/\b(?:no\.?\s*\d+|rt\.?\s*\d+|rw\.?\s*\d+)\b/i', $clean);
    }

    private function extractCity(?string $address): string
    {
        $parts = array_values(array_filter(
            array_map(fn (string $part) => $this->normalizeWhitespace($part), explode(',', (string) $address)),
            fn (string $part) => $part !== ''
        ));

        if ($parts === []) {
            return '';
        }

        $provinces = [
            'aceh', 'nad', 'nanggroe aceh darussalam',
            'sumatera utara', 'sumut', 'sumatera barat', 'sumbar', 'riau', 'kepulauan riau', 'kepri',
            'jambi', 'sumatera selatan', 'sumsel', 'kepulauan bangka belitung', 'bangka belitung', 'babel',
            'bengkulu', 'lampung',
            'dki jakarta', 'daerah khusus ibukota jakarta', 'jawa barat', 'jabar', 'banten',
            'jawa tengah', 'jateng', 'di yogyakarta', 'd.i. yogyakarta', 'daerah istimewa yogyakarta', 'diy', 'd.i.y.', 'd.i.y',
            'jawa timur', 'jatim',
            'bali', 'nusa tenggara barat', 'ntb', 'nusa tenggara timur', 'ntt',
            'kalimantan barat', 'kalbar', 'kalimantan tengah', 'kalteng',
            'kalimantan selatan', 'kalsel', 'kalimantan timur', 'kaltim', 'kalimantan utara', 'kaltara',
            'sulawesi utara', 'sulut', 'gorontalo', 'sulawesi tengah', 'sulteng',
            'sulawesi barat', 'sulbar', 'sulawesi selatan', 'sulsel', 'sulawesi tenggara', 'sultra',
            'maluku', 'maluku utara', 'malut',
            'papua', 'papua barat', 'papua selatan', 'papua tengah', 'papua pegunungan', 'papua barat daya',
        ];

        $homonymProvinces = ['bengkulu', 'jambi', 'gorontalo'];

        while ($parts !== []) {
            $tail = end($parts);
            $tailWithoutPostal = $this->normalizeWhitespace(preg_replace('/\s+\d{4,6}$/', '', $tail) ?? $tail);
            $tailLower = mb_strtolower($tailWithoutPostal, 'UTF-8');

            if ($tailLower === 'indonesia' || preg_match('/^\d{4,6}$/', $tail)) {
                array_pop($parts);

                continue;
            }

            if (in_array($tailLower, $provinces, true)) {
                if (in_array($tailLower, $homonymProvinces, true)) {
                    $hasPrecedingNonStreet = count($parts) > 1
                        && ! $this->isStreetOrNonCity($parts[count($parts) - 2]);

                    if (! $hasPrecedingNonStreet) {
                        break;
                    }
                }

                array_pop($parts);

                continue;
            }

            break;
        }

        if ($parts === []) {
            return '';
        }

        $candidate = preg_replace('/\s+\d{4,6}$/', '', (string) end($parts)) ?? '';
        $candidate = $this->normalizeWhitespace($candidate);
        $candidateLower = mb_strtolower($candidate, 'UTF-8');

        if ($candidate === '' || $candidateLower === 'indonesia' || $this->isStreetOrNonCity($candidate)) {
            return '';
        }

        if (in_array($candidateLower, $provinces, true)) {
            $isHomonymWithStreet = in_array($candidateLower, $homonymProvinces, true)
                && count($parts) > 1
                && $this->isStreetOrNonCity($parts[count($parts) - 2]);

            if (! $isHomonymWithStreet) {
                return '';
            }
        }

        return $this->normalizeRegionName($candidate);
    }
}
