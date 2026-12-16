<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\PosterBlog;
use App\Models\Sale;
use App\Models\SaleItem;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardExtrasController extends Controller
{
    public function analytics(Request $request): Response
    {
        $umkm = $request->user()->profile()->firstOrFail();

        $totalOrders = Order::where('umkm_id', $umkm->id)->count();
        $completedRevenue = (int) Order::where('umkm_id', $umkm->id)
            ->where('status', 'selesai')
            ->sum('total');

        $rawStatusCounts = Order::where('umkm_id', $umkm->id)
            ->selectRaw('status, count(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        $statusBreakdown = collect(Order::STATUSES)
            ->mapWithKeys(fn (string $status) => [
                $status => (int) ($rawStatusCounts[$status] ?? 0),
            ])
            ->all();

        $rawDeliveryCounts = Order::where('umkm_id', $umkm->id)
            ->selectRaw('delivery_type, count(*) as aggregate')
            ->groupBy('delivery_type')
            ->pluck('aggregate', 'delivery_type');

        $deliveryBreakdown = collect(Order::DELIVERY_TYPES)
            ->mapWithKeys(fn (string $type) => [
                $type => (int) ($rawDeliveryCounts[$type] ?? 0),
            ])
            ->all();

        $days = (int) $request->query('days', 14);
        if (! in_array($days, [7, 14, 30], true)) {
            $days = 14;
        }

        $startDate = now()->subDays($days - 1)->startOfDay();
        $endDate = now()->endOfDay();

        $periodSales = Sale::query()
            ->where('umkm_id', $umkm->id)
            ->whereBetween('sold_at', [$startDate, $endDate])
            ->get(['id', 'cashier_id', 'payment_method', 'total', 'sold_at']);

        $salesByDate = $periodSales->groupBy(fn (Sale $sale) => $sale->sold_at->toDateString());

        $salesChart = collect(range(0, $days - 1))
            ->map(function (int $offset) use ($startDate, $salesByDate) {
                $day = $startDate->copy()->addDays($offset);
                $dateKey = $day->toDateString();
                $bucket = $salesByDate->get($dateKey);

                return [
                    'date' => $dateKey,
                    'label' => $day->locale('id')->translatedFormat('d M'),
                    'revenue' => $bucket ? (int) $bucket->sum('total') : 0,
                    'transactions' => $bucket ? $bucket->count() : 0,
                ];
            })
            ->values();

        $rawPaymentBreakdown = $periodSales
            ->groupBy('payment_method');

        $paymentBreakdown = collect(Sale::PAYMENT_METHODS)
            ->map(function (string $method) use ($rawPaymentBreakdown) {
                $bucket = $rawPaymentBreakdown->get($method);

                return [
                    'method' => $method,
                    'label' => Sale::PAYMENT_LABELS[$method] ?? ucfirst($method),
                    'count' => $bucket ? $bucket->count() : 0,
                    'total' => $bucket ? (int) $bucket->sum('total') : 0,
                ];
            })
            ->values();

        $topProducts = SaleItem::query()
            ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
            ->where('sales.umkm_id', $umkm->id)
            ->whereBetween('sales.sold_at', [$startDate, $endDate])
            ->selectRaw('sale_items.product_id, sale_items.product_name, SUM(sale_items.quantity) as total_qty, SUM(sale_items.line_total) as total_revenue')
            ->groupBy('sale_items.product_id', 'sale_items.product_name')
            ->orderByDesc('total_qty')
            ->limit(5)
            ->get()
            ->map(fn ($row) => [
                'product_id' => $row->product_id ? (int) $row->product_id : null,
                'product_name' => $row->product_name,
                'total_qty' => (int) $row->total_qty,
                'total_revenue' => (int) $row->total_revenue,
            ])
            ->values();

        $kasirStats = Sale::query()
            ->where('umkm_id', $umkm->id)
            ->whereBetween('sold_at', [$startDate, $endDate])
            ->whereNotNull('cashier_id')
            ->selectRaw('cashier_id, COUNT(*) as transactions_count, COALESCE(SUM(total), 0) as total_revenue, MAX(sold_at) as last_sale_at')
            ->groupBy('cashier_id')
            ->get()
            ->keyBy('cashier_id');

        $owner = $request->user();
        $operators = collect([$owner])
            ->merge($umkm->cashiers()->select('id', 'name', 'email', 'role')->orderBy('name')->get())
            ->unique('id')
            ->values();

        $kasirMonitoring = $operators
            ->map(function ($operator) use ($kasirStats) {
                $stat = $kasirStats->get($operator->id);
                $lastSaleAt = $stat && $stat->last_sale_at
                    ? Carbon::parse($stat->last_sale_at)
                    : null;

                return [
                    'id' => $operator->id,
                    'name' => $operator->name,
                    'email' => $operator->email,
                    'role' => $operator->role,
                    'transactions_count' => (int) ($stat->transactions_count ?? 0),
                    'total_revenue' => (int) ($stat->total_revenue ?? 0),
                    'last_sale_at' => $lastSaleAt?->toIso8601String(),
                    'last_sale_label' => $lastSaleAt?->locale('id')->translatedFormat('d M Y · H:i'),
                ];
            })
            ->values();

        $recentKasirSales = Sale::query()
            ->where('umkm_id', $umkm->id)
            ->with('cashier:id,name,role')
            ->withCount('items')
            ->orderByDesc('sold_at')
            ->limit(10)
            ->get()
            ->map(fn (Sale $sale) => [
                'id' => $sale->id,
                'sale_code' => $sale->sale_code,
                'customer_name' => $sale->customer_name,
                'payment_method' => $sale->payment_method,
                'payment_label' => $sale->paymentLabel(),
                'total' => (int) $sale->total,
                'items_count' => (int) $sale->items_count,
                'cashier_id' => $sale->cashier_id ? (int) $sale->cashier_id : null,
                'cashier_name' => $sale->cashier?->name ?? $owner->name,
                'sold_at' => $sale->sold_at?->toIso8601String(),
                'sold_at_label' => $sale->sold_at?->locale('id')->translatedFormat('d M Y · H:i'),
            ])
            ->values();

        return Inertia::render('Dashboard/Analytics', [
            'profile' => [
                'id' => $umkm->id,
                'slug' => $umkm->slug,
                'shop_name' => $umkm->shop_name,
                'is_open' => (bool) $umkm->is_open,
                'storefront_url' => storefront_url($umkm),
            ],
            'metrics' => [
                'views_count' => (int) $umkm->views_count,
                'wa_clicks' => (int) $umkm->wa_clicks,
                'maps_clicks' => (int) $umkm->maps_clicks,
                'total_orders' => $totalOrders,
                'completed_revenue' => $completedRevenue,
            ],
            'statusBreakdown' => $statusBreakdown,
            'deliveryBreakdown' => $deliveryBreakdown,
            'days' => $days,
            'salesChart' => $salesChart,
            'paymentBreakdown' => $paymentBreakdown,
            'topProducts' => $topProducts,
            'kasirMonitoring' => $kasirMonitoring,
            'recentKasirSales' => $recentKasirSales,
        ]);
    }

    public function posters(Request $request): Response
    {
        $umkm = $request->user()->profile()->firstOrFail();

        $posters = $umkm->posters()
            ->latest()
            ->get()
            ->map(fn (PosterBlog $poster) => [
                'id' => $poster->id,
                'title' => $poster->title,
                'caption' => $poster->caption,
                'auto_captions' => is_array($poster->auto_captions_json) ? $poster->auto_captions_json : [],
                'image_url' => $poster->image_url,
                'is_published' => (bool) $poster->is_published,
                'created_at_label' => $poster->created_at?->translatedFormat('j M Y'),
            ])
            ->values();

        return Inertia::render('Dashboard/Posters', [
            'profile' => [
                'id' => $umkm->id,
                'slug' => $umkm->slug,
                'shop_name' => $umkm->shop_name,
                'is_open' => (bool) $umkm->is_open,
                'storefront_url' => storefront_url($umkm),
            ],
            'posters' => $posters,
            'counts' => [
                'total' => $posters->count(),
                'published' => $posters->where('is_published', true)->count(),
                'draft' => $posters->where('is_published', false)->count(),
            ],
        ]);
    }

    public function guide(Request $request): Response
    {
        $umkm = $request->user()->profile()->firstOrFail();

        $progress = [
            'hasDescription' => filled($umkm->description),
            'hasProducts' => $umkm->products()->exists(),
            'hasPoster' => $umkm->posters()->exists(),
            'hasReply' => $umkm->reviews()
                ->whereNotNull('seller_reply')
                ->where('seller_reply', '!=', '')
                ->exists(),
            'hasCityProvince' => filled($umkm->city) && filled($umkm->province),
        ];

        return Inertia::render('Dashboard/Guide', [
            'profile' => [
                'id' => $umkm->id,
                'slug' => $umkm->slug,
                'shop_name' => $umkm->shop_name,
                'is_open' => (bool) $umkm->is_open,
                'storefront_url' => storefront_url($umkm),
            ],
            'progress' => $progress,
        ]);
    }
}
