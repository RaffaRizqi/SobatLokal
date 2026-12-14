@extends('layouts.dashboard')

@section('title', 'Produk & promo — SobatLokal')
@section('page', 'Produk & promo')

@section('content')
    <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
            <p class="eyebrow">Katalog</p>
            <h1 class="mt-2 font-display text-3xl font-extrabold tracking-[-0.035em]">Produk &amp; promo</h1>
            <p class="mt-2 max-w-xl text-sm text-muted">Tampilkan produk andalan dengan foto dan harga yang jelas. Promo aktif akan muncul lebih dulu di etalase.</p>
        </div>
        <a href="{{ route('products.create') }}" class="btn btn-primary shrink-0">
            <x-icon name="plus" class="h-4 w-4" />
            Tambah produk
        </a>
    </div>

    @if ($products->isEmpty())
        <div class="mt-7 rounded-2xl border border-dashed border-line-strong bg-white px-6 py-16 text-center">
            <span class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-canvas text-muted">
                <x-icon name="package" class="h-5 w-5" />
            </span>
            <h2 class="mt-4 font-display text-lg font-bold">Katalog masih kosong</h2>
            <p class="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-muted">Mulai dari satu produk andalan. Foto dari HP dengan cahaya cukup sudah lebih dari cukup.</p>
            <a href="{{ route('products.create') }}" class="btn btn-primary mt-5">Tambah produk pertama</a>
        </div>
    @else
        <div class="mt-7 overflow-hidden rounded-2xl border border-line bg-white">
            <div class="hidden grid-cols-[minmax(0,1.6fr)_minmax(0,0.9fr)_minmax(0,0.8fr)_auto] gap-4 border-b border-line bg-canvas/60 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted md:grid">
                <span>Produk</span>
                <span>Harga</span>
                <span>Status</span>
                <span class="text-right">Aksi</span>
            </div>

            <ul class="divide-y divide-line">
                @foreach ($products as $product)
                    @php $discount = $product->is_promo && $product->discount_price ? round((1 - $product->discount_price / $product->price) * 100) : null; @endphp
                    <li class="px-4 py-4 md:px-5">
                        <div class="flex items-center gap-4 md:grid md:grid-cols-[minmax(0,1.6fr)_minmax(0,0.9fr)_minmax(0,0.8fr)_auto] md:gap-4">
                            <div class="flex min-w-0 items-center gap-3">
                                <img src="{{ $product->image_url }}" alt="" class="h-14 w-14 shrink-0 rounded-xl border border-line object-cover" loading="lazy">
                                <div class="min-w-0">
                                    <p class="truncate text-sm font-semibold">{{ $product->name }}</p>
                                    <p class="mt-0.5 line-clamp-1 text-xs text-muted">{{ $product->description ?: 'Tanpa deskripsi' }}</p>
                                </div>
                            </div>

                            <div class="hidden md:block">
                                <p class="text-sm font-semibold tabular-nums">{{ rupiah($product->final_price) }}</p>
                                @if ($discount)
                                    <p class="text-[11px] text-muted line-through tabular-nums">{{ rupiah($product->price) }}</p>
                                @endif
                            </div>

                            <div class="hidden md:block">
                                @if ($discount)
                                    <span class="badge badge-promo">Promo · -{{ $discount }}%</span>
                                @else
                                    <span class="badge bg-canvas text-muted">Harga normal</span>
                                @endif
                            </div>

                            <div class="ml-auto flex shrink-0 items-center gap-2">
                                <a href="{{ route('storefront', $profile) }}#produk" target="_blank" rel="noopener" class="hidden h-9 w-9 items-center justify-center rounded-lg border border-line text-muted hover:border-ink/25 hover:text-ink sm:flex" title="Lihat di etalase">
                                    <x-icon name="eye" class="h-4 w-4" />
                                </a>
                                <a href="{{ route('products.edit', $product) }}" class="btn btn-outline btn-sm">
                                    <x-icon name="pencil" class="h-3.5 w-3.5" />
                                    Ubah
                                </a>
                            </div>
                        </div>

                        <div class="mt-2 flex items-center gap-3 text-xs md:hidden">
                            <span class="font-semibold tabular-nums">{{ rupiah($product->final_price) }}</span>
                            @if ($discount)
                                <span class="text-muted line-through tabular-nums">{{ rupiah($product->price) }}</span>
                                <span class="badge badge-promo">-{{ $discount }}%</span>
                            @endif
                        </div>
                    </li>
                @endforeach
            </ul>
        </div>

        @if ($products->hasPages())
            <div class="mt-6">{{ $products->links() }}</div>
        @endif
    @endif
@endsection
