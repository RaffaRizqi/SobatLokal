<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;

class ProductController extends Controller
{
    public function index(Request $request): View
    {
        $profile = $request->user()->profile()->firstOrFail();

        return view('dashboard.products.index', [
            'profile' => $profile,
            'products' => $profile->products()->latest()->paginate(12),
        ]);
    }

    public function create(Request $request): View
    {
        return view('dashboard.products.create', [
            'profile' => $request->user()->profile()->firstOrFail(),
            'product' => new Product,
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

    public function edit(Request $request, Product $product): View
    {
        $this->ensureOwned($request, $product);

        return view('dashboard.products.edit', [
            'profile' => $request->user()->profile()->firstOrFail(),
            'product' => $product,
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
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'price' => ['required', 'integer', 'min:500', 'max:100000000'],
            'discount_price' => ['nullable', 'integer', 'min:100', 'lt:price'],
            'description' => ['nullable', 'string', 'max:300'],
            'image' => [$product ? 'nullable' : 'required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ], [], [
            'name' => 'nama produk',
            'price' => 'harga normal',
            'discount_price' => 'harga promo',
            'image' => 'foto produk',
        ]);

        if ($request->boolean('is_promo') && blank($data['discount_price'] ?? null)) {
            throw ValidationException::withMessages([
                'discount_price' => 'Isi harga promo supaya pembeli tahu potongannya.',
            ]);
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
        if ($product->image_path && ! str_starts_with($product->image_path, 'images/')) {
            Storage::disk('public')->delete($product->image_path);
        }
    }
}
