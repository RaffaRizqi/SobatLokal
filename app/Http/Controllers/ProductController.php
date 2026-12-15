<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    public function index(Request $request): Response
    {
        $profile = $request->user()->profile()->firstOrFail();

        $products = $profile->products()
            ->latest()
            ->paginate(12)
            ->through(fn (Product $product) => [
                'id' => $product->id,
                'name' => $product->name,
                'price' => (int) $product->price,
                'discount_price' => $product->discount_price ? (int) $product->discount_price : null,
                'final_price' => (int) $product->final_price,
                'is_promo' => (bool) $product->is_promo,
                'description' => $product->description,
                'image_url' => $product->image_url,
                'stock' => $product->stock,
                'sku' => $product->sku,
                'unit' => $product->unit,
            ]);

        return Inertia::render('Dashboard/Products/Index', [
            'profile' => [
                'id' => $profile->id,
                'slug' => $profile->slug,
                'shop_name' => $profile->shop_name,
                'is_open' => (bool) $profile->is_open,
                'storefront_url' => storefront_url($profile),
            ],
            'products' => $products,
        ]);
    }

    public function create(Request $request): Response
    {
        $profile = $request->user()->profile()->firstOrFail();

        return Inertia::render('Dashboard/Products/Form', [
            'profile' => [
                'id' => $profile->id,
                'slug' => $profile->slug,
                'shop_name' => $profile->shop_name,
                'is_open' => (bool) $profile->is_open,
                'category_label' => config('umkm.categories')[$profile->category]['label'] ?? 'Produk',
            ],
            'product' => null,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $profile = $request->user()->profile()->firstOrFail();
        $data = $this->validated($request);

        $data['image_path'] = $request->file('image')->store('products', 'public');
        $data['is_promo'] = $request->boolean('is_promo');

        $profile->products()->create($data);

        return redirect()->route('products.index')->with('status', 'Produk baru sudah tampil di etalase.');
    }

    public function edit(Request $request, Product $product): Response
    {
        $this->ensureOwned($request, $product);
        $profile = $request->user()->profile()->firstOrFail();

        return Inertia::render('Dashboard/Products/Form', [
            'profile' => [
                'id' => $profile->id,
                'slug' => $profile->slug,
                'shop_name' => $profile->shop_name,
                'is_open' => (bool) $profile->is_open,
                'category_label' => config('umkm.categories')[$profile->category]['label'] ?? 'Produk',
            ],
            'product' => [
                'id' => $product->id,
                'name' => $product->name,
                'price' => (int) $product->price,
                'discount_price' => $product->discount_price ? (int) $product->discount_price : null,
                'final_price' => (int) $product->final_price,
                'is_promo' => (bool) $product->is_promo,
                'description' => $product->description,
                'image_url' => $product->image_url,
                'stock' => $product->stock,
                'sku' => $product->sku,
                'unit' => $product->unit,
            ],
        ]);
    }

    public function update(Request $request, Product $product): RedirectResponse
    {
        $this->ensureOwned($request, $product);
        $data = $this->validated($request, $product);

        $data['is_promo'] = $request->boolean('is_promo');

        if ($request->hasFile('image')) {
            $this->deleteImage($product);
            $data['image_path'] = $request->file('image')->store('products', 'public');
        }

        $product->update($data);

        return redirect()->route('products.index')->with('status', 'Perubahan produk sudah disimpan.');
    }

    public function destroy(Request $request, Product $product): RedirectResponse
    {
        $this->ensureOwned($request, $product);

        $this->deleteImage($product);
        $product->delete();

        return redirect()->route('products.index')->with('status', 'Produk sudah dihapus dari etalase.');
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, ?Product $product = null): array
    {
        $isPromo = $request->boolean('is_promo');

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'price' => ['required', 'integer', 'min:500', 'max:100000000'],
            'discount_price' => $isPromo
                ? ['nullable', 'integer', 'min:100', 'lt:price']
                : ['nullable'],
            'description' => ['nullable', 'string', 'max:300'],
            'stock' => ['nullable', 'integer', 'min:0', 'max:1000000'],
            'sku' => [
                'nullable', 'string', 'max:64',
                Rule::unique('products', 'sku')
                    ->where(fn ($query) => $query->where('umkm_id', $request->user()->profile()->value('id')))
                    ->ignore($product?->id),
            ],
            'unit' => ['nullable', 'string', 'max:20'],
            'image' => [$product ? 'nullable' : 'required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ], [], [
            'name' => 'nama produk',
            'price' => 'harga normal',
            'discount_price' => 'harga promo',
            'stock' => 'stok',
            'sku' => 'kode SKU',
            'unit' => 'satuan',
            'image' => 'foto produk',
        ]);

        if ($isPromo && blank($data['discount_price'] ?? null)) {
            throw ValidationException::withMessages([
                'discount_price' => 'Isi harga promo supaya pembeli tahu potongannya.',
            ]);
        }

        if (! $isPromo) {
            $data['discount_price'] = null;
        }

        unset($data['image']);

        return $data;
    }

    private function ensureOwned(Request $request, Product $product): void
    {
        $profile = $request->user()->profile()->firstOrFail();
        abort_if($product->umkm_id !== $profile->id, 403);
    }

    private function deleteImage(Product $product): void
    {
        if ($product->image_path && ! str_starts_with(ltrim($product->image_path, '/'), 'images/')) {
            Storage::disk('public')->delete($product->image_path);
        }
    }
}
