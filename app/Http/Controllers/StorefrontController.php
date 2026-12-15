<?php

namespace App\Http\Controllers;

use App\Models\PosterBlog;
use App\Models\Product;
use App\Models\Review;
use App\Models\UmkmProfile;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StorefrontController extends Controller
{
    public function show(Request $request, UmkmProfile $umkm): Response
    {
        $umkm->increment('views_count');

        $umkm->load([
            'user',
            'products' => fn ($query) => $query->orderByDesc('is_promo')->orderBy('id'),
            'posters' => fn ($query) => $query->where('is_published', true)->latest(),
            'reviews' => fn ($query) => $query->latest(),
        ]);

        $umkm->products->each->setRelation('umkm', $umkm);

        $umkm->loadAvg('reviews', 'rating')->loadCount('reviews');

        $theme = in_array($umkm->theme_preset, array_keys(config('umkm.themes')), true)
            ? $umkm->theme_preset
            : 'minimalis';

        $isSubdomain = $request->routeIs('storefront.subdomain*');
        $storefrontUrl = $isSubdomain
            ? route('storefront.subdomain', $umkm)
            : route('storefront', $umkm);

        $categoryLabel = config('umkm.categories')[$umkm->category]['label'] ?? ucfirst($umkm->category);
        $rating = $umkm->averageRating();

        return Inertia::render('Storefront/Show', [
            'umkm' => [
                'id' => $umkm->id,
                'slug' => $umkm->slug,
                'shop_name' => $umkm->shop_name,
                'category' => $umkm->category,
                'category_label' => $categoryLabel,
                'description' => $umkm->description,
                'address' => $umkm->address,
                'street_address' => $umkm->street_address,
                'district' => $umkm->district,
                'city' => $umkm->city,
                'province' => $umkm->province,
                'lat' => $umkm->lat,
                'lng' => $umkm->lng,
                'open_hours' => $umkm->open_hours,
                'is_open' => (bool) $umkm->is_open,
                'is_new' => $umkm->isNew(),
                'theme_preset' => $theme,
                'accent_color' => $umkm->accent_color ?: '#D92332',
                'layout_config' => $umkm->resolvedLayoutConfig(),
                'cover_image' => $umkm->coverImage(),
                'logo_url' => $umkm->logoUrl(),
                'shop_initials' => $umkm->initials(),
                'wa_number_clean' => $umkm->cleanWaNumber(),
                'wa_link' => $umkm->waLink(),
                'maps_route_url' => $umkm->mapsRouteUrl(),
                'maps_embed_src' => $umkm->mapsEmbedSrc(),
                'storefront_url' => $storefrontUrl,
                'home_url' => $isSubdomain ? main_app_url('/') : '/',
                'owner_name' => $umkm->user?->name ?? 'Pemilik UMKM',
                'rating' => $rating,
                'reviews_count' => (int) ($umkm->reviews_count ?? $umkm->reviews->count()),
            ],
            'products' => $umkm->products->map(fn (Product $product) => [
                'id' => $product->id,
                'name' => $product->name,
                'price' => $product->price,
                'discount_price' => $product->discount_price,
                'final_price' => $product->final_price,
                'description' => $product->description,
                'image_url' => $product->image_url,
                'is_promo' => (bool) $product->is_promo,
                'wa_link' => $product->waLink() ?: $umkm->waLink($product->name, $product->final_price),
            ])->values()->all(),
            'posters' => $umkm->posters->map(function (PosterBlog $poster) {
                $captions = $poster->auto_captions_json ?: [
                    'whatsapp' => $poster->caption,
                    'instagram' => $poster->caption,
                    'tiktok' => $poster->caption,
                ];

                return [
                    'id' => $poster->id,
                    'title' => $poster->title,
                    'caption' => $poster->caption,
                    'image_url' => $poster->image_url,
                    'date' => $poster->created_at?->translatedFormat('j F Y') ?? '',
                    'short_date' => $poster->created_at?->translatedFormat('j M Y') ?? '',
                    'captions' => [
                        'whatsapp' => $captions['whatsapp'] ?? $poster->caption,
                        'instagram' => $captions['instagram'] ?? $poster->caption,
                        'tiktok' => $captions['tiktok'] ?? $poster->caption,
                    ],
                ];
            })->values()->all(),
            'reviews' => $umkm->reviews->map(fn (Review $review) => [
                'id' => $review->id,
                'reviewer_name' => $review->reviewer_name,
                'rating' => (int) $review->rating,
                'comment' => $review->comment,
                'seller_reply' => $review->seller_reply,
                'replied_at' => $review->replied_at?->toIso8601String(),
                'date' => $review->created_at?->translatedFormat('j M Y') ?? '',
            ])->values()->all(),
            'trackUrls' => [
                'wa' => $isSubdomain
                    ? route('storefront.subdomain.track', ['umkm' => $umkm, 'type' => 'wa'])
                    : route('storefront.track', ['umkm' => $umkm, 'type' => 'wa']),
                'maps' => $isSubdomain
                    ? route('storefront.subdomain.track', ['umkm' => $umkm, 'type' => 'maps'])
                    : route('storefront.track', ['umkm' => $umkm, 'type' => 'maps']),
            ],
            'reviewStoreUrl' => $isSubdomain
                ? route('storefront.subdomain.reviews', $umkm)
                : route('reviews.store', $umkm),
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
