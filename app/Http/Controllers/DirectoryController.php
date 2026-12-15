<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Review;
use App\Models\UmkmProfile;
use App\Services\DiscoveryRankingService;
use Illuminate\Http\Request;
use Illuminate\View\View;

class DirectoryController extends Controller
{
    public function favorites(): View
    {
        $categories = config('umkm.categories');

        $shops = UmkmProfile::query()
            ->with(['products' => fn ($query) => $query->orderByDesc('is_promo')->orderBy('id')])
            ->withAvg('reviews', 'rating')
            ->withCount('reviews')
            ->orderBy('shop_name')
            ->get()
            ->map(function (UmkmProfile $shop) use ($categories) {
                $promo = $shop->promoProduct();
                $discount = $promo && $promo->discount_price && $promo->price > 0
                    ? (int) round((1 - $promo->discount_price / $promo->price) * 100)
                    : null;

                return [
                    'slug' => $shop->slug,
                    'name' => $shop->shop_name,
                    'url' => route('storefront', $shop),
                    'category' => $categories[$shop->category]['label'] ?? ucfirst($shop->category),
                    'area' => area_name($shop->address) ?: 'Indonesia',
                    'image' => $shop->coverImage() ?? asset('images/seed/hero-warung.jpg'),
                    'rating' => $shop->averageRating(),
                    'reviews' => $shop->reviews_count,
                    'isOpen' => (bool) $shop->is_open,
                    'isNew' => $shop->isNew(),
                    'openHours' => $shop->open_hours,
                    'productsCount' => $shop->products->count(),
                    'promo' => $promo ? [
                        'name' => $promo->name,
                        'price' => rupiah($promo->discount_price),
                        'original' => rupiah($promo->price),
                        'discount' => $discount,
                    ] : null,
                ];
            })
            ->values();

        return view('public.favorites', [
            'shops' => $shops,
        ]);
    }

    public function index(Request $request, DiscoveryRankingService $ranking): View
    {
        $search = trim((string) $request->query('q'));
        $category = (string) $request->query('kategori');
        $onlyPromo = $request->boolean('promo');
        $onlyOpen = $request->boolean('buka');
        $minRating = is_numeric($request->query('rating')) ? (float) $request->query('rating') : null;
        $sort = (string) $request->query('urut', 'relevan');
        $lat = is_numeric($request->query('lat')) ? (float) $request->query('lat') : null;
        $lng = is_numeric($request->query('lng')) ? (float) $request->query('lng') : null;

        $shops = UmkmProfile::query()
            ->with(['products' => fn ($query) => $query->orderByDesc('is_promo')->orderBy('id'), 'reviews'])
            ->withAvg('reviews', 'rating')
            ->withCount('reviews')
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($inner) use ($search) {
                    $inner->where('shop_name', 'like', "%{$search}%")
                        ->orWhere('address', 'like', "%{$search}%")
                        ->orWhere('description', 'like', "%{$search}%")
                        ->orWhereHas('products', fn ($product) => $product->where('name', 'like', "%{$search}%"));
                });
            })
            ->when(array_key_exists($category, config('umkm.categories')), fn ($query) => $query->where('category', $category))
            ->when($onlyPromo, fn ($query) => $query->whereHas('products', fn ($product) => $product->where('is_promo', true)->whereNotNull('discount_price')))
            ->when($onlyOpen, fn ($query) => $query->where('is_open', true))
            ->get();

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

        return view('public.home', [
            'shops' => $ranked,
            'newShops' => $newShops,
            'promos' => $promos,
            'testimonials' => $testimonials,
            'search' => $search,
            'category' => $category,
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
}
