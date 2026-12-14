<?php

namespace App\Http\Controllers;

use App\Models\UmkmProfile;
use App\Services\DiscoveryRankingService;
use Illuminate\Http\Request;
use Illuminate\View\View;

class DirectoryController extends Controller
{
    public function index(Request $request, DiscoveryRankingService $ranking): View
    {
        $search = trim((string) $request->query('q'));
        $category = (string) $request->query('kategori');
        $onlyPromo = $request->boolean('promo');
        $onlyOpen = $request->boolean('buka');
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

        return view('public.home', [
            'shops' => $ranked,
            'search' => $search,
            'category' => $category,
            'onlyPromo' => $onlyPromo,
            'onlyOpen' => $onlyOpen,
            'lat' => $lat,
            'lng' => $lng,
            'stats' => [
                'shops' => UmkmProfile::count(),
                'products' => \App\Models\Product::count(),
                'reviews' => \App\Models\Review::count(),
            ],
        ]);
    }
}
