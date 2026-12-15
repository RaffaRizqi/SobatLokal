<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Sale;
use App\Models\UmkmProfile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class SaleController extends Controller
{
    public function index(Request $request): Response
    {
        $profile = $this->profile($request);
        $date = $this->resolveDate($request->query('tanggal'));

        $sales = $profile->sales()
            ->withCount('items')
            ->whereBetween('sold_at', [$date->copy()->startOfDay(), $date->copy()->endOfDay()])
            ->orderByDesc('sold_at')
            ->get();

        $summary = $this->dailySummary($profile, $date);

        return Inertia::render('Dashboard/Kasir/Index', [
            'profile' => $this->profilePayload($profile),
            'products' => $profile->products()
                ->orderBy('name')
                ->get()
                ->map(fn (Product $product) => [
                    'id' => $product->id,
                    'name' => $product->name,
                    'price' => (int) $product->final_price,
                    'base_price' => (int) $product->price,
                    'is_promo' => (bool) $product->is_promo,
                    'image_url' => $product->image_url,
                    'stock' => $product->stock,
                    'sku' => $product->sku,
                    'unit' => $product->unit,
                ])
                ->values(),
            'sales' => $sales->map(fn (Sale $sale) => $this->serializeSale($sale))->values(),
            'summary' => $summary,
            'date' => $date->toDateString(),
            'isToday' => $date->isToday(),
            'paymentMethods' => collect(Sale::PAYMENT_LABELS)
                ->map(fn (string $label, string $value) => ['value' => $value, 'label' => $label])
                ->values(),
            'isKasirRole' => $request->user()->isKasir(),
            'canManageStore' => ! $request->user()->isKasir(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $profile = $this->profile($request);

        $data = $request->validate([
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'integer'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:999'],
            'discount' => ['nullable', 'integer', 'min:0', 'max:100000000'],
            'payment_method' => ['required', 'in:'.implode(',', Sale::PAYMENT_METHODS)],
            'paid_amount' => ['nullable', 'integer', 'min:0', 'max:1000000000'],
            'customer_name' => ['nullable', 'string', 'max:100'],
            'note' => ['nullable', 'string', 'max:255'],
        ], [], [
            'items' => 'daftar barang',
            'items.*.product_id' => 'produk',
            'items.*.quantity' => 'jumlah',
            'discount' => 'diskon',
            'payment_method' => 'metode pembayaran',
            'paid_amount' => 'nominal dibayar',
            'customer_name' => 'nama pembeli',
        ]);

        $grouped = collect($data['items'])
            ->groupBy('product_id')
            ->map(fn ($rows) => (int) collect($rows)->sum('quantity'))
            ->all();

        $sale = DB::transaction(function () use ($profile, $data, $grouped, $request) {
            $products = $profile->products()
                ->whereIn('id', array_keys($grouped))
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            if ($products->count() !== count($grouped)) {
                throw ValidationException::withMessages([
                    'items' => 'Ada produk yang tidak ditemukan di toko kamu.',
                ]);
            }

            $subtotal = 0;
            $lines = [];

            foreach ($grouped as $productId => $quantity) {
                $product = $products[$productId];
                $stock = $product->stock;

                if ($stock !== null && $quantity > $stock) {
                    throw ValidationException::withMessages([
                        'items' => "Stok {$product->name} tinggal {$stock}. Kurangi jumlahnya dulu.",
                    ]);
                }

                $unitPrice = (int) $product->final_price;
                $lineTotal = $unitPrice * $quantity;
                $subtotal += $lineTotal;

                $lines[] = [
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'unit_price' => $unitPrice,
                    'quantity' => $quantity,
                    'line_total' => $lineTotal,
                ];
            }

            $discount = min((int) ($data['discount'] ?? 0), $subtotal);
            $total = $subtotal - $discount;
            $method = $data['payment_method'];
            $paid = (int) ($data['paid_amount'] ?? 0);

            if ($method === 'cash') {
                if ($paid < $total) {
                    throw ValidationException::withMessages([
                        'paid_amount' => 'Uang diterima kurang dari total tagihan.',
                    ]);
                }
            } else {
                $paid = $total;
            }

            $change = max($paid - $total, 0);
            $soldAt = now();

            $sale = $profile->sales()->create([
                'cashier_id' => $request->user()->id,
                'sale_code' => $this->nextSaleCode($profile, $soldAt),
                'customer_name' => $data['customer_name'] ?? null,
                'payment_method' => $method,
                'subtotal' => $subtotal,
                'discount' => $discount,
                'total' => $total,
                'paid_amount' => $paid,
                'change_amount' => $change,
                'note' => $data['note'] ?? null,
                'sold_at' => $soldAt,
            ]);

            $sale->items()->createMany($lines);

            foreach ($products as $product) {
                if ($product->stock !== null) {
                    $product->decrement('stock', $grouped[$product->id]);
                }
            }

            return $sale;
        });

        return redirect()
            ->route('kasir.receipt', $sale)
            ->with('status', 'Transaksi tersimpan.');
    }

    public function receipt(Request $request, Sale $sale): Response
    {
        $this->ensureOwned($request, $sale);
        $sale->load('items', 'cashier');
        $profile = $this->profile($request);

        return Inertia::render('Dashboard/Kasir/Receipt', [
            'profile' => $this->profilePayload($profile),
            'sale' => [
                ...$this->serializeSale($sale),
                'items' => $sale->items->map(fn ($item) => [
                    'id' => $item->id,
                    'product_name' => $item->product_name,
                    'unit_price' => $item->unit_price,
                    'quantity' => $item->quantity,
                    'line_total' => $item->line_total,
                ])->values(),
                'cashier_name' => $sale->cashier?->name,
            ],
            'isKasirRole' => $request->user()->isKasir(),
            'canManageStore' => ! $request->user()->isKasir(),
        ]);
    }

    public function destroy(Request $request, Sale $sale): RedirectResponse
    {
        $this->ensureOwned($request, $sale);

        if (! $sale->sold_at?->isToday()) {
            return back()->with('error', 'Transaksi hanya bisa dibatalkan pada hari yang sama.');
        }

        DB::transaction(function () use ($sale) {
            $sale->load('items');

            foreach ($sale->items as $item) {
                if (! $item->product_id) {
                    continue;
                }

                $product = Product::query()->lockForUpdate()->find($item->product_id);

                if ($product && $product->stock !== null) {
                    $product->increment('stock', $item->quantity);
                }
            }

            $sale->delete();
        });

        return back()->with('status', 'Transaksi dibatalkan dan stok dikembalikan.');
    }

    /**
     * @return array<string, mixed>
     */
    private function dailySummary(UmkmProfile $profile, \Carbon\CarbonInterface $date): array
    {
        $sales = $profile->sales()
            ->whereBetween('sold_at', [$date->copy()->startOfDay(), $date->copy()->endOfDay()])
            ->get();

        $revenue = (int) $sales->sum('total');
        $count = $sales->count();

        $methods = $sales
            ->groupBy('payment_method')
            ->map(fn ($group, $method) => [
                'method' => $method,
                'label' => Sale::PAYMENT_LABELS[$method] ?? ucfirst($method),
                'count' => $group->count(),
                'total' => (int) $group->sum('total'),
            ])
            ->sortByDesc('total')
            ->values();

        $bestSellers = \App\Models\SaleItem::query()
            ->whereIn('sale_id', $sales->pluck('id'))
            ->selectRaw('product_name, SUM(quantity) as qty, SUM(line_total) as revenue')
            ->groupBy('product_name')
            ->orderByDesc('qty')
            ->limit(5)
            ->get()
            ->map(fn ($row) => [
                'name' => $row->product_name,
                'quantity' => (int) $row->qty,
                'revenue' => (int) $row->revenue,
            ]);

        return [
            'revenue' => $revenue,
            'transactions' => $count,
            'average' => $count > 0 ? (int) round($revenue / $count) : 0,
            'methods' => $methods,
            'best_sellers' => $bestSellers,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeSale(Sale $sale): array
    {
        return [
            'id' => $sale->id,
            'sale_code' => $sale->sale_code,
            'customer_name' => $sale->customer_name,
            'payment_method' => $sale->payment_method,
            'payment_label' => $sale->paymentLabel(),
            'subtotal' => $sale->subtotal,
            'discount' => $sale->discount,
            'total' => $sale->total,
            'paid_amount' => $sale->paid_amount,
            'change_amount' => $sale->change_amount,
            'note' => $sale->note,
            'sold_at_label' => $sale->sold_at?->locale('id')->translatedFormat('d M Y · H:i'),
            'sold_time' => $sale->sold_at?->format('H:i'),
            'items_count' => (int) ($sale->items_count ?? $sale->items->count()),
            'can_void' => (bool) $sale->sold_at?->isToday(),
        ];
    }

    private function nextSaleCode(UmkmProfile $profile, \Carbon\CarbonInterface $soldAt): string
    {
        $prefix = 'KSR-'.$soldAt->format('Ymd').'-';

        $sequence = $profile->sales()
            ->where('sale_code', 'like', $prefix.'%')
            ->count() + 1;

        do {
            $code = $prefix.str_pad((string) $sequence, 4, '0', STR_PAD_LEFT);
            $sequence++;

            $exists = $profile->sales()->where('sale_code', $code)->exists();
        } while ($exists);

        return $code;
    }

    private function resolveDate(mixed $value): \Carbon\Carbon
    {
        if (is_string($value) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $value) === 1) {
            $parsed = \Carbon\Carbon::createFromFormat('Y-m-d', $value, config('app.timezone'));

            if ($parsed) {
                return $parsed;
            }
        }

        return now();
    }

    private function profile(Request $request): UmkmProfile
    {
        $profile = $request->user()?->operatedProfile();
        abort_if(! $profile, 403, 'Akun kamu belum terhubung ke toko UMKM.');

        return $profile;
    }

    /**
     * @return array<string, mixed>
     */
    private function profilePayload(UmkmProfile $profile): array
    {
        return [
            'id' => $profile->id,
            'slug' => $profile->slug,
            'shop_name' => $profile->shop_name,
            'address' => $profile->address,
            'wa_number' => $profile->wa_number,
            'is_open' => (bool) $profile->is_open,
            'logo_url' => $profile->logoUrl(),
            'qris_url' => $profile->qrisUrl(),
            'storefront_url' => storefront_url($profile),
        ];
    }

    private function ensureOwned(Request $request, Sale $sale): void
    {
        $profile = $this->profile($request);
        abort_if($sale->umkm_id !== $profile->id, 403);
    }
}
