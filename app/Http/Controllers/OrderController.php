<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Product;
use App\Models\UmkmProfile;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    public function store(Request $request, UmkmProfile $umkm): JsonResponse
    {
        $data = $request->validate([
            'customer_name' => ['required', 'string', 'max:100'],
            'customer_phone' => ['required', 'string', 'max:25'],
            'delivery_type' => ['required', 'string', Rule::in(Order::DELIVERY_TYPES)],
            'delivery_address' => ['required_if:delivery_type,ojol', 'nullable', 'string', 'max:255'],
            'delivery_lat' => ['nullable', 'numeric', 'between:-90,90'],
            'delivery_lng' => ['nullable', 'numeric', 'between:-180,180'],
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1', 'max:30'],
            'items.*.product_id' => ['required', 'integer'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:50'],
        ], [], [
            'customer_name' => 'nama pemesan',
            'customer_phone' => 'nomor WhatsApp',
            'delivery_type' => 'metode pengambilan',
            'delivery_address' => 'alamat pengantaran',
            'delivery_lat' => 'koordinat lintang',
            'delivery_lng' => 'koordinat bujur',
            'notes' => 'catatan',
            'items' => 'daftar produk',
            'items.*.product_id' => 'produk',
            'items.*.quantity' => 'jumlah produk',
        ]);

        $order = DB::transaction(function () use ($request, $umkm, $data): Order {
            $productIds = collect($data['items'])
                ->pluck('product_id')
                ->map(fn ($id) => (int) $id)
                ->unique()
                ->values();

            // Ambil harga resmi langsung dari database untuk mencegah manipulasi harga di sisi klien.
            $products = Product::where('umkm_id', $umkm->id)
                ->whereIn('id', $productIds)
                ->get()
                ->keyBy('id');

            $subtotal = 0;
            $orderItems = [];

            foreach ($data['items'] as $item) {
                $product = $products->get((int) $item['product_id']);

                if (! $product) {
                    throw ValidationException::withMessages([
                        'items' => 'Sebagian produk tidak ditemukan atau bukan milik toko '.$umkm->shop_name.'.',
                    ]);
                }

                $quantity = (int) $item['quantity'];
                $unitPrice = (int) $product->final_price;
                $lineTotal = $unitPrice * $quantity;

                $subtotal += $lineTotal;
                $orderItems[] = [
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'unit_price' => $unitPrice,
                    'quantity' => $quantity,
                    'line_total' => $lineTotal,
                ];
            }

            $deliveryFee = $data['delivery_type'] === 'ojol' ? Order::OJOL_FLAT_FEE : 0;
            $total = $subtotal + $deliveryFee;

            $order = Order::create([
                'order_code' => $this->generateOrderCode(),
                'umkm_id' => $umkm->id,
                'user_id' => $request->user()?->id,
                'customer_name' => trim($data['customer_name']),
                'customer_phone' => trim($data['customer_phone']),
                'delivery_type' => $data['delivery_type'],
                'delivery_address' => $data['delivery_type'] === 'ojol'
                    ? trim((string) ($data['delivery_address'] ?? ''))
                    : null,
                'delivery_lat' => $data['delivery_lat'] ?? null,
                'delivery_lng' => $data['delivery_lng'] ?? null,
                'notes' => isset($data['notes']) ? trim((string) $data['notes']) : null,
                'subtotal' => $subtotal,
                'delivery_fee' => $deliveryFee,
                'total' => $total,
                'status' => 'baru',
            ]);

            $order->items()->createMany($orderItems);
            $umkm->increment('wa_clicks');

            return $order->load('items');
        });

        return response()->json([
            'order_code' => $order->order_code,
            'subtotal' => (int) $order->subtotal,
            'delivery_fee' => (int) $order->delivery_fee,
            'total' => (int) $order->total,
            'delivery_type' => $order->delivery_type,
            'status' => $order->status,
            'items' => $order->items->map(fn ($item) => [
                'product_id' => $item->product_id,
                'product_name' => $item->product_name,
                'unit_price' => (int) $item->unit_price,
                'quantity' => (int) $item->quantity,
                'line_total' => (int) $item->line_total,
            ])->values(),
        ], 201);
    }

    public function index(Request $request): Response
    {
        $umkm = $request->user()->profile()->firstOrFail();

        $statusFilter = $request->query('status');
        $activeStatus = is_string($statusFilter) && in_array($statusFilter, Order::STATUSES, true)
            ? $statusFilter
            : null;

        $orders = Order::where('umkm_id', $umkm->id)
            ->with('items')
            ->when($activeStatus !== null, fn ($query) => $query->where('status', $activeStatus))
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
                'delivery_lat' => $order->delivery_lat,
                'delivery_lng' => $order->delivery_lng,
                'notes' => $order->notes,
                'subtotal' => (int) $order->subtotal,
                'delivery_fee' => (int) $order->delivery_fee,
                'total' => (int) $order->total,
                'status' => $order->status,
                'created_at' => $order->created_at?->translatedFormat('j M Y, H:i'),
                'created_at_label' => $order->created_at?->translatedFormat('j M Y, H:i'),
                'items' => $order->items->map(fn ($item) => [
                    'id' => $item->id,
                    'product_id' => $item->product_id,
                    'product_name' => $item->product_name,
                    'unit_price' => (int) $item->unit_price,
                    'quantity' => (int) $item->quantity,
                    'line_total' => (int) $item->line_total,
                ])->values(),
            ]);

        $statusCounts = Order::where('umkm_id', $umkm->id)
            ->selectRaw('status, COUNT(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        $counts = collect(Order::STATUSES)->mapWithKeys(
            fn (string $status) => [$status => (int) ($statusCounts[$status] ?? 0)]
        );

        return Inertia::render('Dashboard/Orders', [
            'profile' => [
                'id' => $umkm->id,
                'slug' => $umkm->slug,
                'shop_name' => $umkm->shop_name,
                'is_open' => (bool) $umkm->is_open,
            ],
            'orders' => $orders,
            'selectedStatus' => $activeStatus,
            'counts' => $counts,
        ]);
    }

    public function updateStatus(Request $request, Order $order): RedirectResponse
    {
        $umkm = $request->user()->profile;
        abort_unless($umkm && $order->umkm_id === $umkm->id, 403);

        $data = $request->validate([
            'status' => ['required', 'string', Rule::in(Order::STATUSES)],
        ], [], [
            'status' => 'status pesanan',
        ]);

        $order->update(['status' => $data['status']]);

        return back()->with('status', 'Status pesanan '.$order->order_code.' sudah diperbarui.');
    }

    private function generateOrderCode(): string
    {
        $prefix = 'SL-'.now()->format('Ymd').'-';

        do {
            $code = $prefix.Str::upper(Str::random(4));
        } while (Order::where('order_code', $code)->exists());

        return $code;
    }
}
