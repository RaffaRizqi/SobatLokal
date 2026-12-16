<?php

namespace App\Http\Controllers;

use App\Services\AiAssistantService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AiAssistantController extends Controller
{
    public function index(Request $request, AiAssistantService $assistant): Response
    {
        $profile = $request->user()->profile()->firstOrFail();
        $metrics = $assistant->collectMetrics($profile);

        return Inertia::render('Dashboard/Assistant', [
            'shop' => [
                'id' => $profile->id,
                'slug' => $profile->slug,
                'shop_name' => $metrics['shop_name'],
                'category' => $metrics['category'],
                'category_label' => $metrics['category_label'],
                'is_open' => $metrics['is_open'],
                'open_hours' => $metrics['open_hours'],
                'logo_url' => $profile->logoUrl(),
                'storefront_url' => storefront_url($profile),
            ],
            'stats' => [
                'revenue_7d' => $metrics['sales_7d_revenue'],
                'transactions_7d' => $metrics['sales_7d_count'],
                'revenue_30d' => $metrics['sales_30d_revenue'],
                'transactions_30d' => $metrics['sales_30d_count'],
                'product_count' => $metrics['product_count'],
                'low_stock_count' => $metrics['low_stock_count'],
                'online_orders_count' => $metrics['online_orders_count'],
                'online_orders_pending' => $metrics['online_orders_pending'],
                'average_rating' => $metrics['average_rating'],
                'reviews_count' => $metrics['reviews_count'],
            ],
            'lowStockProducts' => $metrics['low_stock_products'],
            'aiConfigured' => $assistant->isConfigured(),
            'quickPrompts' => [
                'Bagaimana performa penjualan toko 7 hari terakhir?',
                'Produk mana yang stoknya menipis dan perlu restok?',
                'Apa produk paling laris bulan ini?',
                'Beri ide promo yang cocok untuk toko saya minggu ini.',
                'Bagaimana status pesanan online dan rating toko saat ini?',
            ],
        ]);
    }

    public function ask(Request $request, AiAssistantService $assistant): JsonResponse
    {
        $profile = $request->user()->profile()->firstOrFail();

        $data = $request->validate([
            'question' => ['required', 'string', 'min:3', 'max:500'],
        ], [], [
            'question' => 'pertanyaan',
        ]);

        return response()->json($assistant->answer($profile, $data['question']));
    }
}
