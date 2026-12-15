<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PosterBlog;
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

        $topProducts = OrderItem::query()
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->where('orders.umkm_id', $umkm->id)
            ->where('orders.status', '!=', 'dibatalkan')
            ->selectRaw('order_items.product_id, order_items.product_name, SUM(order_items.quantity) as total_qty, SUM(order_items.line_total) as total_revenue')
            ->groupBy('order_items.product_id', 'order_items.product_name')
            ->orderByDesc('total_qty')
            ->limit(6)
            ->get()
            ->map(fn ($row) => [
                'product_id' => $row->product_id ? (int) $row->product_id : null,
                'product_name' => $row->product_name,
                'total_qty' => (int) $row->total_qty,
                'total_revenue' => (int) $row->total_revenue,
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
            'topProducts' => $topProducts,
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
