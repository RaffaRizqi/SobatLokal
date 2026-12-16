<?php

namespace App\Services;

use App\Models\Order;
use App\Models\SaleItem;
use App\Models\UmkmProfile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class AiAssistantService
{
    private ?string $key;

    private string $textModel;

    public function __construct()
    {
        $this->key = config('services.gemini.key');
        $this->textModel = config('services.gemini.text_model', 'gemini-3.5-flash-lite');
    }

    public function isConfigured(): bool
    {
        return filled($this->key);
    }

    /**
     * Jawab pertanyaan pemilik UMKM berdasarkan metrik toko secara langsung.
     *
     * @return array{reply: string, source: string, highlights: array<int, string>}
     */
    public function answer(UmkmProfile $profile, string $question): array
    {
        $metrics = $this->collectMetrics($profile);
        $defaultHighlights = $this->buildHighlights($metrics);

        if ($this->isConfigured()) {
            $gemini = $this->askGemini($metrics, $question);

            if ($gemini !== null) {
                return [
                    'reply' => $gemini['reply'],
                    'source' => 'gemini',
                    'highlights' => $gemini['highlights'] !== [] ? $gemini['highlights'] : $defaultHighlights,
                ];
            }
        }

        return [
            'reply' => $this->buildLocalReply($metrics, $question),
            'source' => 'local',
            'highlights' => $defaultHighlights,
        ];
    }

    /**
     * Kumpulkan metrik live untuk toko UMKM terkait.
     *
     * @return array<string, mixed>
     */
    public function collectMetrics(UmkmProfile $profile): array
    {
        $now = now();
        $sevenDaysAgo = $now->copy()->subDays(7);
        $thirtyDaysAgo = $now->copy()->subDays(30);

        $sales7d = $profile->sales()->where('sold_at', '>=', $sevenDaysAgo);
        $sales7dCount = (int) (clone $sales7d)->count();
        $sales7dRevenue = (int) (clone $sales7d)->sum('total');

        $sales30d = $profile->sales()->where('sold_at', '>=', $thirtyDaysAgo);
        $sales30dCount = (int) (clone $sales30d)->count();
        $sales30dRevenue = (int) (clone $sales30d)->sum('total');

        $lowStockProducts = $profile->products()
            ->whereNotNull('stock')
            ->where('stock', '<=', 5)
            ->orderBy('stock')
            ->orderBy('name')
            ->get(['id', 'name', 'stock', 'unit', 'price', 'discount_price', 'is_promo'])
            ->map(fn ($product) => [
                'id' => $product->id,
                'name' => $product->name,
                'stock' => (int) $product->stock,
                'unit' => $product->unit ?: 'pcs',
                'price' => (int) $product->final_price,
                'price_formatted' => rupiah($product->final_price),
            ])
            ->values()
            ->all();

        $topProducts = SaleItem::query()
            ->join('sales', 'sale_items.sale_id', '=', 'sales.id')
            ->where('sales.umkm_id', $profile->id)
            ->where('sales.sold_at', '>=', $thirtyDaysAgo)
            ->select(
                'sale_items.product_name',
                DB::raw('SUM(sale_items.quantity) as total_qty'),
                DB::raw('SUM(sale_items.line_total) as total_revenue'),
            )
            ->groupBy('sale_items.product_name')
            ->orderByDesc('total_qty')
            ->limit(5)
            ->get()
            ->map(fn ($row) => [
                'name' => $row->product_name,
                'qty' => (int) $row->total_qty,
                'revenue' => (int) $row->total_revenue,
            ])
            ->values()
            ->all();

        $onlineOrdersQuery = Order::query()->where('umkm_id', $profile->id);
        $onlineOrdersCount = (int) (clone $onlineOrdersQuery)->count();
        $onlineOrdersPending = (int) (clone $onlineOrdersQuery)
            ->whereIn('status', ['baru', 'diproses', 'siap'])
            ->count();

        $reviewsCount = (int) $profile->reviews()->count();
        $avgRatingRaw = $profile->reviews()->avg('rating');
        $averageRating = $avgRatingRaw !== null ? round((float) $avgRatingRaw, 1) : null;

        return [
            'shop_name' => $profile->shop_name,
            'category' => $profile->category,
            'category_label' => config("umkm.categories.{$profile->category}.label", ucfirst((string) $profile->category)),
            'is_open' => (bool) $profile->is_open,
            'open_hours' => $profile->open_hours,
            'product_count' => (int) $profile->products()->count(),
            'low_stock_products' => $lowStockProducts,
            'low_stock_count' => count($lowStockProducts),
            'sales_7d_count' => $sales7dCount,
            'sales_7d_revenue' => $sales7dRevenue,
            'sales_30d_count' => $sales30dCount,
            'sales_30d_revenue' => $sales30dRevenue,
            'top_products' => $topProducts,
            'online_orders_count' => $onlineOrdersCount,
            'online_orders_pending' => $onlineOrdersPending,
            'average_rating' => $averageRating,
            'reviews_count' => $reviewsCount,
        ];
    }

    /**
     * @param  array<string, mixed>  $metrics
     * @return array{reply: string, highlights: array<int, string>}|null
     */
    private function askGemini(array $metrics, string $question): ?array
    {
        $metricsContext = $this->formatMetricsForPrompt($metrics);

        $systemPrompt = <<<PROMPT
        Kamu adalah Asisten Bisnis SobatLokal yang membantu pelaku UMKM Indonesia mengambil keputusan harian.
        Gunakan bahasa Indonesia yang ramah, santai tapi profesional, memakai sapaan "kamu".
        Jawab hanya berdasarkan data toko yang diberikan di bawah ini. Jangan mengarang angka atau fakta di luar data.
        Jika ada data yang masih kosong (misalnya belum ada transaksi atau ulasan), sampaikan apa adanya dan beri saran langkah praktis yang relevan.
        Tulis isi reply dalam teks polos yang rapi tanpa tanda markdown seperti ** atau #.
        Kembalikan HANYA JSON valid dengan format:
        {"reply": "jawaban ringkas dan jelas maksimal 3 paragraf pendek", "highlights": ["poin kunci 1", "poin kunci 2", "poin kunci 3"]}
        PROMPT;

        $userPrompt = <<<PROMPT
        Data Live Toko:
        {$metricsContext}

        Pertanyaan Pemilik Toko:
        {$question}
        PROMPT;

        try {
            $response = gemini_http_client(45)
                ->post(
                    "https://generativelanguage.googleapis.com/v1beta/models/{$this->textModel}:generateContent?key={$this->key}",
                    [
                        'systemInstruction' => [
                            'parts' => [['text' => $systemPrompt]],
                        ],
                        'contents' => [
                            ['parts' => [['text' => $userPrompt]]],
                        ],
                        'generationConfig' => (object) [
                            'responseMimeType' => 'application/json',
                            'temperature' => 0.4,
                        ],
                    ],
                );

            if (! $response->successful()) {
                Log::warning('Gemini assistant request gagal', ['status' => $response->status()]);

                return null;
            }

            $text = gemini_extract_text($response->json());

            if (trim($text) === '') {
                return null;
            }

            $parsed = gemini_extract_json($text);

            if ($parsed && filled($parsed['reply'] ?? null)) {
                $highlights = collect($parsed['highlights'] ?? [])
                    ->filter(fn ($item) => is_string($item) && trim($item) !== '')
                    ->map(fn ($item) => trim($item))
                    ->take(4)
                    ->values()
                    ->all();

                return [
                    'reply' => trim((string) $parsed['reply']),
                    'highlights' => $highlights,
                ];
            }

            return [
                'reply' => trim($text),
                'highlights' => [],
            ];
        } catch (\Throwable $e) {
            Log::warning('Gemini assistant request error: '.$e->getMessage(), [
                'ca_bundle' => gemini_ca_bundle_path(),
            ]);

            return null;
        }
    }

    /**
     * @param  array<string, mixed>  $metrics
     */
    private function formatMetricsForPrompt(array $metrics): string
    {
        $statusText = $metrics['is_open'] ? 'Sedang Buka' : 'Tutup Sementara';
        $ratingText = $metrics['average_rating'] !== null
            ? "{$metrics['average_rating']}/5 ({$metrics['reviews_count']} ulasan)"
            : 'Belum ada ulasan';

        $lowStockText = $metrics['low_stock_products'] !== []
            ? collect($metrics['low_stock_products'])
                ->map(fn (array $p) => "{$p['name']} (sisa {$p['stock']} {$p['unit']})")
                ->implode(', ')
            : 'Tidak ada produk stok menipis';

        $topProductsText = $metrics['top_products'] !== []
            ? collect($metrics['top_products'])
                ->map(fn (array $p) => "{$p['name']} ({$p['qty']} terjual, ".rupiah($p['revenue']).')')
                ->implode(', ')
            : 'Belum ada data penjualan kasir 30 hari terakhir';

        return implode("\n", [
            "- Nama Toko: {$metrics['shop_name']}",
            "- Kategori: {$metrics['category_label']}",
            "- Status Toko: {$statusText}".($metrics['open_hours'] ? " (Jam buka: {$metrics['open_hours']})" : ''),
            "- Jumlah Produk Aktif: {$metrics['product_count']}",
            "- Produk Stok Menipis (<=5): {$lowStockText}",
            "- Penjualan Kasir 7 Hari Terakhir: {$metrics['sales_7d_count']} transaksi, omzet ".rupiah($metrics['sales_7d_revenue']),
            "- Penjualan Kasir 30 Hari Terakhir: {$metrics['sales_30d_count']} transaksi, omzet ".rupiah($metrics['sales_30d_revenue']),
            "- Produk Terlaris 30 Hari: {$topProductsText}",
            "- Pesanan Online: {$metrics['online_orders_count']} total ({$metrics['online_orders_pending']} perlu diproses/aktif)",
            "- Rating Pelanggan: {$ratingText}",
        ]);
    }

    /**
     * @param  array<string, mixed>  $metrics
     * @return array<int, string>
     */
    private function buildHighlights(array $metrics): array
    {
        $highlights = [
            'Omzet 7 hari: '.rupiah($metrics['sales_7d_revenue'])." ({$metrics['sales_7d_count']} transaksi)",
            'Produk terdaftar: '.$metrics['product_count'].($metrics['low_stock_count'] > 0 ? " • {$metrics['low_stock_count']} stok menipis" : ' • Stok aman'),
        ];

        if ($metrics['top_products'] !== []) {
            $top = $metrics['top_products'][0];
            $highlights[] = "Terlaris: {$top['name']} ({$top['qty']} terjual)";
        } elseif ($metrics['online_orders_pending'] > 0) {
            $highlights[] = "{$metrics['online_orders_pending']} pesanan online perlu diproses";
        } elseif ($metrics['average_rating'] !== null) {
            $highlights[] = "Rating {$metrics['average_rating']}/5 dari {$metrics['reviews_count']} ulasan";
        }

        return $highlights;
    }

    /**
     * Jawaban rule-based cerdas dalam bahasa Indonesia berbasis angka riil toko.
     *
     * @param  array<string, mixed>  $metrics
     */
    private function buildLocalReply(array $metrics, string $question): string
    {
        $q = Str::lower(trim($question));
        $shop = $metrics['shop_name'];
        $statusText = $metrics['is_open'] ? 'Sedang Buka' : 'Tutup Sementara';

        if (Str::contains($q, ['stok', 'habis', 'restok', 'restock', 'menipis', 'gudang', 'persediaan'])) {
            if ($metrics['low_stock_count'] === 0) {
                return "Stok produk di {$shop} saat ini terpantau aman — tidak ada produk yang stoknya di bawah atau sama dengan 5. Dari total {$metrics['product_count']} produk yang terdaftar, pastikan kamu tetap rutin mengecek produk terlaris agar tidak mendadak kosong saat jam ramai.";
            }

            $list = collect($metrics['low_stock_products'])
                ->take(5)
                ->map(fn (array $p) => "• {$p['name']} (sisa {$p['stock']} {$p['unit']})")
                ->implode("\n");

            return "Ada {$metrics['low_stock_count']} produk di {$shop} yang stoknya menipis (<= 5):\n{$list}\n\nSaran: segera prioritaskan restok item yang paling cepat berputar supaya penjualan kasir tidak terhambat.";
        }

        if (Str::contains($q, ['laris', 'terlaris', 'laku', 'favorit', 'unggulan', 'bestseller', 'best seller'])) {
            if ($metrics['top_products'] === []) {
                return "Belum ada catatan produk terlaris di kasir dalam 30 hari terakhir untuk {$shop}. Mulai catat transaksi harian lewat menu Kasir supaya kamu bisa melihat produk mana yang paling banyak dibeli pelanggan.";
            }

            $topList = collect($metrics['top_products'])
                ->take(3)
                ->map(fn (array $p, int $i) => ($i + 1).". {$p['name']} — {$p['qty']} terjual (".rupiah($p['revenue']).')')
                ->implode("\n");

            return "Ini produk paling laris di {$shop} selama 30 hari terakhir:\n{$topList}\n\nKamu bisa menonjolkan produk teratas ini di Poster Studio atau menjadikannya paket bundling untuk menaikkan nilai transaksi.";
        }

        if (Str::contains($q, ['omzet', 'penjualan', 'pemasukan', 'pendapatan', 'kasir', 'transaksi', 'uang', 'lapor'])) {
            $avg7d = $metrics['sales_7d_count'] > 0
                ? rupiah((int) round($metrics['sales_7d_revenue'] / $metrics['sales_7d_count']))
                : rupiah(0);

            $reply = "Ringkasan penjualan kasir {$shop}:\n"
                ."• 7 hari terakhir: {$metrics['sales_7d_count']} transaksi dengan total omzet ".rupiah($metrics['sales_7d_revenue'])." (rata-rata {$avg7d}/transaksi).\n"
                ."• 30 hari terakhir: {$metrics['sales_30d_count']} transaksi dengan total omzet ".rupiah($metrics['sales_30d_revenue']).'.';

            if ($metrics['sales_7d_count'] === 0) {
                $reply .= "\n\nBelum ada transaksi kasir tercatat minggu ini. Pastikan setiap penjualan di toko dicatat lewat menu Kasir agar laporan harianmu akurat.";
            }

            return $reply;
        }

        if (Str::contains($q, ['pesan', 'order', 'online', 'pembeli'])) {
            return "Untuk pesanan online {$shop}, total ada {$metrics['online_orders_count']} pesanan tercatat dan {$metrics['online_orders_pending']} di antaranya masih aktif/perlu diproses. Pastikan status toko ({$statusText}) selalu sesuai agar pembeli online tahu kapan toko siap melayani.";
        }

        if (Str::contains($q, ['rating', 'ulasan', 'review', 'bintang', 'komentar'])) {
            if ($metrics['average_rating'] === null) {
                return "{$shop} belum memiliki ulasan dari pembeli. Ajak pelanggan yang puas untuk memberi ulasan di halaman etalase kamu agar calon pembeli baru lebih percaya.";
            }

            return "Rating {$shop} saat ini {$metrics['average_rating']}/5 dari {$metrics['reviews_count']} ulasan pembeli. Pertahankan kualitas layanan dan balas ulasan pelanggan secara rutin untuk menjaga kepercayaan.";
        }

        if (Str::contains($q, ['promo', 'diskon', 'strategi', 'sepi', 'rame', 'ramai', 'marketing', 'promosi', 'saran'])) {
            $saran = [];

            if ($metrics['top_products'] !== []) {
                $top = $metrics['top_products'][0]['name'];
                $saran[] = "Buat poster promo di Poster Studio untuk produk andalanmu ({$top}) lalu bagikan ke status WhatsApp.";
            } else {
                $saran[] = 'Pilih 1–2 produk unggulan dan buat poster promo di Poster Studio untuk dibagikan ke WhatsApp dan Instagram.';
            }

            if ($metrics['low_stock_count'] > 0) {
                $saran[] = "Cek {$metrics['low_stock_count']} produk yang stoknya menipis sebelum mulai promosi agar stok siap saat pesanan naik.";
            }

            if (! $metrics['is_open']) {
                $saran[] = 'Status tokomu saat ini Tutup Sementara — aktifkan ke Sedang Buka saat operasional agar muncul di filter toko buka.';
            }

            return "Berikut saran praktis untuk meningkatkan penjualan {$shop} ({$metrics['category_label']}):\n• ".implode("\n• ", $saran);
        }

        $ratingSummary = $metrics['average_rating'] !== null
            ? "{$metrics['average_rating']}/5 ({$metrics['reviews_count']} ulasan)"
            : 'belum ada ulasan';

        $summary = "Halo! Ini ringkasan kondisi {$shop} ({$metrics['category_label']}) saat ini:\n"
            ."• Status toko: {$statusText} dengan {$metrics['product_count']} produk terdaftar.\n"
            ."• Kasir 7 hari terakhir: {$metrics['sales_7d_count']} transaksi, omzet ".rupiah($metrics['sales_7d_revenue']).".\n"
            ."• Pesanan online: {$metrics['online_orders_count']} total ({$metrics['online_orders_pending']} aktif) • Rating: {$ratingSummary}.";

        if ($metrics['low_stock_count'] > 0) {
            $summary .= "\n• Perhatian: ada {$metrics['low_stock_count']} produk dengan stok menipis (<= 5) yang perlu dicek.";
        }

        return $summary."\n\nKamu bisa tanyakan detail stok, produk terlaris, omzet, atau ide promo kapan saja.";
    }
}
