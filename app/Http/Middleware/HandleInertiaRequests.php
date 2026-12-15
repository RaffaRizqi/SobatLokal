<?php

namespace App\Http\Middleware;

use App\Models\UmkmProfile;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'auth' => [
                'user' => fn () => $request->user() ? [
                    'id' => $request->user()->id,
                    'name' => $request->user()->name,
                    'email' => $request->user()->email,
                    'role' => $request->user()->role,
                    'profile_slug' => $request->user()->profile?->slug,
                    'avatar_url' => $request->user()->avatarUrl(),
                ] : null,
            ],
            'flash' => [
                'status' => fn () => $request->session()->get('status'),
                'error' => fn () => $request->session()->get('error'),
            ],
            'defaultStorefrontUrl' => fn () => ($first = UmkmProfile::query()->orderBy('id')->first())
                ? storefront_url($first)
                : route('home').'#direktori',
            'shopProfile' => fn () => ($shop = $request->user()?->profile)
                ? [
                    'shop_name' => $shop->shop_name,
                    'slug' => $shop->slug,
                    'logo_url' => $shop->logoUrl(),
                ]
                : null,
        ];
    }
}
