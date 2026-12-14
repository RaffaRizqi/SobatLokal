@extends('layouts.storefront')

@section('body-class', 'bg-white text-ink pb-24 md:pb-0')

@php
    $accent = $umkm->accent_color;
    $categoryLabel = config('umkm.categories')[$umkm->category]['label'] ?? ucfirst($umkm->category);
    $promo = $umkm->promoProduct();
    $waLink = $umkm->waLink();
    $mapsLink = $umkm->mapsRouteUrl();
    $trackWa = route('storefront.track', ['umkm' => $umkm, 'type' => 'wa']);
    $trackMaps = route('storefront.track', ['umkm' => $umkm, 'type' => 'maps']);
    $rating = $umkm->averageRating();
@endphp

@section('content')
    <div style="--accent: {{ $accent }}">
        <header class="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
            <div class="section flex h-16 items-center justify-between gap-4">
                <a href="{{ route('home') }}" class="flex items-center gap-2.5">
                    <svg viewBox="0 0 36 36" class="h-8 w-8" aria-hidden="true">
                        <rect width="36" height="36" rx="11" fill="#C8452B" />
                        <path d="M10 15.2 11.5 10h13l1.5 5.2M11.5 15.2V26h13V15.2M15.2 26v-5.6h5.6V26" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                        <circle cx="27.3" cy="8.7" r="3.1" fill="#FACC15" stroke="#C8452B" stroke-width="1.6" />
                    </svg>
                    <span class="font-display text-base font-extrabold tracking-[-0.04em]">SobatLokal</span>
                </a>

                <nav class="hidden items-center gap-1 md:flex">
                    <a href="#produk" class="rounded-lg px-3 py-2 text-xs font-medium text-muted hover:bg-canvas hover:text-ink">Katalog</a>
                    @if ($umkm->posters->isNotEmpty())
                        <a href="#poster" class="rounded-lg px-3 py-2 text-xs font-medium text-muted hover:bg-canvas hover:text-ink">Poster</a>
                    @endif
                    <a href="#ulasan" class="rounded-lg px-3 py-2 text-xs font-medium text-muted hover:bg-canvas hover:text-ink">Ulasan</a>
                    <a href="#lokasi" class="rounded-lg px-3 py-2 text-xs font-medium text-muted hover:bg-canvas hover:text-ink">Lokasi</a>
                </nav>

                <div class="flex items-center gap-2" x-data="copyText">
                    <button type="button" @click="copy(@js(route('storefront', $umkm)))" class="hidden h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-[11px] font-medium text-muted hover:border-ink/25 hover:text-ink sm:flex">
                        <x-icon name="copy" class="h-3.5 w-3.5" />
                        <span x-text="copied ? 'Tersalin' : 'Bagikan'">Bagikan</span>
                    </button>
                    <a href="{{ route('home') }}" class="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-muted hover:border-ink/25 hover:text-ink" title="Kembali ke direktori">
                        <x-icon name="search" class="h-4 w-4" />
                    </a>
                </div>
            </div>
        </header>

        <div class="section pt-5">
            <a href="{{ route('home') }}#direktori" class="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted hover:text-ink">
                <x-icon name="arrow-left" class="h-3.5 w-3.5" />
                Semua UMKM
            </a>

            <div class="mt-5 grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-start lg:gap-14">
                <div>
                    <div class="flex flex-wrap items-center gap-2">
                        <span class="badge" style="background: {{ $accent }}14; color: {{ $accent }}">{{ $categoryLabel }}</span>
                        @if ($umkm->isNew())
                            <span class="badge badge-new">Baru terdaftar</span>
                        @endif
                        <span class="badge {{ $umkm->is_open ? 'badge-open' : 'badge-closed' }}">
                            <span class="h-1.5 w-1.5 rounded-full {{ $umkm->is_open ? 'bg-jade' : 'bg-red-600' }}"></span>
                            {{ $umkm->is_open ? 'Sedang buka' : 'Tutup sementara' }}
                        </span>
                    </div>

                    <h1 class="mt-4 font-display text-4xl font-extrabold leading-[1.03] tracking-[-0.04em] md:text-[3.4rem]">{{ $umkm->shop_name }}</h1>

                    @if ($umkm->description)
                        <p class="mt-4 max-w-xl text-sm leading-relaxed text-ink-soft md:text-base">{{ $umkm->description }}</p>
                    @else
                        <p class="mt-4 max-w-xl text-sm leading-relaxed text-muted">Etalase kecil yang dikelola langsung oleh pemiliknya. Silakan lihat katalog di bawah atau hubungi lewat WhatsApp.</p>
                    @endif

                    <div class="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
                        @if ($rating)
                            <span class="inline-flex items-center gap-1.5 font-medium text-ink">
                                <x-icon name="star" class="h-3.5 w-3.5 text-amber-500" />
                                {{ number_format($rating, 1, ',', '.') }}
                                <span class="font-normal text-muted">({{ $umkm->reviews->count() }} ulasan)</span>
                            </span>
                        @endif
                        @if ($umkm->address)
                            <span class="inline-flex items-center gap-1.5">
                                <x-icon name="map-pin" class="h-3.5 w-3.5" />
                                {{ $umkm->address }}
                            </span>
                        @endif
                        @if ($umkm->open_hours)
                            <span class="inline-flex items-center gap-1.5">
                                <x-icon name="clock" class="h-3.5 w-3.5" />
                                {{ $umkm->open_hours }}
                            </span>
                        @endif
                    </div>

                    <div class="mt-6 flex flex-wrap gap-3">
                        <a href="{{ $waLink }}" target="_blank" rel="noopener" data-track="{{ $trackWa }}" class="btn btn-wa">
                            <x-icon name="whatsapp" class="h-4 w-4" />
                            Pesan via WhatsApp
                        </a>
                        <a href="{{ $mapsLink }}" target="_blank" rel="noopener" data-track="{{ $trackMaps }}" class="btn btn-outline">
                            <x-icon name="navigation" class="h-4 w-4" />
                            Rute ke lokasi
                        </a>
                    </div>
                </div>

                <div class="relative">
                    <figure class="overflow-hidden rounded-2xl border border-line bg-canvas">
                        <img src="{{ $umkm->coverImage() ?? asset('images/seed/hero-warung.jpg') }}" alt="Produk andalan {{ $umkm->shop_name }}" class="aspect-[4/3] w-full object-cover">
                    </figure>
                    <div class="mt-3 flex items-center justify-between gap-4 rounded-xl border border-line px-4 py-3">
                        <div class="min-w-0">
                            <p class="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Dikelola langsung oleh</p>
                            <p class="mt-0.5 truncate text-xs font-semibold">{{ $umkm->user->name }}</p>
                        </div>
                        <span class="flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-jade">
                            <x-icon name="shield" class="h-3.5 w-3.5" />
                            Terverifikasi
                        </span>
                    </div>
                </div>
            </div>
        </div>

        @if ($promo)
            <div class="section mt-8">
                <div class="flex flex-col gap-4 rounded-2xl border px-5 py-4 sm:flex-row sm:items-center sm:justify-between" style="border-color: {{ $accent }}33; background: {{ $accent }}0F">
                    <div class="flex items-center gap-3.5">
                        <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white" style="background: {{ $accent }}">
                            <x-icon name="tag" class="h-4 w-4" />
                        </span>
                        <div>
                            <p class="text-[10px] font-semibold uppercase tracking-[0.14em]" style="color: {{ $accent }}">Lagi promo hari ini</p>
                            <p class="mt-0.5 text-sm font-semibold">
                                {{ $promo->name }} —
                                <span class="tabular-nums">{{ rupiah($promo->discount_price) }}</span>
                                <span class="ml-1 text-xs font-normal text-muted line-through tabular-nums">{{ rupiah($promo->price) }}</span>
                            </p>
                        </div>
                    </div>
                    <a href="{{ $promo->waLink() }}" target="_blank" rel="noopener" data-track="{{ $trackWa }}" class="btn btn-sm btn-dark shrink-0">
                        Pesan promo
                        <x-icon name="arrow-right" class="h-3.5 w-3.5" />
                    </a>
                </div>
            </div>
        @endif

        <section id="produk" class="section mt-14 scroll-mt-24">
            <div class="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Katalog</p>
                    <h2 class="mt-2 font-display text-2xl font-bold md:text-3xl">Yang bisa kamu pesan</h2>
                </div>
                <p class="text-xs text-muted">{{ $umkm->products->count() }} produk · harga sudah termasuk pajak bila ada.</p>
            </div>

            @if ($umkm->products->isEmpty())
                <div class="mt-6 rounded-2xl border border-dashed border-line-strong px-6 py-12 text-center">
                    <p class="text-sm font-semibold">Katalog masih disiapkan</p>
                    <p class="mt-1 text-xs text-muted">Hubungi pemilik lewat WhatsApp untuk menanyakan produk yang tersedia.</p>
                    <a href="{{ $waLink }}" target="_blank" rel="noopener" data-track="{{ $trackWa }}" class="btn btn-wa mt-4">Tanya lewat WhatsApp</a>
                </div>
            @else
                <div class="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6">
                    @foreach ($umkm->products as $product)
                        <article class="group overflow-hidden rounded-xl border border-line bg-white transition-colors hover:border-line-strong">
                            <div class="relative">
                                <img src="{{ $product->image_url }}" alt="{{ $product->name }}" class="aspect-square w-full object-cover" loading="lazy">
                                @if ($product->is_promo && $product->discount_price)
                                    <span class="absolute left-2.5 top-2.5 badge badge-promo shadow-sm">
                                        <x-icon name="tag" class="h-3 w-3" />
                                        -{{ round((1 - $product->discount_price / $product->price) * 100) }}%
                                    </span>
                                @endif
                            </div>
                            <div class="flex flex-col p-3.5">
                                <h3 class="text-sm font-semibold leading-snug">{{ $product->name }}</h3>
                                @if ($product->description)
                                    <p class="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted">{{ $product->description }}</p>
                                @endif
                                <div class="mt-2.5 flex items-baseline gap-2">
                                    <span class="text-sm font-bold tabular-nums">{{ rupiah($product->final_price) }}</span>
                                    @if ($product->is_promo && $product->discount_price)
                                        <span class="text-[11px] text-muted line-through tabular-nums">{{ rupiah($product->price) }}</span>
                                    @endif
                                </div>
                                <a href="{{ $product->waLink() }}" target="_blank" rel="noopener" data-track="{{ $trackWa }}" class="btn btn-wa btn-sm mt-3 w-full">
                                    <x-icon name="whatsapp" class="h-3.5 w-3.5" />
                                    Pesan
                                </a>
                            </div>
                        </article>
                    @endforeach
                </div>
            @endif
        </section>

        @if ($umkm->posters->isNotEmpty())
            <div class="section mt-16">
                @include('storefront._posters', ['umkm' => $umkm])
            </div>
        @endif

        <div class="section mt-16">
            @include('storefront._reviews', ['umkm' => $umkm, 'variant' => 'minimalis'])
        </div>

        <section id="lokasi" class="section mt-16 scroll-mt-24">
            <div class="grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10">
                <div class="overflow-hidden rounded-2xl border border-line bg-canvas">
                    <iframe
                        src="{{ $umkm->mapsEmbedSrc() }}"
                        class="h-[300px] w-full md:h-[360px]"
                        style="border:0"
                        loading="lazy"
                        referrerpolicy="no-referrer-when-downgrade"
                        title="Peta lokasi {{ $umkm->shop_name }}"
                    ></iframe>
                </div>
                <div class="flex flex-col justify-center rounded-2xl border border-line px-5 py-6">
                    <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Mampir langsung</p>
                    <h2 class="mt-2 font-display text-xl font-bold">Lokasi &amp; jam buka</h2>
                    <div class="mt-4 space-y-3 text-sm">
                        <p class="flex items-start gap-2.5">
                            <x-icon name="map-pin" class="mt-0.5 h-4 w-4 shrink-0 text-muted" />
                            <span>{{ $umkm->address ?: 'Alamat belum diisi. Hubungi pemilik lewat WhatsApp.' }}</span>
                        </p>
                        <p class="flex items-start gap-2.5">
                            <x-icon name="clock" class="mt-0.5 h-4 w-4 shrink-0 text-muted" />
                            <span>{{ $umkm->open_hours ?: 'Jam buka fleksibel' }} · {{ $umkm->is_open ? 'Sedang buka' : 'Tutup sementara' }}</span>
                        </p>
                    </div>
                    <div class="mt-5 flex flex-wrap gap-2.5">
                        <a href="{{ $mapsLink }}" target="_blank" rel="noopener" data-track="{{ $trackMaps }}" class="btn btn-dark btn-sm">
                            <x-icon name="navigation" class="h-3.5 w-3.5" />
                            Buka rute
                        </a>
                        <a href="{{ $waLink }}" target="_blank" rel="noopener" data-track="{{ $trackWa }}" class="btn btn-outline btn-sm">
                            <x-icon name="whatsapp" class="h-3.5 w-3.5" />
                            Tanya dulu
                        </a>
                    </div>
                </div>
            </div>
        </section>

        <footer class="mt-16 border-t border-line">
            <div class="section flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <p class="font-display text-sm font-bold">{{ $umkm->shop_name }}</p>
                    <p class="mt-1 text-[11px] text-muted">Etalase dikelola sendiri oleh pemilik usaha. Dibuat dengan SobatLokal.</p>
                </div>
                <a href="{{ route('home') }}" class="btn btn-outline btn-sm">Jelajah UMKM lain</a>
            </div>
        </footer>

        <div class="sticky-mobile">
            <div class="mx-auto flex max-w-lg items-center gap-2">
                <a href="{{ $mapsLink }}" target="_blank" rel="noopener" data-track="{{ $trackMaps }}" class="btn btn-outline flex-1">
                    <x-icon name="navigation" class="h-4 w-4" />
                    Rute
                </a>
                <a href="{{ $waLink }}" target="_blank" rel="noopener" data-track="{{ $trackWa }}" class="btn btn-wa flex-[1.5]">
                    <x-icon name="whatsapp" class="h-4 w-4" />
                    Pesan via WhatsApp
                </a>
            </div>
        </div>
    </div>
@endsection
