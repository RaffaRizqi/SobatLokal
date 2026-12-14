@extends('layouts.storefront')

@section('body-class', 'bg-[#FFFBF5] text-[#111827] pb-24 md:pb-0')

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
    <div class="min-h-screen bg-[#FFFBF5]">
        <header class="sticky top-0 z-40 border-b border-[#F1E4D4] bg-[#FFFBF5]/95 backdrop-blur">
            <div class="section flex h-[68px] items-center justify-between gap-4">
                <a href="{{ route('home') }}" class="flex items-center gap-2.5">
                    <svg viewBox="0 0 36 36" class="h-9 w-9" aria-hidden="true">
                        <rect width="36" height="36" rx="11" fill="#C8452B" />
                        <path d="M10 15.2 11.5 10h13l1.5 5.2M11.5 15.2V26h13V15.2M15.2 26v-5.6h5.6V26" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                        <circle cx="27.3" cy="8.7" r="3.1" fill="#FACC15" stroke="#C8452B" stroke-width="1.6" />
                    </svg>
                    <span class="font-display text-lg font-extrabold tracking-[-0.04em]">SobatLokal</span>
                </a>

                <nav class="hidden items-center gap-1 md:flex">
                    <a href="#menu" class="rounded-lg px-3 py-2 text-xs font-semibold text-[#6B5E4E] hover:bg-white hover:text-[#111827]">Menu</a>
                    @if ($umkm->posters->isNotEmpty())
                        <a href="#poster" class="rounded-lg px-3 py-2 text-xs font-semibold text-[#6B5E4E] hover:bg-white hover:text-[#111827]">Poster</a>
                    @endif
                    <a href="#ulasan" class="rounded-lg px-3 py-2 text-xs font-semibold text-[#6B5E4E] hover:bg-white hover:text-[#111827]">Ulasan</a>
                    <a href="#lokasi" class="rounded-lg px-3 py-2 text-xs font-semibold text-[#6B5E4E] hover:bg-white hover:text-[#111827]">Lokasi</a>
                </nav>

                <div class="flex items-center gap-2">
                    <span class="hidden badge {{ $umkm->is_open ? 'bg-[#0F766E] text-white' : 'bg-red-100 text-red-700' }} sm:inline-flex">
                        <span class="h-1.5 w-1.5 rounded-full {{ $umkm->is_open ? 'bg-white' : 'bg-red-600' }}"></span>
                        {{ $umkm->is_open ? 'Buka sekarang' : 'Tutup sementara' }}
                    </span>
                    <a href="{{ $waLink }}" target="_blank" rel="noopener" data-track="{{ $trackWa }}" class="btn btn-wa btn-sm">
                        <x-icon name="whatsapp" class="h-3.5 w-3.5" />
                        Pesan
                    </a>
                </div>
            </div>
        </header>

        <div class="section pt-6">
            <a href="{{ route('home') }}#direktori" class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#6B5E4E] hover:text-[#111827]">
                <x-icon name="arrow-left" class="h-3.5 w-3.5" />
                Kembali ke direktori
            </a>

            <div class="mt-4 overflow-hidden rounded-[2rem] border border-[#F1E4D4] bg-white p-4 shadow-soft md:p-7">
                <div class="grid gap-7 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-10">
                    <div class="order-2 lg:order-1">
                        <div class="flex flex-wrap items-center gap-2">
                            <span class="badge bg-[#FEF3C7] text-[#B45309]">
                                <x-icon name="bowl" class="h-3 w-3" />
                                {{ $categoryLabel }}
                            </span>
                            @if ($umkm->isNew())
                                <span class="badge bg-[#111827] text-white">Baru buka</span>
                            @endif
                        </div>

                        <h1 class="mt-4 font-display text-4xl font-extrabold leading-[1.05] tracking-[-0.04em] sm:text-5xl">{{ $umkm->shop_name }}</h1>

                        <p class="mt-4 max-w-lg text-sm leading-relaxed text-[#5C5245] md:text-base">
                            {{ $umkm->description ?: 'Masakan rumahan yang dibuat fresh setiap hari. Mampir langsung atau pesan lewat WhatsApp, bisa diantar sekitar.' }}
                        </p>

                        <div class="mt-5 flex flex-wrap gap-2.5">
                            @if ($rating)
                                <span class="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3 py-1.5 text-xs font-semibold text-[#92400E]">
                                    <x-icon name="star" class="h-3.5 w-3.5" />
                                    {{ number_format($rating, 1, ',', '.') }} · {{ $umkm->reviews->count() }} ulasan
                                </span>
                            @endif
                            <span class="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7ED] px-3 py-1.5 text-xs font-medium text-[#9A3412]">
                                <x-icon name="clock" class="h-3.5 w-3.5" />
                                {{ $umkm->open_hours ?: 'Jam fleksibel' }}
                            </span>
                        </div>

                        <div class="mt-6 flex flex-col gap-2.5 sm:flex-row">
                            <a href="{{ $waLink }}" target="_blank" rel="noopener" data-track="{{ $trackWa }}" class="btn btn-wa flex-1 !min-h-12">
                                <x-icon name="whatsapp" class="h-5 w-5" />
                                Pesan sekarang
                            </a>
                            <a href="{{ $mapsLink }}" target="_blank" rel="noopener" data-track="{{ $trackMaps }}" class="btn btn-outline flex-1 !min-h-12 !border-[#F1E4D4] !bg-[#FFFBF5] hover:!border-[#111827]/30">
                                <x-icon name="navigation" class="h-4 w-4" />
                                Lihat rute
                            </a>
                        </div>

                        @if ($umkm->address)
                            <p class="mt-4 flex items-start gap-2 text-xs leading-relaxed text-[#6B5E4E]">
                                <x-icon name="map-pin" class="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                {{ $umkm->address }}
                            </p>
                        @endif
                    </div>

                    <div class="relative order-1 lg:order-2">
                        <figure class="overflow-hidden rounded-[1.5rem] border border-[#F1E4D4] bg-[#FFFBF5]">
                            <img src="{{ $umkm->coverImage() ?? asset('images/seed/hero-warung.jpg') }}" alt="Sajian dari {{ $umkm->shop_name }}" class="aspect-[4/3] w-full object-cover">
                        </figure>
                        @if ($promo)
                            <div class="absolute -bottom-3 left-4 flex items-center gap-3 rounded-2xl bg-[#FFD60A] px-4 py-2.5 shadow-lift sm:left-6">
                                <span class="font-display text-sm font-extrabold leading-none">PROMO</span>
                                <span class="h-6 w-px bg-black/15"></span>
                                <div>
                                    <p class="text-[10px] font-semibold uppercase tracking-[0.1em] text-black/55">{{ $promo->name }}</p>
                                    <p class="text-sm font-bold leading-tight tabular-nums">{{ rupiah($promo->discount_price) }} <span class="text-[10px] font-medium text-black/45 line-through">{{ rupiah($promo->price) }}</span></p>
                                </div>
                            </div>
                        @endif
                    </div>
                </div>
            </div>
        </div>

        @if ($promo)
            <div class="section mt-8">
                <div class="flex flex-col gap-4 rounded-2xl bg-[#FFD60A] px-5 py-4 sm:flex-row sm:items-center sm:justify-between md:px-6">
                    <div class="flex items-center gap-4">
                        <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#111827] text-[#FFD60A]">
                            <x-icon name="zap" class="h-5 w-5" />
                        </span>
                        <div>
                            <p class="text-[10px] font-bold uppercase tracking-[0.14em] text-black/60">Hari ini lebih hemat</p>
                            <p class="mt-0.5 font-display text-base font-extrabold text-[#111827]">{{ $promo->name }} · {{ rupiah($promo->discount_price) }}</p>
                        </div>
                    </div>
                    <a href="{{ $promo->waLink() }}" target="_blank" rel="noopener" data-track="{{ $trackWa }}" class="btn btn-sm shrink-0 !bg-[#111827] !text-white hover:!bg-black">
                        Ambil promo ini
                        <x-icon name="arrow-right" class="h-3.5 w-3.5" />
                    </a>
                </div>
            </div>
        @endif

        <section id="menu" class="section mt-14 scroll-mt-24">
            <div class="flex items-end justify-between gap-4 border-b border-dashed border-[#E3D4C1] pb-4">
                <div>
                    <p class="text-[11px] font-bold uppercase tracking-[0.18em] text-[#B45309]">Pilihan hari ini</p>
                    <h2 class="mt-1.5 font-display text-2xl font-extrabold md:text-3xl">Menu &amp; harga</h2>
                </div>
                <p class="hidden text-xs text-[#6B5E4E] sm:block">{{ $umkm->products->count() }} pilihan siap dipesan</p>
            </div>

            @if ($umkm->products->isEmpty())
                <div class="mt-6 rounded-3xl border border-dashed border-[#E3D4C1] bg-white px-6 py-12 text-center">
                    <p class="font-display text-lg font-bold">Menu sedang dimasak ulang</p>
                    <p class="mt-1 text-sm text-[#6B5E4E]">Hubungi pemilik untuk menanyakan pilihan yang tersedia hari ini.</p>
                    <a href="{{ $waLink }}" target="_blank" rel="noopener" data-track="{{ $trackWa }}" class="btn btn-wa mt-4">Tanya via WhatsApp</a>
                </div>
            @else
                <div class="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    @foreach ($umkm->products as $product)
                        <article class="group overflow-hidden rounded-[1.4rem] border border-[#F1E4D4] bg-white transition-shadow hover:shadow-soft">
                            <div class="relative p-2.5">
                                <img src="{{ $product->image_url }}" alt="{{ $product->name }}" class="aspect-[4/3] w-full rounded-[1rem] object-cover" loading="lazy">
                                @if ($product->is_promo && $product->discount_price)
                                    <span class="absolute left-4 top-4 badge bg-[#FFD60A] text-[#111827] shadow-sm">
                                        Hemat {{ round((1 - $product->discount_price / $product->price) * 100) }}%
                                    </span>
                                @endif
                            </div>
                            <div class="px-4 pb-4 pt-1">
                                <h3 class="font-display text-base font-bold leading-snug">{{ $product->name }}</h3>
                                @if ($product->description)
                                    <p class="mt-1 line-clamp-2 text-xs leading-relaxed text-[#6B5E4E]">{{ $product->description }}</p>
                                @endif
                                <div class="mt-3 flex items-end justify-between gap-3">
                                    <div>
                                        <p class="font-display text-lg font-extrabold tabular-nums text-[#B45309]">{{ rupiah($product->final_price) }}</p>
                                        @if ($product->is_promo && $product->discount_price)
                                            <p class="text-[11px] text-[#9A8B78] line-through tabular-nums">{{ rupiah($product->price) }}</p>
                                        @endif
                                    </div>
                                    <a href="{{ $product->waLink() }}" target="_blank" rel="noopener" data-track="{{ $trackWa }}" class="flex h-10 w-10 items-center justify-center rounded-full bg-[#0F766E] text-white transition-transform group-hover:scale-105" title="Pesan {{ $product->name }} lewat WhatsApp">
                                        <x-icon name="whatsapp" class="h-4 w-4" />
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
            @include('storefront._reviews', ['umkm' => $umkm, 'variant' => 'hangat'])
        </div>

        <section id="lokasi" class="section mt-16 scroll-mt-24">
            <div class="overflow-hidden rounded-[1.6rem] border border-[#F1E4D4] bg-white">
                <div class="grid lg:grid-cols-[1fr_0.8fr]">
                    <iframe
                        src="{{ $umkm->mapsEmbedSrc() }}"
                        class="h-[300px] w-full lg:h-full lg:min-h-[340px]"
                        style="border:0"
                        loading="lazy"
                        referrerpolicy="no-referrer-when-downgrade"
                        title="Peta lokasi {{ $umkm->shop_name }}"
                    ></iframe>
                    <div class="p-6 md:p-8">
                        <p class="text-[11px] font-bold uppercase tracking-[0.18em] text-[#B45309]">Mampir yuk</p>
                        <h2 class="mt-2 font-display text-2xl font-extrabold">Lokasi &amp; jam buka</h2>
                        <div class="mt-4 space-y-3 text-sm text-[#5C5245]">
                            <p class="flex items-start gap-2.5">
                                <x-icon name="map-pin" class="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                                {{ $umkm->address ?: 'Alamat belum diisi. Tanyakan lewat WhatsApp.' }}
                            </p>
                            <p class="flex items-start gap-2.5">
                                <x-icon name="clock" class="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                                {{ $umkm->open_hours ?: 'Jam fleksibel' }} · {{ $umkm->is_open ? 'buka sekarang' : 'sedang tutup sementara' }}
                            </p>
                        </div>
                        <a href="{{ $mapsLink }}" target="_blank" rel="noopener" data-track="{{ $trackMaps }}" class="btn btn-dark mt-5 w-full">
                            <x-icon name="navigation" class="h-4 w-4" />
                            Buka rute di Maps
                        </a>
                    </div>
                </div>
            </div>
        </section>

        <footer class="mt-16 border-t border-[#F1E4D4] bg-white">
            <div class="section flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <p class="font-display text-sm font-bold">{{ $umkm->shop_name }}</p>
                    <p class="mt-1 text-[11px] text-[#6B5E4E]">Dikelola langsung oleh {{ $umkm->user->name }}. Etalase ini dibuat dengan SobatLokal.</p>
                </div>
                <div class="flex gap-2">
                    <a href="{{ $waLink }}" target="_blank" rel="noopener" data-track="{{ $trackWa }}" class="btn btn-wa btn-sm">WhatsApp</a>
                    <a href="{{ route('home') }}" class="btn btn-outline btn-sm !border-[#F1E4D4]">UMKM lain</a>
                </div>
            </div>
        </footer>

        <div class="fixed inset-x-0 bottom-0 z-40 border-t border-[#F1E4D4] bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur md:hidden">
            <div class="mx-auto flex max-w-lg items-center gap-2">
                <a href="{{ $mapsLink }}" target="_blank" rel="noopener" data-track="{{ $trackMaps }}" class="btn btn-outline flex-1 !border-[#F1E4D4]">
                    <x-icon name="navigation" class="h-4 w-4" />
                    Rute
                </a>
                <a href="{{ $waLink }}" target="_blank" rel="noopener" data-track="{{ $trackWa }}" class="btn btn-wa flex-[1.6]">
                    <x-icon name="whatsapp" class="h-4 w-4" />
                    Pesan sekarang
                </a>
            </div>
        </div>
    </div>
@endsection
