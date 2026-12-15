<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\PosterBlog;
use App\Models\Product;
use App\Models\Review;
use App\Models\UmkmProfile;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class DeveloperController extends Controller
{
    public function index(Request $request): InertiaResponse
    {
        $search = trim((string) $request->query('q', ''));
        $status = (string) $request->query('status', '');
        $province = trim((string) $request->query('provinsi', ''));
        $categories = config('umkm.categories', []);

        $stats = [
            'total_umkm' => UmkmProfile::count(),
            'total_open' => UmkmProfile::where('is_open', true)->count(),
            'total_products' => Product::count(),
            'total_reviews' => Review::count(),
            'total_posters' => PosterBlog::count(),
            'total_orders' => Order::count(),
        ];

        $provinceBreakdown = UmkmProfile::query()
            ->selectRaw("COALESCE(NULLIF(province, ''), 'Lainnya') as label, COUNT(*) as total")
            ->groupBy('label')
            ->orderByDesc('total')
            ->orderBy('label')
            ->get()
            ->map(fn ($row) => [
                'label' => $row->label,
                'total' => (int) $row->total,
            ])
            ->values();

        $cityBreakdown = UmkmProfile::query()
            ->selectRaw("COALESCE(NULLIF(city, ''), 'Lainnya') as label, COUNT(*) as total")
            ->groupBy('label')
            ->orderByDesc('total')
            ->orderBy('label')
            ->get()
            ->map(fn ($row) => [
                'label' => $row->label,
                'total' => (int) $row->total,
            ])
            ->values();

        $provinces = UmkmProfile::query()
            ->whereNotNull('province')
            ->where('province', '!=', '')
            ->distinct()
            ->orderBy('province')
            ->pluck('province')
            ->values();

        $shops = UmkmProfile::query()
            ->with('user')
            ->withCount(['products', 'reviews', 'posters'])
            ->when($search !== '', function ($query) use ($search) {
                $escaped = escape_like($search);
                $query->where(function ($q) use ($escaped) {
                    $q->where('shop_name', 'like', '%'.$escaped.'%')
                        ->orWhere('city', 'like', '%'.$escaped.'%')
                        ->orWhere('province', 'like', '%'.$escaped.'%')
                        ->orWhere('address', 'like', '%'.$escaped.'%')
                        ->orWhereHas('user', function ($uq) use ($escaped) {
                            $uq->where('name', 'like', '%'.$escaped.'%')
                                ->orWhere('email', 'like', '%'.$escaped.'%');
                        });
                });
            })
            ->when($status === 'buka', fn ($q) => $q->where('is_open', true))
            ->when($status === 'tutup', fn ($q) => $q->where('is_open', false))
            ->when($province !== '', fn ($q) => $q->where('province', $province))
            ->latest()
            ->paginate(15)
            ->withQueryString()
            ->through(fn (UmkmProfile $umkm) => [
                'id' => $umkm->id,
                'slug' => $umkm->slug,
                'shop_name' => $umkm->shop_name,
                'owner_name' => $umkm->user?->name ?? '-',
                'owner_email' => $umkm->user?->email ?? '-',
                'category_label' => $categories[$umkm->category]['label'] ?? ucfirst($umkm->category),
                'city' => $umkm->city ?: area_name($umkm->address),
                'province' => $umkm->province,
                'is_open' => (bool) $umkm->is_open,
                'products_count' => (int) $umkm->products_count,
                'reviews_count' => (int) $umkm->reviews_count,
                'posters_count' => (int) $umkm->posters_count,
                'views_count' => (int) ($umkm->views_count ?? 0),
                'storefront_url' => route('storefront', ['umkm' => $umkm->slug]),
                'toggle_url' => route('developer.toggle', $umkm),
            ]);

        return Inertia::render('Developer/Index', [
            'stats' => $stats,
            'provinceBreakdown' => $provinceBreakdown,
            'cityBreakdown' => $cityBreakdown,
            'provinces' => $provinces,
            'shops' => $shops,
            'filters' => [
                'search' => $search,
                'status' => $status,
                'selectedProvince' => $province,
            ],
        ]);
    }

    public function toggleStatus(UmkmProfile $umkm): RedirectResponse
    {
        $umkm->update(['is_open' => ! $umkm->is_open]);

        return back()->with('status', sprintf(
            'Status %s diubah menjadi %s.',
            $umkm->shop_name,
            $umkm->is_open ? 'Sedang Buka' : 'Tutup Sementara'
        ));
    }

    public function users(Request $request): InertiaResponse
    {
        $search = trim((string) $request->query('q', ''));
        $role = (string) $request->query('role', '');
        $allowedRoles = ['umkm', 'pembeli', 'developer'];

        $countsByRole = User::query()
            ->selectRaw('role, COUNT(*) as total')
            ->groupBy('role')
            ->pluck('total', 'role');

        $roleCounts = [
            'all' => (int) $countsByRole->sum(),
            'umkm' => (int) ($countsByRole['umkm'] ?? 0),
            'pembeli' => (int) ($countsByRole['pembeli'] ?? 0),
            'developer' => (int) ($countsByRole['developer'] ?? 0),
        ];

        $users = User::query()
            ->with('profile')
            ->when($search !== '', function ($query) use ($search) {
                $escaped = escape_like($search);
                $query->where(function ($q) use ($escaped) {
                    $q->where('name', 'like', '%'.$escaped.'%')
                        ->orWhere('email', 'like', '%'.$escaped.'%')
                        ->orWhereHas('profile', function ($pq) use ($escaped) {
                            $pq->where('shop_name', 'like', '%'.$escaped.'%')
                                ->orWhere('city', 'like', '%'.$escaped.'%');
                        });
                });
            })
            ->when(in_array($role, $allowedRoles, true), fn ($q) => $q->where('role', $role))
            ->latest()
            ->paginate(15)
            ->withQueryString()
            ->through(fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'created_label' => $user->created_at?->translatedFormat('d M Y') ?? '-',
                'shop' => $user->profile ? [
                    'id' => $user->profile->id,
                    'shop_name' => $user->profile->shop_name,
                    'slug' => $user->profile->slug,
                    'city' => $user->profile->city ?: area_name($user->profile->address),
                    'is_open' => (bool) $user->profile->is_open,
                    'storefront_url' => route('storefront', ['umkm' => $user->profile->slug]),
                ] : null,
            ]);

        return Inertia::render('Developer/Users', [
            'users' => $users,
            'roleCounts' => $roleCounts,
            'filters' => [
                'search' => $search,
                'role' => $role,
            ],
        ]);
    }

    public function orders(Request $request): InertiaResponse
    {
        $search = trim((string) $request->query('q', ''));
        $status = (string) $request->query('status', '');
        $deliveryType = (string) $request->query('delivery_type', '');

        $stats = [
            'total_orders' => Order::count(),
            'active_orders' => Order::whereIn('status', ['baru', 'diproses', 'siap'])->count(),
            'completed_orders' => Order::where('status', 'selesai')->count(),
            'cancelled_orders' => Order::where('status', 'dibatalkan')->count(),
            'total_gmv' => (int) Order::where('status', '!=', 'dibatalkan')->sum('total'),
            'completed_revenue' => (int) Order::where('status', 'selesai')->sum('total'),
            'takeaway_count' => Order::where('delivery_type', 'takeaway')->count(),
            'ojol_count' => Order::where('delivery_type', 'ojol')->count(),
        ];

        $orders = Order::query()
            ->with(['umkm', 'items'])
            ->when($search !== '', function ($query) use ($search) {
                $escaped = escape_like($search);
                $query->where(function ($q) use ($escaped) {
                    $q->where('order_code', 'like', '%'.$escaped.'%')
                        ->orWhere('customer_name', 'like', '%'.$escaped.'%')
                        ->orWhere('customer_phone', 'like', '%'.$escaped.'%')
                        ->orWhereHas('umkm', function ($uq) use ($escaped) {
                            $uq->where('shop_name', 'like', '%'.$escaped.'%');
                        });
                });
            })
            ->when(in_array($status, Order::STATUSES, true), fn ($q) => $q->where('status', $status))
            ->when(in_array($deliveryType, Order::DELIVERY_TYPES, true), fn ($q) => $q->where('delivery_type', $deliveryType))
            ->latest()
            ->paginate(15)
            ->withQueryString()
            ->through(fn (Order $order) => [
                'id' => $order->id,
                'order_code' => $order->order_code,
                'customer_name' => $order->customer_name,
                'customer_phone' => $order->customer_phone,
                'delivery_type' => $order->delivery_type,
                'delivery_address' => $order->delivery_address,
                'subtotal' => (int) $order->subtotal,
                'delivery_fee' => (int) $order->delivery_fee,
                'total' => (int) $order->total,
                'status' => $order->status,
                'created_label' => $order->created_at?->translatedFormat('d M Y, H:i') ?? '-',
                'items_count' => (int) $order->items->sum('quantity'),
                'items' => $order->items->map(fn ($item) => [
                    'id' => $item->id,
                    'product_name' => $item->product_name,
                    'quantity' => (int) $item->quantity,
                    'unit_price' => (int) $item->unit_price,
                    'line_total' => (int) $item->line_total,
                ])->values(),
                'umkm' => $order->umkm ? [
                    'id' => $order->umkm->id,
                    'shop_name' => $order->umkm->shop_name,
                    'slug' => $order->umkm->slug,
                    'storefront_url' => route('storefront', ['umkm' => $order->umkm->slug]),
                ] : null,
            ]);

        return Inertia::render('Developer/Orders', [
            'orders' => $orders,
            'stats' => $stats,
            'statuses' => Order::STATUSES,
            'deliveryTypes' => Order::DELIVERY_TYPES,
            'filters' => [
                'search' => $search,
                'status' => $status,
                'delivery_type' => $deliveryType,
            ],
        ]);
    }

    public function reports(): InertiaResponse
    {
        $categories = config('umkm.categories', []);
        $themes = config('umkm.themes', []);
        $totalUmkm = UmkmProfile::count();

        $stats = [
            'total_umkm' => $totalUmkm,
            'total_views' => (int) UmkmProfile::sum('views_count'),
            'total_products' => Product::count(),
            'total_reviews' => Review::count(),
            'total_posters' => PosterBlog::count(),
            'total_orders' => Order::count(),
        ];

        $categoryCounts = UmkmProfile::query()
            ->selectRaw('category, COUNT(*) as total')
            ->groupBy('category')
            ->pluck('total', 'category');

        $categoryBreakdown = collect($categories)
            ->map(function (array $meta, string $key) use ($categoryCounts, $totalUmkm) {
                $total = (int) ($categoryCounts[$key] ?? 0);

                return [
                    'key' => $key,
                    'label' => $meta['label'] ?? ucfirst($key),
                    'total' => $total,
                    'percentage' => $totalUmkm > 0 ? (int) round(($total / $totalUmkm) * 100) : 0,
                ];
            })
            ->sortByDesc('total')
            ->values();

        $themeCounts = UmkmProfile::query()
            ->selectRaw('theme_preset, COUNT(*) as total')
            ->groupBy('theme_preset')
            ->pluck('total', 'theme_preset');

        $themeBreakdown = collect($themes)
            ->map(function (array $meta, string $key) use ($themeCounts, $totalUmkm) {
                $total = (int) ($themeCounts[$key] ?? 0);

                return [
                    'key' => $key,
                    'label' => $meta['label'] ?? ucfirst($key),
                    'desc' => $meta['desc'] ?? '',
                    'swatch' => $meta['swatch'] ?? [],
                    'total' => $total,
                    'percentage' => $totalUmkm > 0 ? (int) round(($total / $totalUmkm) * 100) : 0,
                ];
            })
            ->sortByDesc('total')
            ->values();

        $topViewedUmkms = UmkmProfile::query()
            ->withCount(['products', 'reviews'])
            ->orderByDesc('views_count')
            ->orderByDesc('reviews_count')
            ->limit(10)
            ->get()
            ->map(fn (UmkmProfile $umkm) => [
                'id' => $umkm->id,
                'shop_name' => $umkm->shop_name,
                'slug' => $umkm->slug,
                'category_label' => $categories[$umkm->category]['label'] ?? ucfirst($umkm->category),
                'theme_label' => $themes[$umkm->theme_preset]['label'] ?? ucfirst($umkm->theme_preset),
                'city' => $umkm->city ?: area_name($umkm->address),
                'province' => $umkm->province,
                'views_count' => (int) ($umkm->views_count ?? 0),
                'products_count' => (int) $umkm->products_count,
                'reviews_count' => (int) $umkm->reviews_count,
                'is_open' => (bool) $umkm->is_open,
                'storefront_url' => route('storefront', ['umkm' => $umkm->slug]),
            ])
            ->values();

        $robotsPath = public_path('robots.txt');
        $llmsPath = public_path('llms.txt');
        $sitemapAvailable = Route::has('sitemap');

        $seoEndpoints = [
            [
                'path' => '/sitemap.xml',
                'label' => 'XML Sitemap',
                'description' => 'Indeks dinamis seluruh halaman publik dan etalase UMKM.',
                'available' => $sitemapAvailable,
                'meta' => $sitemapAvailable ? 'Route dinamis aktif' : 'Route belum terdaftar',
                'url' => url('/sitemap.xml'),
            ],
            [
                'path' => '/robots.txt',
                'label' => 'Robots.txt',
                'description' => 'Aturan perayapan mesin pencari untuk direktori dan etalase.',
                'available' => is_file($robotsPath),
                'meta' => is_file($robotsPath) ? filesize($robotsPath).' byte' : 'Berkas tidak ditemukan',
                'url' => url('/robots.txt'),
            ],
            [
                'path' => '/llms.txt',
                'label' => 'LLMs.txt (GEO)',
                'description' => 'Ringkasan konteks platform untuk mesin pencari berbasis AI.',
                'available' => is_file($llmsPath),
                'meta' => is_file($llmsPath) ? filesize($llmsPath).' byte' : 'Berkas tidak ditemukan',
                'url' => url('/llms.txt'),
            ],
        ];

        return Inertia::render('Developer/Reports', [
            'stats' => $stats,
            'categoryBreakdown' => $categoryBreakdown,
            'themeBreakdown' => $themeBreakdown,
            'topViewedUmkms' => $topViewedUmkms,
            'seoEndpoints' => $seoEndpoints,
        ]);
    }
}
