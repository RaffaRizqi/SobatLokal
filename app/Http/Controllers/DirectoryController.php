<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Review;
use App\Models\UmkmProfile;
use App\Services\DiscoveryRankingService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class DirectoryController extends Controller
{
    public function favorites(): Response
    {
        $categories = config('umkm.categories');

        $shops = UmkmProfile::query()
            ->with(['products' => fn ($query) => $query->orderByDesc('is_promo')->orderBy('id')])
            ->withAvg('reviews', 'rating')
            ->withCount('reviews')
            ->orderBy('shop_name')
            ->get()
            ->map(fn (UmkmProfile $shop) => $this->serializeShop($shop, $categories))
            ->values();

        return Inertia::render('Public/Favorites', [
            'shops' => $shops,
        ]);
    }

    public function index(Request $request, DiscoveryRankingService $ranking): Response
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

        $collectCities = function ($rows) {
            return $rows
                ->map(function (UmkmProfile $shop) {
                    $city = $this->normalizeRegionName($shop->city);

                    return $city !== '' ? $city : $this->extractCity($shop->address);
                })
                ->filter(fn (string $city) => $city !== '')
                ->unique(fn (string $city) => mb_strtolower($city, 'UTF-8'))
                ->sort()
                ->values();
        };

        if ($selectedProvince !== '') {
            $scopedCities = $collectCities(
                $locationRows->filter(
                    fn (UmkmProfile $shop) => strcasecmp($this->normalizeRegionName($shop->province), $selectedProvince) === 0
                )
            );
            $cities = $scopedCities->isNotEmpty() ? $scopedCities : $collectCities($locationRows);
        } else {
            $cities = $collectCities($locationRows);
        }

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
            ->when(array_key_exists($category, config('umkm.categories')), fn ($query) => $query->where('category', $category))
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
                $shopCity = $this->normalizeRegionName($shop->city);
                $resolvedCity = $shopCity !== '' ? $shopCity : $this->extractCity($shop->address);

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

        $promos = Product::query()
            ->with('umkm')
            ->where('is_promo', true)
            ->whereNotNull('discount_price')
            ->whereHas('umkm', fn ($query) => $query->where('is_open', true))
            ->orderByDesc('updated_at')
            ->take(6)
            ->get();

        $testimonials = Review::query()
            ->with('umkm')
            ->where('rating', '>=', 4)
            ->whereNotNull('comment')
            ->whereHas('umkm')
            ->latest()
            ->take(3)
            ->get();

        $newShops = $ranked->sortByDesc('created_at')->take(4)->values();

        $heroShop = $ranked->first() ?? $ranking->rank(
            UmkmProfile::query()
                ->with(['products' => fn ($query) => $query->orderByDesc('is_promo')->orderBy('id'), 'reviews'])
                ->withAvg('reviews', 'rating')
                ->withCount('reviews')
                ->orderBy('id')
                ->get(),
            $lat,
            $lng,
        )->first();

        $categories = config('umkm.categories');

        $serializedShops = $ranked->map(fn (UmkmProfile $shop) => $this->serializeShop($shop, $categories))->values();
        $serializedNewShops = $newShops->map(fn (UmkmProfile $shop) => $this->serializeShop($shop, $categories))->values();
        $serializedHeroShop = $heroShop ? $this->serializeShop($heroShop, $categories) : null;

        $serializedPromos = $promos->map(function (Product $promo) {
            $discount = $promo->price > 0 && $promo->discount_price
                ? (int) round((1 - $promo->discount_price / $promo->price) * 100)
                : null;

            return [
                'id' => $promo->id,
                'name' => $promo->name,
                'price' => (int) $promo->price,
                'discount_price' => (int) $promo->discount_price,
                'discount' => $discount,
                'image_url' => $promo->image_url,
                'shop_name' => $promo->umkm->shop_name,
                'shop_slug' => $promo->umkm->slug,
                'shop_url' => storefront_url($promo->umkm),
            ];
        })->values();

        $serializedTestimonials = $testimonials->map(function (Review $review) {
            return [
                'id' => $review->id,
                'reviewer_name' => $review->reviewer_name,
                'rating' => (int) $review->rating,
                'comment' => Str::limit((string) $review->comment, 180),
                'shop_name' => $review->umkm->shop_name,
                'shop_url' => storefront_url($review->umkm),
            ];
        })->values();

        $testimonialsAvgRating = $testimonials->isNotEmpty()
            ? round((float) $testimonials->avg('rating'), 1)
            : 0;

        return Inertia::render('Public/Home', [
            'shops' => $serializedShops,
            'heroShop' => $serializedHeroShop,
            'newShops' => $serializedNewShops,
            'promos' => $serializedPromos,
            'testimonials' => $serializedTestimonials,
            'testimonialsAvgRating' => $testimonialsAvgRating,
            'categories' => $categories,
            'search' => $search,
            'category' => $category,
            'provinces' => $provinces->values(),
            'selectedProvince' => $selectedProvince,
            'cities' => $cities->values(),
            'selectedCity' => $selectedCity,
            'onlyPromo' => $onlyPromo,
            'onlyOpen' => $onlyOpen,
            'minRating' => $minRating,
            'sort' => $sort,
            'lat' => $lat,
            'lng' => $lng,
            'stats' => [
                'shops' => UmkmProfile::count(),
                'products' => Product::count(),
                'reviews' => Review::count(),
            ],
        ]);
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
            'city' => $shop->city,
            'province' => $shop->province,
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
