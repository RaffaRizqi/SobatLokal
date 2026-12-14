@extends('layouts.storefront')

@section('body-class', 'bg-[#F4F5F7] text-[#0F172A] pb-24 md:pb-0')

@php
    $categoryLabel = config('umkm.categories')[$umkm->category]['label'] ?? ucfirst($umkm->category);
    $promo = $umkm->promoProduct();
    $waLink = $umkm->waLink();
    $mapsLink = $umkm->mapsRouteUrl();
    $trackWa = route('storefront.track', ['umkm' => $umkm, 'type' => 'wa']);
    $trackMaps = route('storefront.track', ['umkm' => $umkm, 'type' => 'maps']);
    $rating = $umkm->averageRating();
@endphp

@section('content')
    <div class="min-h-screen bg-[#F4F5F7]">
        <header class="sticky top-0 z-40 bg-[#0F172A]">
            <div class="section flex h-16 items-center justify-between gap-4">
                <a href="{{ route('home') }}" class="flex items-center gap-2.5">
                    <svg viewBox="0 0 36 36" class="h-8 w-8" aria-hidden="true">
                        <rect width="36" height="36" rx="8" fill="#0D9488" />
                        <path d="M10 15.2 11.5 10h13l1.5 5.2M11.5 15.2V26h13V15.2M15.2 26v-5.6h5.6V26" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                        <circle cx="27.3" cy="8.7" r="3.1" fill="#FACC15" stroke="#0D9488" stroke-width="1.6" />
                    </svg>
                    <span class="font-display text-base font-extrabold tracking-[-0.03em] text-white">SobatLokal</span>
                </a>

                <nav class="hidden items-center gap-6 md:flex">
                    <a href="#katalog" class="text-xs font-medium text-white/60 transition-colors hover:text-white">Katalog</a>
                    @if ($umkm->posters->isNotEmpty())
                        <a href="#poster" class="text-xs font-medium text-white/60 transition-colors hover:text-white">Poster</a>
                    @endif
                    <a href="#ulasan" class="text-xs font-medium text-white/60 transition-colors hover:text-white">Ulasan</a>
                    <a href="#lokasi" class="text-xs font-medium text-white/60 transition-colors hover:text-white">Lokasi</a>
                </nav>

                <div class="flex items-center gap-3">
                    <span class="hidden items-center gap-1.5 text-[11px] font-semibold text-white/70 sm:flex">
                        <span class="h-1.5 w-1.5 rounded-full {{ $umkm->is_open ? 'bg-[#FACC15]' : 'bg-red-400' }}"></span>
                        {{ $umkm->is_open ? 'Buka' : 'Tutup sementara' }}
                    </span>
                    <a href="{{ $waLink }}" target="_blank" rel="noopener" data-track="{{ $trackWa }}" class="btn btn-sm bg-[#0D9488] text-white hover:bg-[#0F766E]">
                        <x-icon name="whatsapp" class="h-3.5 w-3.5" />
                        Pesan
                    </a>
                </div>
            </div>
        </header>

        <section class="relative overflow-hidden bg-[#0F172A] text-white">
            <div class="absolute inset-x-0 bottom-0 h-px bg-white/10"></div>
            <div class="section relative pb-12 pt-8 md:pb-16 md:pt-10">
                <a href="{{ route('home') }}#direktori" class="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/45 hover:text-white">
                    <x-icon name="arrow-left" class="h-3.5 w-3.5" />
                    Direktori UMKM
                </a>

                <div class="mt-7 grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-14">
                    <div>
                        <div class="flex flex-wrap items-center gap-2">
                            <span class="rounded-sm bg-[#0D9488] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white">{{ $categoryLabel }}</span>
                            @if ($umkm->isNew())
                                <span class="rounded-sm border border-[#FACC15]/50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#FACC15]">Baru</span>
                            @endif
                            <span class="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/40">{{ $umkm->is_open ? 'Sedang buka' : 'Tutup sementara' }}</span>
                        </div>

                        <h1 class="mt-5 font-display text-[2.7rem] font-extrabold leading-[0.98] tracking-[-0.045em] sm:text-6xl">{{ $umkm->shop_name }}</h1>

                        <p class="mt-5 max-w-lg text-sm leading-relaxed text-white/60 md:text-base">
                            {{ $umkm->description ?: 'Produk lokal dengan karakter sendiri. Dikelola langsung oleh pemiliknya, tanpa perantara.' }}
                        </p>

                        <dl class="mt-7 grid max-w-lg grid-cols-3 divide-x divide-white/10 border-y border-white/10 py-4">
                            <div class="pr-4">
                                <dt class="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/40">Produk</dt>
                                <dd class="mt-1 font-display text-xl font-bold tabular-nums">{{ $umkm->products->count() }}</dd>
                            </div>
                            <div class="px-4">
                                <dt class="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/40">Rating</dt>
                                <dd class="mt-1 font-display text-xl font-bold tabular-nums">{{ $rating ? number_format($rating, 1, ',', '.') : '—' }}</dd>
                            </div>
                            <div class="pl-4">
                                <dt class="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/40">Jam buka</dt>
                                <dd class="mt-1 truncate text-xs font-semibold">{{ $umkm->open_hours ?: 'Fleksibel' }}</dd>
                            </div>
                        </dl>

                        <div class="mt-7 flex flex-wrap gap-3">
                            <a href="{{ $waLink }}" target="_blank" rel="noopener" data-track="{{ $trackWa }}" class="btn bg-[#0D9488] text-white hover:bg-[#0F766E]">
                                <x-icon name="whatsapp" class="h-4 w-4" />
                                Pesan via WhatsApp
                            </a>
                            <a href="{{ $mapsLink }}" target="_blank" rel="noopener" data-track="{{ $trackMaps }}" class="btn border border-white/20 text-white hover:bg-white/5">
                                <x-icon name="navigation" class="h-4 w-4" />
                                Rute lokasi
                            </a>
                        </div>
                    </div>

                    <div class="relative">
                        <div class="absolute -right-3 -top-3 hidden h-full w-full border border-[#FACC15]/40 sm:block" aria-hidden="true"></div>
                        <figure class="relative overflow-hidden border border-white/10 bg-[#111827] p-2">
                            <img src="{{ $umkm->coverImage() ?? asset('images/seed/hero-warung.jpg') }}" alt="Produk {{ $umkm->shop_name }}" class="aspect-[4/5] w-full object-cover sm:aspect-[4/3]">
                        </figure>
                        @if ($promo)
                            <div class="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3 bg-[#FACC15] px-4 py-2.5 text-[#0F172A]">
                                <div>
                                    <p class="text-[9px] font-bold uppercase tracking-[0.16em] text-black/55">Promo aktif</p>
                                    <p class="text-xs font-bold">{{ $promo->name }}</p>
                                </div>
                                <span class="font-display text-sm font-extrabold tabular-nums">{{ rupiah($promo->discount_price) }}</span>
                            </div>
                        @endif
                    </div>
                </div>
            </div>
        </section>

        @if ($promo)
            <div class="section mt-8">
                <div class="flex flex-col gap-4 border-l-4 border-[#0D9488] bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div class="flex items-center gap-4">
                        <span class="flex h-10 w-10 items-center justify-center rounded-sm bg-[#FACC15] text-[#0F172A]">
                            <x-icon name="zap" class="h-4 w-4" />
                        </span>
                        <div>
                            <p class="text-[9px] font-bold uppercase tracking-[0.16em] text-[#0D9488]">Penawaran minggu ini</p>
                            <p class="mt-0.5 text-sm font-bold">{{ $promo->name }} · <span class="tabular-nums">{{ rupiah($promo->discount_price) }}</span></p>
                        </div>
                    </div>
                    <a href="{{ $promo->waLink() }}" target="_blank" rel="noopener" data-track="{{ $trackWa }}" class="btn btn-sm bg-[#0F172A] text-white hover:bg-black">
                        Klaim promo
                        <x-icon name="arrow-right" class="h-3.5 w-3.5" />
                    </a>
                </div>
            </div>
        @endif

        <section id="katalog" class="section mt-14 scroll-mt-24">
            <div class="flex flex-col gap-3 border-b border-[#DDE1E7] pb-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p class="text-[10px] font-bold uppercase tracking-[0.2em] text-[#0D9488]">Katalog</p>
                    <h2 class="mt-2 font-display text-2xl font-extrabold tracking-[-0.03em] md:text-3xl">Pilih, lalu pesan langsung.</h2>
                </div>
                <p class="text-xs text-[#64748B]">{{ $umkm->products->count() }} produk · tanpa keranjang, langsung ke WhatsApp.</p>
            </div>

            @if ($umkm->products->isEmpty())
                <div class="mt-6 border border-dashed border-[#CBD5E1] bg-white px-6 py-12 text-center">
                    <p class="font-display text-base font-bold">Katalog belum diisi</p>
                    <p class="mt-1 text-sm text-[#64748B]">Hubungi pemilik untuk menanyakan stok terbaru.</p>
                    <a href="{{ $waLink }}" target="_blank" rel="noopener" data-track="{{ $trackWa }}" class="btn mt-4 bg-[#0D9488] text-white hover:bg-[#0F766E]">Tanya stok</a>
                </div>
            @else
                <div class="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    @foreach ($umkm->products as $product)
                        <article class="group flex flex-col bg-white transition-colors hover:bg-[#FBFCFD]">
                            <div class="relative overflow-hidden border border-[#E2E8F0]">
                                <img src="{{ $product->image_url }}" alt="{{ $product->name }}" class="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" loading="lazy">
                                @if ($product->is_promo && $product->discount_price)
                                    <span class="absolute left-0 top-0 bg-[#FACC15] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#0F172A]">-{{ round((1 - $product->discount_price / $product->price) * 100) }}%</span>
                                @endif
                            </div>
                            <div class="flex flex-1 flex-col border-x border-b border-[#E2E8F0] p-4">
                                <h3 class="font-display text-base font-bold leading-snug">{{ $product->name }}</h3>
                                @if ($product->description)
                                    <p class="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#64748B]">{{ $product->description }}</p>
                                @endif
                                <div class="mt-auto flex items-end justify-between gap-3 pt-4">
                                    <div>
                                        <p class="font-display text-base font-extrabold tabular-nums text-[#0D9488]">{{ rupiah($product->final_price) }}</p>
                                        @if ($product->is_promo && $product->discount_price)
                                            <p class="text-[10px] text-[#94A3B8] line-through tabular-nums">{{ rupiah($product->price) }}</p>
                                        @endif
                                    </div>
                                    <a href="{{ $product->waLink() }}" target="_blank" rel="noopener" data-track="{{ $trackWa }}" class="inline-flex items-center gap-1.5 border border-[#0F172A] px-3 py-2 text-[11px] font-bold uppercase tracking-[0.08em] text-[#0F172A] transition-colors hover:bg-[#0F172A] hover:text-white">
                                        Pesan
                                        <x-icon name="arrow-right" class="h-3 w-3" />
                                    </a>
                                </div>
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
            @include('storefront._reviews', ['umkm' => $umkm, 'variant' => 'modern'])
        </div>

        <section id="lokasi" class="section mt-16 scroll-mt-24">
            <div class="grid overflow-hidden bg-[#0F172A] lg:grid-cols-[0.85fr_1.15fr]">
                <div class="p-6 text-white md:p-8">
                    <p class="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FACC15]">Lokasi</p>
                    <h2 class="mt-2 font-display text-2xl font-extrabold tracking-[-0.03em]">Mampir atau minta diantar.</h2>
                    <div class="mt-5 space-y-3 text-sm text-white/60">
                        <p class="flex items-start gap-2.5">
                            <x-icon name="map-pin" class="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
                            {{ $umkm->address ?: 'Alamat belum diisi. Hubungi pemilik lewat WhatsApp.' }}
                        </p>
                        <p class="flex items-start gap-2.5">
                            <x-icon name="clock" class="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
                            {{ $umkm->open_hours ?: 'Jam fleksibel' }}
                        </p>
                    </div>
                    <div class="mt-6 flex flex-wrap gap-2.5">
                        <a href="{{ $mapsLink }}" target="_blank" rel="noopener" data-track="{{ $trackMaps }}" class="btn btn-sm bg-[#FACC15] text-[#0F172A] hover:bg-[#EAB308]">
                            <x-icon name="navigation" class="h-3.5 w-3.5" />
                            Buka rute
                        </a>
                        <button type="button" onclick="navigator.clipboard?.writeText(@js($umkm->address ?? ''))" class="btn btn-sm border border-white/20 text-white hover:bg-white/5">
                            <x-icon name="copy" class="h-3.5 w-3.5" />
                            Salin alamat
                        </button>
                    </div>
                </div>
                <div class="min-h-[300px]">
                    <iframe
                        src="{{ $umkm->mapsEmbedSrc() }}"
                        class="h-full min-h-[300px] w-full"
                        style="border:0"
                        loading="lazy"
                        referrerpolicy="no-referrer-when-downgrade"
                        title="Peta lokasi {{ $umkm->shop_name }}"
                    ></iframe>
                </div>
            </div>
        </section>

        <footer class="mt-16 border-t border-[#DDE1E7] bg-white">
            <div class="section flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <p class="font-display text-sm font-bold">{{ $umkm->shop_name }}</p>
                    <p class="mt-1 text-[11px] text-[#64748B]">Dikelola mandiri oleh {{ $umkm->user->name }} · dibuat dengan SobatLokal.</p>
                </div>
                <a href="{{ route('home') }}" class="btn btn-sm border border-[#CBD5E1] text-[#0F172A] hover:bg-[#F1F5F9]">Jelajah UMKM lain</a>
            </div>
        </footer>

        <div class="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0F172A] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 md:hidden">
            <div class="mx-auto flex max-w-lg items-center gap-2">
                <a href="{{ $mapsLink }}" target="_blank" rel="noopener" data-track="{{ $trackMaps }}" class="btn flex-1 border border-white/20 text-white hover:bg-white/5">
                    <x-icon name="navigation" class="h-4 w-4" />
                    Rute
                </a>
                <a href="{{ $waLink }}" target="_blank" rel="noopener" data-track="{{ $trackWa }}" class="btn flex-[1.5] bg-[#0D9488] text-white hover:bg-[#0F766E]">
                    <x-icon name="whatsapp" class="h-4 w-4" />
                    Pesan sekarang
                </a>
            </div>
        </div>
    </div>
@endsection
