@php
    $editing = $product->exists;
    $discountValue = old('discount_price', $product->discount_price);
@endphp

<form action="{{ $action }}" method="POST" enctype="multipart/form-data" class="mt-7 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
    @csrf
    @if ($editing)
        @method('PUT')
    @endif

    <div class="space-y-5">
        <div class="card p-5">
            <div class="flex items-center justify-between">
                <div>
                    <h2 class="font-display text-base font-bold">Foto produk</h2>
                    <p class="mt-0.5 text-xs text-muted">JPG, PNG, atau WEBP. Maksimal 5 MB.</p>
                </div>
                <span class="badge bg-canvas text-muted">Wajib</span>
            </div>

            <div x-data="imagePreview(@js($product->image_url))" class="mt-4">
                <label for="image" class="group relative block cursor-pointer overflow-hidden rounded-xl border border-dashed border-line-strong bg-canvas/60 transition hover:border-brand/40">
                    <input id="image" name="image" type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" @change="onChange" {{ $editing ? '' : 'required' }}>
                    <div class="aspect-[16/9] w-full">
                        <img x-show="preview" x-cloak :src="preview" alt="Pratinjau foto produk" class="h-full w-full object-cover">
                        <div x-show="!preview" class="flex h-full flex-col items-center justify-center gap-2 px-6 py-10 text-center">
                            <span class="flex h-11 w-11 items-center justify-center rounded-full bg-white text-muted shadow-sm">
                                <x-icon name="camera" class="h-5 w-5" />
                            </span>
                            <p class="text-sm font-semibold">Pilih foto produk</p>
                            <p class="text-xs text-muted">Ambil dari kamera HP atau pilih dari galeri.</p>
                        </div>
                    </div>
                    <span class="absolute right-3 top-3 rounded-lg bg-white/95 px-2.5 py-1.5 text-[11px] font-semibold shadow-sm">Ganti foto</span>
                </label>
                @error('image')
                    <p class="mt-2 text-xs font-medium text-red-600">{{ $message }}</p>
                @enderror
            </div>
        </div>

        <div class="card p-5">
            <h2 class="font-display text-base font-bold">Informasi produk</h2>

            <div class="mt-4 space-y-4">
                <div>
                    <label for="name" class="label">Nama produk</label>
                    <input id="name" name="name" type="text" value="{{ old('name', $product->name) }}" required maxlength="120" class="field @error('name') field-error @enderror" placeholder="Contoh: Es Kopi Susu Gula Aren">
                    @error('name')<p class="mt-1.5 text-xs font-medium text-red-600">{{ $message }}</p>@enderror
                </div>

                <div class="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label for="price" class="label">Harga normal</label>
                        <div class="relative">
                            <span class="absolute inset-y-0 left-3.5 flex items-center text-sm text-muted">Rp</span>
                            <input id="price" name="price" type="number" inputmode="numeric" min="500" step="500" value="{{ old('price', $product->price) }}" required class="field pl-9 tabular-nums @error('price') field-error @enderror" placeholder="18000">
                        </div>
                        @error('price')<p class="mt-1.5 text-xs font-medium text-red-600">{{ $message }}</p>@enderror
                    </div>

                    <div x-data="{ promo: {{ old('is_promo', $product->is_promo) ? 'true' : 'false' }} }">
                        <span class="label">Harga promo</span>
                        <label class="flex items-center gap-2.5 rounded-xl border border-line px-3.5 py-2.5 text-sm">
                            <input type="checkbox" name="is_promo" value="1" x-model="promo" @checked(old('is_promo', $product->is_promo)) class="h-4 w-4 rounded border-line-strong text-brand focus:ring-brand/20">
                            Sedang promo
                        </label>
                        <div x-show="promo" x-cloak class="mt-3">
                            <div class="relative">
                                <span class="absolute inset-y-0 left-3.5 flex items-center text-sm text-muted">Rp</span>
                                <input name="discount_price" type="number" inputmode="numeric" min="100" step="500" value="{{ $discountValue }}" class="field pl-9 tabular-nums @error('discount_price') field-error @enderror" placeholder="12000">
                            </div>
                            @error('discount_price')<p class="mt-1.5 text-xs font-medium text-red-600">{{ $message }}</p>@enderror
                            <p class="hint">Harga promo harus lebih murah dari harga normal.</p>
                        </div>
                    </div>
                </div>

                <div>
                    <label for="description" class="label">Deskripsi singkat</label>
                    <textarea id="description" name="description" rows="3" maxlength="300" class="field resize-none @error('description') field-error @enderror" placeholder="Bahan, porsi, atau keunggulan singkat produk.">{{ old('description', $product->description) }}</textarea>
                    @error('description')<p class="mt-1.5 text-xs font-medium text-red-600">{{ $message }}</p>@enderror
                </div>
            </div>
        </div>
    </div>

    <div class="space-y-5">
        <div class="card p-5">
            <h2 class="font-display text-base font-bold">Pratinjau di etalase</h2>
            <p class="mt-0.5 text-xs text-muted">Begini kira-kira produk ini tampil untuk pembeli.</p>

            <div class="mt-4 overflow-hidden rounded-xl border border-line">
                <img src="{{ $product->image_url ?? asset('images/seed/hero-warung.jpg') }}" alt="" class="aspect-[4/3] w-full object-cover">
                <div class="p-3.5">
                    <p class="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">{{ config('umkm.categories')[$profile->category]['label'] ?? 'Produk' }}</p>
                    <p class="mt-1 text-sm font-semibold">{{ $product->name ?: 'Nama produk kamu' }}</p>
                    <div class="mt-2 flex items-baseline gap-2">
                        <span class="text-sm font-bold tabular-nums">{{ rupiah($product->final_price ?: 0) }}</span>
                        @if ($product->is_promo && $product->discount_price)
                            <span class="text-[11px] text-muted line-through tabular-nums">{{ rupiah($product->price) }}</span>
                        @endif
                    </div>
                    <div class="mt-3 flex gap-2">
                        <span class="btn btn-wa btn-sm flex-1 !min-h-8">
                            <x-icon name="whatsapp" class="h-3.5 w-3.5" />
                            Pesan
                        </span>
                    </div>
                </div>
            </div>
            <p class="mt-3 text-[11px] leading-relaxed text-muted">Tampilan asli mengikuti tema etalase yang kamu pilih di Pengaturan toko.</p>
        </div>

        <div class="flex flex-col gap-2">
            <button type="submit" class="btn btn-primary w-full">{{ $submitLabel }}</button>
            <a href="{{ route('products.index') }}" class="btn btn-ghost w-full">Batal dan kembali</a>
        </div>
    </div>
</form>
