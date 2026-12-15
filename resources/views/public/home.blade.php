@extends('layouts.app')

@section('title', 'SobatLokal — Etalase UMKM di sekitarmu')
@section('meta_description', 'Cari warung, jasa jahit, dan kerajinan dari tetangga sendiri. Lihat katalog, promo, dan pesan langsung lewat WhatsApp.')

@php
    $query = request()->query();
    $toggleLink = function (array $changes) use ($query) {
        $next = array_filter(array_merge($query, $changes), fn ($value) => $value !== null && $value !== '' && $value !== false);
        return route('home', $next).'#direktori';
    };
    $heroShop = $shops->first();
    $heroPromo = $heroShop?->promoProduct();
    $categories = config('umkm.categories');
@endphp

@section('content')
    <section class="section pt-5 md:pt-8">
        <div class="bg-batik-crimson animate-rise relative isolate overflow-hidden rounded-[26px] p-5 text-white shadow-[0_34px_70px_-40px_rgba(153,27,27,0.9)] sm:p-8 lg:p-10 2xl:p-14">
            <div class="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full border border-white/10" aria-hidden="true"></div>
            <div class="pointer-events-none absolute -bottom-32 left-1/3 h-80 w-80 rounded-full border border-white/10" aria-hidden="true"></div>

            <div class="relative grid items-center gap-8 lg:grid-cols-12 lg:gap-10 2xl:gap-16">
                <div class="min-w-0 lg:col-span-7">
                    <span class="inline-flex max-w-full items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-semibold tracking-[0.02em] text-white/90 backdrop-blur sm:text-[11px]">
                        <x-icon name="store" class="h-3.5 w-3.5 shrink-0" />
                        Gerakan belanja &amp; dukung tetangga
                    </span>

                    <h1 class="mt-4 font-display text-[2rem] font-extrabold leading-[1.05] tracking-[-0.045em] sm:text-[2.7rem] lg:text-[3.05rem] 2xl:text-[3.5rem]">
                        Dukung UMKM lokal,
                        <span class="block">majukan Indonesia.</span>
                    </h1>

                    <p class="mt-3 max-w-xl text-sm leading-relaxed text-white/80 md:text-[15px]">
                        Temukan usaha kecil di sekitarmu, atau bantu UMKM yang baru buka berkembang lewat halaman toko digital dan poster promosi otomatis.
                    </p>

                    <form action="{{ route('home') }}#direktori" method="GET" class="mt-5 max-w-xl">
                        <div class="flex items-center gap-1.5 rounded-2xl border border-white/40 bg-white p-1.5 shadow-[0_18px_36px_-22px_rgba(0,0,0,0.6)]">
                            <span class="pl-2 text-muted">
                                <x-icon name="search" class="h-4.5 w-4.5" />
                            </span>
                            <input
                                type="search"
                                name="q"
                                value="{{ $search }}"
                                placeholder="Cari UMKM terdekat, kuliner, atau batik…"
                                class="min-w-0 flex-1 border-0 bg-transparent py-2 text-sm text-ink placeholder:text-muted/70 focus:outline-none"
                                aria-label="Cari UMKM atau produk"
                            >
                            @if ($category)
                                <input type="hidden" name="kategori" value="{{ $category }}">
                            @endif
                            @if ($onlyPromo)
                                <input type="hidden" name="promo" value="1">
                            @endif
                            @if ($onlyOpen)
                                <input type="hidden" name="buka" value="1">
                            @endif
                            @if ($lat && $lng)
                                <input type="hidden" name="lat" value="{{ $lat }}">
                                <input type="hidden" name="lng" value="{{ $lng }}">
                            @endif
                            <button type="submit" class="btn btn-primary min-h-10 shrink-0 rounded-xl px-4 text-xs sm:px-5 sm:text-sm">
                                Jelajahi
                            </button>
                        </div>
                    </form>

                    <div class="mt-3 flex flex-wrap items-center gap-2" x-data="locationFilter">
                        <button
                            type="button"
                            @click="locate('{{ route('home') }}')"
                            :disabled="busy"
                            class="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur transition-colors hover:bg-white/15"
                        >
                            <x-icon name="map-pin" class="h-3.5 w-3.5" />
                            <span x-show="!busy">{{ $lat && $lng ? 'Lokasi aktif' : 'Dekat saya' }}</span>
                            <span x-show="busy" x-cloak>Mencari…</span>
                        </button>
                        @if ($lat && $lng)
                            <a href="{{ $toggleLink(['lat' => null, 'lng' => null]) }}" class="text-xs font-medium text-white/70 underline decoration-white/30 underline-offset-4 hover:text-white">Hapus lokasi</a>
                        @endif
                        <span class="text-xs text-white/70" x-show="message" x-text="message" x-cloak></span>
                        @if (! $lat)
                            <span class="hidden text-xs text-white/60 sm:inline">Izinkan lokasi untuk melihat jarak ke toko.</span>
                        @endif
                    </div>

                    <dl class="mt-6 grid max-w-xl grid-cols-3 divide-x divide-white/15 border-t border-white/15 pt-4">
                        <div class="pr-3">
                            <dt class="text-[10px] font-medium uppercase tracking-[0.1em] text-white/60">Usaha</dt>
                            <dd class="mt-0.5 font-display text-xl font-bold tabular-nums" data-countup="{{ $stats['shops'] }}">{{ $stats['shops'] }}</dd>
                        </div>
                        <div class="px-3">
                            <dt class="text-[10px] font-medium uppercase tracking-[0.1em] text-white/60">Produk</dt>
                            <dd class="mt-0.5 font-display text-xl font-bold tabular-nums" data-countup="{{ $stats['products'] }}">{{ $stats['products'] }}</dd>
                        </div>
                        <div class="pl-3">
                            <dt class="text-[10px] font-medium uppercase tracking-[0.1em] text-white/60">Ulasan</dt>
                            <dd class="mt-0.5 font-display text-xl font-bold tabular-nums" data-countup="{{ $stats['reviews'] }}">{{ $stats['reviews'] }}</dd>
                        </div>
                    </dl>
                </div>

                <div class="min-w-0 lg:col-span-5">
                    <div class="rounded-[22px] border border-white/25 bg-white/10 p-5 backdrop-blur-md sm:p-6">
                        <div class="flex items-start justify-between gap-3">
                            <span class="text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-200">Fitur unggulan UMKM</span>
                            <span class="shrink-0 rounded-full bg-amber-400 px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-ink">Gratis &amp; mudah</span>
                        </div>

                        <h2 class="mt-3 font-display text-lg font-bold leading-snug sm:text-xl">
                            Punya usaha kecil? Bikin halaman toko &amp; poster AI dalam 1 menit.
                        </h2>
                        <p class="mt-2 text-xs leading-relaxed text-white/75">
                            Tanpa perlu jago desain atau coding. Unggah foto produk, isi harga promo, poster langsung siap disebar ke WhatsApp.
                        </p>

                        <div class="mt-4 flex flex-col gap-2.5 sm:flex-row">
                            <a href="{{ auth()->check() ? route('poster.index') : route('demo') }}" class="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-xs font-bold text-brand transition-colors hover:bg-brand-soft sm:text-sm">
                                <x-icon name="sparkles" class="h-4 w-4" />
                                Buat Poster AI
                            </a>
                            <a href="{{ auth()->check() ? route('dashboard') : route('login') }}" class="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/5 px-4 text-xs font-semibold text-white transition-colors hover:bg-white/15 sm:text-sm">
                                Kelola usaha
                            </a>
                        </div>

                        @if ($heroShop)
                            <a href="{{ route('storefront', $heroShop) }}" class="group mt-4 flex items-center gap-3 rounded-2xl border border-white/15 bg-black/10 p-2.5 transition-colors hover:bg-black/20">
                                <img src="{{ $heroShop->coverImage() ?? asset('images/seed/hero-warung.jpg') }}" alt="{{ $heroShop->shop_name }}" class="h-11 w-11 shrink-0 rounded-xl object-cover">
                                <span class="min-w-0 flex-1">
                                    <span class="block text-[9px] font-semibold uppercase tracking-[0.12em] text-amber-200">Contoh etalase</span>
                                    <span class="mt-0.5 block truncate text-sm font-semibold">{{ $heroShop->shop_name }}</span>
                                    <span class="mt-0.5 block truncate text-[11px] text-white/65">
                                        @if ($heroPromo)
                                            {{ $heroPromo->name }} · {{ rupiah($heroPromo->discount_price) }}
                                        @else
                                            {{ $heroShop->address ?: area_name($heroShop->address) }}
                                        @endif
                                    </span>
                                </span>
                                <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition-transform group-hover:translate-x-0.5">
                                    <x-icon name="arrow-right" class="h-4 w-4" />
                                </span>
                            </a>
                        @endif
                    </div>
                </div>
            </div>
        </div>
    </section>

    <section id="kategori" class="section mt-8 scroll-mt-20 md:mt-10">
        <div class="flex items-end justify-between gap-4">
            <h2 class="font-display text-xl font-bold md:text-2xl">Kategori usaha lokal</h2>
            <a href="{{ route('home') }}#direktori" class="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-dark sm:text-sm">
                Lihat semua
                <x-icon name="arrow-right" class="icon-arrow h-3.5 w-3.5" />
            </a>
        </div>

        <div class="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            @foreach ($categories as $key => $item)
                <a href="{{ $toggleLink(['kategori' => $category === $key ? null : $key]) }}" style="--reveal-delay: {{ ($loop->index % 4) * 70 }}ms" data-reveal class="card-lift group flex min-h-[72px] items-center gap-3 rounded-2xl border p-3.5 {{ $category === $key ? 'border-brand bg-brand text-white' : 'border-line bg-white hover:border-brand/30' }}">
                    <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-105 {{ $category === $key ? 'bg-white/15 text-white' : 'bg-brand-soft text-brand' }}">
                        <x-icon :name="$item['icon']" class="h-5 w-5" />
                    </span>
                    <span class="min-w-0">
                        <span class="block truncate text-xs font-bold sm:text-sm">{{ $item['label'] }}</span>
                        <span class="mt-0.5 block truncate text-[11px] {{ $category === $key ? 'text-white/70' : 'text-muted' }}">{{ $item['desc'] }}</span>
                    </span>
                </a>
            @endforeach
        </div>
    </section>

    @if ($newShops->isNotEmpty())
        <section id="baru" data-reveal class="section mt-10 scroll-mt-20 md:mt-14">
            <div class="flex items-end justify-between gap-4">
                <div>
                    <h2 class="font-display text-xl font-bold md:text-2xl">UMKM baru buka</h2>
                    <p class="mt-1 text-xs text-muted sm:text-sm">Bantu rintisan usaha kecil agar makin dikenal warga sekitar.</p>
                </div>
                <a href="{{ $toggleLink(['urut' => 'terbaru']) }}" class="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-dark sm:text-sm">
                    Lihat semua
                    <x-icon name="arrow-right" class="icon-arrow h-3.5 w-3.5" />
                </a>
            </div>

            <div class="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                @foreach ($newShops as $shop)
                    @php
                        $promo = $shop->promoProduct();
                        $rating = $shop->averageRating();
                    @endphp
                    <article class="card-lift group relative flex flex-col overflow-hidden rounded-[20px] border border-line bg-white">
                        <a href="{{ route('storefront', $shop) }}" style="--reveal-delay: {{ $loop->index * 60 }}ms" data-reveal class="flex h-full flex-col">
                            <div class="relative aspect-[16/10] overflow-hidden bg-canvas">
                                <img src="{{ $shop->coverImage() ?? asset('images/seed/hero-warung.jpg') }}" alt="{{ $shop->shop_name }}" class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" loading="lazy">
                                <span class="absolute left-3 top-3 badge badge-new">Baru</span>
                                @if ($promo)
                                    <span class="absolute bottom-3 right-3 badge badge-promo">Promo</span>
                                @endif
                            </div>
                            <div class="flex flex-1 flex-col p-4">
                                <div class="flex items-start justify-between gap-2">
                                    <h3 class="min-w-0 truncate font-display text-sm font-bold group-hover:text-brand">{{ $shop->shop_name }}</h3>
                                    @if ($rating)
                                        <span class="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-ink">
                                            <x-icon name="star" class="h-3 w-3 text-amber-500" />
                                            {{ number_format($rating, 1, ',', '.') }}
                                        </span>
                                    @endif
                                </div>
                                <p class="mt-1 flex items-center gap-1.5 truncate text-[11px] text-muted">
                                    <x-icon name="map-pin" class="h-3 w-3 shrink-0" />
                                    {{ area_name($shop->address) ?: 'Bandung' }}
                                </p>
                                <div class="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3">
                                    <span class="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">{{ $categories[$shop->category]['label'] ?? ucfirst($shop->category) }}</span>
                                    @if ($promo)
                                        <span class="text-sm font-bold tabular-nums text-brand">{{ rupiah($promo->final_price) }}</span>
                                    @else
                                        <span class="text-[11px] font-semibold {{ $shop->is_open ? 'text-brand' : 'text-muted' }}">
                                            {{ $shop->is_open ? 'Buka' : 'Tutup' }}
                                        </span>
                                    @endif
                                </div>
                            </div>
                        </a>
                        <x-favorit-button :slug="$shop->slug" :name="$shop->shop_name" class="absolute right-3 top-3 z-10" />
                    </article>
                @endforeach
            </div>
        </section>
    @endif

    @if ($promos->isNotEmpty())
        <section id="promo" data-reveal class="section mt-10 scroll-mt-20 md:mt-14">
            <div class="grid gap-5 lg:grid-cols-12">
                <div class="flex min-w-0 flex-col rounded-[24px] border border-line bg-white p-5 sm:p-6 lg:col-span-8">
                    <div class="flex items-end justify-between gap-4">
                        <div>
                            <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-brand">Hemat &amp; dukung lokal</p>
                            <h2 class="mt-1 font-display text-xl font-bold md:text-2xl">Promo &amp; diskon hari ini</h2>
                        </div>
                        <a href="{{ $toggleLink(['promo' => 1]) }}" class="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-dark sm:text-sm">
                            Semua promo
                            <x-icon name="arrow-right" class="icon-arrow h-3.5 w-3.5" />
                        </a>
                    </div>

                    <div class="mb-4 mt-4 grid items-start gap-3 sm:grid-cols-3">
                        @foreach ($promos->take(3) as $promo)
                            @php
                                $discount = $promo->price > 0 ? round((1 - $promo->discount_price / $promo->price) * 100) : null;
                            @endphp
                            <a href="{{ route('storefront', $promo->umkm) }}" class="group flex flex-col justify-between self-start rounded-2xl border border-line bg-canvas/60 p-3 transition-colors hover:border-brand/25 hover:bg-white hover:shadow-soft">
                                <div>
                                    <div class="relative h-32 overflow-hidden rounded-xl bg-white sm:h-28">
                                        @if ($promo->image_url)
                                            <img src="{{ $promo->image_url }}" alt="{{ $promo->name }}" class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]" loading="lazy">
                                        @else
                                            <div class="flex h-full items-center justify-center bg-brand-soft text-brand">
                                                <x-icon name="image" class="h-6 w-6" />
                                            </div>
                                        @endif
                                        <span class="absolute left-2 top-2 badge badge-promo shadow-sm">
                                            @if ($discount)
                                                -{{ $discount }}%
                                            @else
                                                Promo
                                            @endif
                                        </span>
                                    </div>
                                    <h3 class="mt-2.5 truncate font-display text-sm font-bold group-hover:text-brand">{{ $promo->name }}</h3>
                                    <p class="mt-0.5 truncate text-[11px] text-muted">{{ $promo->umkm->shop_name }}</p>
                                </div>
                                <div class="mt-3 flex items-baseline justify-between gap-2 border-t border-line pt-2">
                                    <span class="text-[11px] tabular-nums text-muted line-through">{{ rupiah($promo->price) }}</span>
                                    <span class="text-sm font-extrabold tabular-nums text-brand">{{ rupiah($promo->discount_price) }}</span>
                                </div>
                            </a>
                        @endforeach
                    </div>

                    <div class="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-[11px] text-muted">
                        <span class="inline-flex items-center gap-1.5">
                            <x-icon name="info" class="h-3.5 w-3.5 shrink-0" />
                            Harga promo diperbarui langsung oleh pemilik usaha.
                        </span>
                        <span class="shrink-0 font-semibold text-brand">{{ $promos->count() }} promo aktif</span>
                    </div>
                </div>

                <div class="min-w-0 lg:col-span-4">
                    @if ($shops->isNotEmpty())
                        <div class="flex h-full flex-col overflow-hidden rounded-[24px] border border-line bg-white">
                            <div class="flex items-start justify-between gap-3 p-5 pb-4">
                                <div>
                                    <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-brand">UMKM di sekitarmu</p>
                                    <h2 class="mt-1 font-display text-lg font-bold leading-snug">Mampir langsung, atau minta diantar.</h2>
                                </div>
                                <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                                    <x-icon name="navigation" class="h-4 w-4" />
                                </span>
                            </div>

                            <div class="relative mx-5 min-h-[150px] overflow-hidden rounded-2xl border border-line">
                                <div class="map-art" aria-hidden="true"></div>
                                @foreach ($shops->take(3) as $shop)
                                    <div class="map-pin z-10" style="--x: {{ [28, 62, 45][$loop->index] }}%; --y: {{ [38, 32, 70][$loop->index] }}%;">
                                        <a href="{{ route('storefront', $shop) }}" class="flex items-center gap-1.5 rounded-full bg-white px-2 py-1 text-[10px] font-semibold shadow-lift transition-transform hover:-translate-y-0.5">
                                            <span class="flex h-4 w-4 items-center justify-center rounded-full bg-brand text-[8px] font-bold text-white">{{ initials($shop->shop_name) }}</span>
                                            <span class="max-w-[86px] truncate">{{ $shop->shop_name }}</span>
                                        </a>
                                    </div>
                                @endforeach
                            </div>

                            <ul class="flex-1 divide-y divide-line px-5">
                                @foreach ($shops->take(2) as $shop)
                                    <li class="flex items-center gap-3 py-3">
                                        <img src="{{ $shop->coverImage() ?? asset('images/seed/hero-warung.jpg') }}" alt="" class="h-9 w-9 shrink-0 rounded-xl object-cover" loading="lazy">
                                        <div class="min-w-0 flex-1">
                                            <a href="{{ route('storefront', $shop) }}" class="block truncate text-xs font-semibold hover:text-brand">{{ $shop->shop_name }}</a>
                                            <p class="mt-0.5 truncate text-[11px] text-muted">{{ area_name($shop->address) }}</p>
                                        </div>
                                        <a href="{{ $shop->mapsRouteUrl() }}" target="_blank" rel="noopener" class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line text-ink transition-colors hover:border-brand/30 hover:bg-brand-soft hover:text-brand" aria-label="Buka rute ke {{ $shop->shop_name }}">
                                            <x-icon name="navigation" class="h-3.5 w-3.5" />
                                        </a>
                                    </li>
                                @endforeach
                            </ul>

                            <a href="{{ $shops->first()->mapsRouteUrl() }}" target="_blank" rel="noopener" class="btn btn-primary btn-sm mx-5 mb-5 mt-4">
                                <x-icon name="map-pin" class="h-4 w-4" />
                                Buka di Maps
                            </a>
                        </div>
                    @endif
                </div>
            </div>
        </section>
    @endif

    <section id="direktori" class="section mt-10 scroll-mt-20 md:mt-16">
        <div class="flex flex-col gap-5 border-b border-line pb-6 md:flex-row md:items-end md:justify-between">
            <div>
                <p class="eyebrow">Direktori</p>
                <h2 class="mt-2 font-display text-2xl font-bold md:text-3xl">Pilihan di sekitarmu</h2>
                <p class="mt-2 text-sm text-muted">
                    {{ $shops->count() }} usaha ditemukan
                    @if ($search)
                        untuk “{{ $search }}”
                    @endif
                    · diurutkan dari promo, rating, dan usaha yang baru buka.
                </p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
                <a href="{{ $toggleLink(['promo' => $onlyPromo ? null : 1]) }}" class="pill {{ $onlyPromo ? 'pill-active' : '' }}">
                    <x-icon name="tag" class="h-3.5 w-3.5" />
                    Lagi promo
                </a>
                <a href="{{ $toggleLink(['buka' => $onlyOpen ? null : 1]) }}" class="pill {{ $onlyOpen ? 'pill-active' : '' }}">
                    <x-icon name="clock" class="h-3.5 w-3.5" />
                    Sedang buka
                </a>
            </div>
        </div>

        <div class="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-10">
            <aside class="hidden lg:block">
                <div class="sticky top-24 space-y-4">
                    <form action="{{ route('home') }}" method="GET" class="card p-4">
                        <label for="filter-q" class="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Cari UMKM</label>
                        <div class="mt-2 flex items-center gap-2 rounded-full border border-line bg-white px-3 focus-within:border-brand/40 focus-within:ring-4 focus-within:ring-brand/10">
                            <x-icon name="search" class="h-4 w-4 shrink-0 text-muted" />
                            <input id="filter-q" type="search" name="q" value="{{ $search }}" placeholder="Nama toko atau produk" class="min-w-0 flex-1 border-0 bg-transparent py-2 text-sm focus:outline-none">
                        </div>
                        @if ($category)
                            <input type="hidden" name="kategori" value="{{ $category }}">
                        @endif
                        @if ($onlyPromo)
                            <input type="hidden" name="promo" value="1">
                        @endif
                        @if ($onlyOpen)
                            <input type="hidden" name="buka" value="1">
                        @endif
                        @if ($minRating)
                            <input type="hidden" name="rating" value="{{ $minRating }}">
                        @endif
                        @if ($sort !== 'relevan')
                            <input type="hidden" name="urut" value="{{ $sort }}">
                        @endif
                        @if ($lat && $lng)
                            <input type="hidden" name="lat" value="{{ $lat }}">
                            <input type="hidden" name="lng" value="{{ $lng }}">
                        @endif
                        <button type="submit" class="btn btn-primary btn-sm mt-3 w-full">Terapkan</button>
                    </form>

                    <div class="card p-4">
                        <p class="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Kategori</p>
                        <div class="mt-2 space-y-0.5">
                            <a href="{{ $toggleLink(['kategori' => null]) }}" class="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm transition-colors {{ $category === '' ? 'bg-brand-soft font-semibold text-brand' : 'text-ink-soft hover:bg-canvas' }}">
                                Semua kategori
                                @if ($category === '')
                                    <x-icon name="check" class="h-3.5 w-3.5" />
                                @endif
                            </a>
                            @foreach ($categories as $key => $item)
                                <a href="{{ $toggleLink(['kategori' => $key]) }}" class="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm transition-colors {{ $category === $key ? 'bg-brand-soft font-semibold text-brand' : 'text-ink-soft hover:bg-canvas' }}">
                                    <span class="inline-flex items-center gap-2">
                                        <x-icon :name="$item['icon']" class="h-4 w-4" />
                                        {{ $item['label'] }}
                                    </span>
                                    @if ($category === $key)
                                        <x-icon name="check" class="h-3.5 w-3.5" />
                                    @endif
                                </a>
                            @endforeach
                        </div>
                    </div>

                    <div class="card p-4">
                        <p class="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Status</p>
                        <div class="mt-2 space-y-0.5">
                            <a href="{{ $toggleLink(['promo' => $onlyPromo ? null : 1]) }}" class="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm transition-colors {{ $onlyPromo ? 'bg-brand-soft font-semibold text-brand' : 'text-ink-soft hover:bg-canvas' }}">
                                <span class="inline-flex items-center gap-2">
                                    <x-icon name="tag" class="h-4 w-4" />
                                    Lagi promo
                                </span>
                                @if ($onlyPromo)
                                    <x-icon name="check" class="h-3.5 w-3.5" />
                                @endif
                            </a>
                            <a href="{{ $toggleLink(['buka' => $onlyOpen ? null : 1]) }}" class="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm transition-colors {{ $onlyOpen ? 'bg-brand-soft font-semibold text-brand' : 'text-ink-soft hover:bg-canvas' }}">
                                <span class="inline-flex items-center gap-2">
                                    <x-icon name="clock" class="h-4 w-4" />
                                    Sedang buka
                                </span>
                                @if ($onlyOpen)
                                    <x-icon name="check" class="h-3.5 w-3.5" />
                                @endif
                            </a>
                        </div>

                        <p class="mt-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Rating</p>
                        <div class="mt-2 flex flex-wrap gap-2">
                            <a href="{{ $toggleLink(['rating' => 4]) }}" class="pill {{ $minRating >= 4 ? 'pill-active' : '' }}">
                                <x-icon name="star" class="h-3 w-3" />
                                4 ke atas
                            </a>
                            <a href="{{ $toggleLink(['rating' => 3]) }}" class="pill {{ $minRating == 3 ? 'pill-active' : '' }}">
                                <x-icon name="star" class="h-3 w-3" />
                                3 ke atas
                            </a>
                        </div>
                    </div>

                    @if ($search || $category || $onlyPromo || $onlyOpen || $minRating || $sort !== 'relevan')
                        <a href="{{ route('home') }}#direktori" class="flex items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-3 py-2.5 text-xs font-semibold text-muted transition-colors hover:text-brand">
                            <x-icon name="refresh" class="h-3.5 w-3.5" />
                            Reset semua filter
                        </a>
                    @endif
                </div>
            </aside>

            <div class="min-w-0">
                <div class="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 lg:hidden">
                    <a href="{{ $toggleLink(['kategori' => null]) }}" class="pill shrink-0 {{ $category === '' ? 'pill-active' : '' }}">
                        Semua kategori
                    </a>
                    @foreach ($categories as $key => $item)
                        <a href="{{ $toggleLink(['kategori' => $key]) }}" class="pill shrink-0 {{ $category === $key ? 'pill-active' : '' }}">
                            <x-icon :name="$item['icon']" class="h-3.5 w-3.5" />
                            {{ $item['label'] }}
                        </a>
                    @endforeach
                </div>

                <div class="mt-3 flex flex-wrap items-center gap-2 lg:mt-0">
                    <span class="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Urutkan</span>
                    <a href="{{ $toggleLink(['urut' => null]) }}" class="pill {{ $sort === 'relevan' ? 'pill-active' : '' }}">Relevan</a>
                    <a href="{{ $toggleLink(['urut' => 'promo']) }}" class="pill {{ $sort === 'promo' ? 'pill-active' : '' }}">Promo</a>
                    <a href="{{ $toggleLink(['urut' => 'rating']) }}" class="pill {{ $sort === 'rating' ? 'pill-active' : '' }}">Rating</a>
                    <a href="{{ $toggleLink(['urut' => 'terbaru']) }}" class="pill {{ $sort === 'terbaru' ? 'pill-active' : '' }}">Terbaru</a>
                    @if ($lat && $lng)
                        <a href="{{ $toggleLink(['urut' => 'terdekat']) }}" class="pill {{ $sort === 'terdekat' ? 'pill-active' : '' }}">Terdekat</a>
                    @endif
                </div>

        @if ($shops->isEmpty())
            <div class="mt-6 rounded-2xl border border-dashed border-line-strong bg-white px-6 py-16 text-center">
                <span class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-canvas text-muted">
                    <x-icon name="search" class="h-5 w-5" />
                </span>
                <h3 class="mt-4 font-display text-lg font-bold">Belum ada yang cocok</h3>
                <p class="mx-auto mt-1 max-w-sm text-sm text-muted">Coba kata kunci lain, atau hapus filter promo dan status buka.</p>
                <a href="{{ route('home') }}#direktori" class="btn btn-outline mt-5">Tampilkan semua UMKM</a>
            </div>
        @else
            <div class="mt-6 grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
                @foreach ($shops as $shop)
                    @php
                        $promo = $shop->promoProduct();
                        $rating = $shop->averageRating();
                        $discount = $promo && $promo->discount_price ? round((1 - $promo->discount_price / $promo->price) * 100) : null;
                    @endphp
                    <article data-reveal style="--reveal-delay: {{ ($loop->index % 3) * 60 }}ms" class="card-lift group relative overflow-hidden rounded-[20px] border border-line bg-white shadow-soft">
                        <a href="{{ route('storefront', $shop) }}" class="block">
                            <div class="relative overflow-hidden bg-white">
                                <img
                                    src="{{ $shop->coverImage() ?? asset('images/seed/hero-warung.jpg') }}"
                                    alt="Produk {{ $shop->shop_name }}"
                                    class="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.025]"
                                    loading="lazy"
                                >
                                <div class="absolute left-3 top-3 flex max-w-[calc(100%-4rem)] flex-wrap gap-1.5">
                                    <span class="badge bg-white/95 text-ink shadow-sm">{{ $categories[$shop->category]['label'] ?? ucfirst($shop->category) }}</span>
                                    @if ($shop->isNew())
                                        <span class="badge badge-new">Baru</span>
                                    @endif
                                </div>
                                <span class="absolute bottom-3 right-3 badge {{ $shop->is_open ? 'bg-white/95 text-brand' : 'bg-white/95 text-red-700' }} shadow-sm">
                                    <span class="h-1.5 w-1.5 rounded-full {{ $shop->is_open ? 'bg-brand' : 'bg-red-600' }}"></span>
                                    {{ $shop->is_open ? 'Buka' : 'Tutup' }}
                                </span>
                                @if ($promo)
                                    <span class="absolute bottom-3 left-3 badge badge-promo shadow-sm">
                                        <x-icon name="tag" class="h-3 w-3" />
                                        Lagi promo{{ $discount ? ' · -'.$discount.'%' : '' }}
                                    </span>
                                @endif
                            </div>

                            <div class="p-4">
                                <div class="flex items-start justify-between gap-3">
                                    <h3 class="font-display text-[17px] font-bold leading-snug tracking-[-0.02em] group-hover:text-brand">{{ $shop->shop_name }}</h3>
                                    <span class="mt-0.5 flex shrink-0 items-center gap-1 text-xs font-semibold text-ink">
                                        <x-icon name="star" class="h-3.5 w-3.5 text-amber-500" />
                                        {{ $rating ?? 'Baru' }}
                                    </span>
                                </div>
                                <p class="mt-1 flex items-center gap-1.5 text-xs text-muted">
                                    <x-icon name="map-pin" class="h-3.5 w-3.5 shrink-0" />
                                    <span class="truncate">{{ $shop->address ?: 'Alamat belum diisi' }}</span>
                                </p>

                                <div class="mt-3 border-t border-line pt-3">
                                    @if ($promo)
                                        <div class="flex items-baseline justify-between gap-3">
                                            <p class="min-w-0 truncate text-xs text-ink-soft">{{ $promo->name }}</p>
                                            <p class="shrink-0 text-xs font-semibold tabular-nums">
                                                {{ rupiah($promo->discount_price) }}
                                                <span class="ml-1 font-normal text-muted line-through">{{ rupiah($promo->price) }}</span>
                                            </p>
                                        </div>
                                    @else
                                        <div class="flex items-center justify-between text-xs text-muted">
                                            <span>{{ $shop->products->count() }} produk</span>
                                            <span>{{ $shop->open_hours ?: 'Jam fleksibel' }}</span>
                                        </div>
                                    @endif
                                    <div class="mt-2 flex items-center justify-between text-[11px] text-muted">
                                        <span>
                                            @if ($shop->reviews_count)
                                                {{ $shop->reviews_count }} ulasan pembeli
                                            @else
                                                Belum ada ulasan
                                            @endif
                                        </span>
                                        @if ($shop->distance_km !== null)
                                            <span class="inline-flex items-center gap-1 font-medium text-ink-soft">
                                                <x-icon name="navigation" class="h-3 w-3" />
                                                {{ number_format($shop->distance_km, 1, ',', '.') }} km
                                            </span>
                                        @else
                                            <span class="link-arrow inline-flex items-center gap-1 font-semibold text-ink group-hover:text-brand">
                                                Lihat etalase
                                                <x-icon name="arrow-right" class="icon-arrow h-3 w-3" />
                                            </span>
                                        @endif
                                    </div>
                                </div>
                            </div>
                        </a>
                        <x-favorit-button :slug="$shop->slug" :name="$shop->shop_name" class="absolute right-3 top-3 z-10" />
                    </article>
                @endforeach
            </div>
        @endif
            </div>
        </div>
    </section>

    @if ($testimonials->isNotEmpty())
        <section data-reveal class="section mt-16 md:mt-24">
            <div class="flex flex-col gap-3 border-y border-line py-10 md:flex-row md:items-end md:justify-between">
                <div>
                    <p class="eyebrow">Kata warga sekitar</p>
                    <h2 class="mt-2 max-w-lg font-display text-2xl font-bold leading-tight md:text-3xl">Ulasan jujur dari pembeli yang sudah mampir.</h2>
                </div>
                <p class="text-sm text-muted">Rating rata-rata {{ number_format($testimonials->avg('rating') ?? 0, 1, ',', '.') }} dari {{ $stats['reviews'] }} ulasan.</p>
            </div>

            <div class="mt-6 grid gap-4 md:grid-cols-3">
                @foreach ($testimonials as $review)
                    <figure class="card-lift flex h-full flex-col rounded-[20px] border border-line bg-white p-5">
                        <div class="flex items-center gap-1">
                            @for ($i = 1; $i <= 5; $i++)
                                <x-icon name="star" class="h-3.5 w-3.5 {{ $i <= $review->rating ? 'text-amber-500' : 'text-line-strong' }}" />
                            @endfor
                        </div>
                        <blockquote class="mt-3 flex-1 text-sm leading-relaxed text-ink-soft">
                            “{{ Str::limit($review->comment, 180) }}”
                        </blockquote>
                        <figcaption class="mt-4 flex items-center gap-3 border-t border-line pt-4">
                            <span class="flex h-9 w-9 items-center justify-center rounded-full bg-brand-soft text-[11px] font-bold text-brand">{{ initials($review->reviewer_name) }}</span>
                            <span class="min-w-0">
                                <span class="block truncate text-sm font-semibold">{{ $review->reviewer_name }}</span>
                                <a href="{{ route('storefront', $review->umkm) }}" class="block truncate text-xs text-muted hover:text-brand">{{ $review->umkm->shop_name }}</a>
                            </span>
                        </figcaption>
                    </figure>
                @endforeach
            </div>
        </section>
    @endif

    <section id="cara-kerja" data-reveal class="section mt-20 scroll-mt-20 md:mt-28">
        <div class="grid gap-10 border-y border-line py-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
            <div>
                <p class="eyebrow">Cara kerja</p>
                <h2 class="mt-2 max-w-md font-display text-3xl font-bold leading-tight md:text-4xl">Dari ketemu sampai pesan, cuma butuh beberapa menit.</h2>
                <p class="mt-4 max-w-md text-sm leading-relaxed text-muted">
                    Kami sengaja tidak membuat keranjang belanja atau pembayaran online. Pesanan tetap lewat WhatsApp, cara yang paling akrab untuk pedagang dan pembeli.
                </p>
                <a href="{{ route('register') }}" class="btn btn-dark mt-6">
                    Buka etalase usaha
                    <x-icon name="arrow-right" class="h-4 w-4" />
                </a>
            </div>
            <ol class="space-y-0 divide-y divide-line border-t border-line lg:border-t-0">
                <li class="grid grid-cols-[auto_1fr] gap-5 py-5">
                    <span class="font-display text-sm font-bold tabular-nums text-brand">01</span>
                    <div>
                        <h3 class="font-display text-base font-bold">Cari dari sekitar atau kata kunci</h3>
                        <p class="mt-1 text-sm leading-relaxed text-muted">Filter kategori, lagi promo, dan sedang buka. Aktifkan lokasi untuk melihat jarak ke toko.</p>
                    </div>
                </li>
                <li class="grid grid-cols-[auto_1fr] gap-5 py-5">
                    <span class="font-display text-sm font-bold tabular-nums text-brand">02</span>
                    <div>
                        <h3 class="font-display text-base font-bold">Cek etalase dan promo hari ini</h3>
                        <p class="mt-1 text-sm leading-relaxed text-muted">Foto produk, harga asli dan harga promo ditampilkan apa adanya. Ada peta dan jam buka juga.</p>
                    </div>
                </li>
                <li class="grid grid-cols-[auto_1fr] gap-5 py-5">
                    <span class="font-display text-sm font-bold tabular-nums text-brand">03</span>
                    <div>
                        <h3 class="font-display text-base font-bold">Pesan lewat WhatsApp, lalu beri ulasan</h3>
                        <p class="mt-1 text-sm leading-relaxed text-muted">Pesan otomatis sudah berisi nama produk dan harganya. Setelah itu, bantu tetangga lain dengan ulasan jujur.</p>
                    </div>
                </li>
            </ol>
        </div>
    </section>

    <section class="section mt-20">
        <div class="overflow-hidden rounded-[2rem] bg-ink px-6 py-12 text-white md:px-12 md:py-14">
            <div class="grid gap-10 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
                <div>
                    <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/50">Untuk pemilik usaha</p>
                    <h2 class="mt-3 font-display text-3xl font-bold leading-tight md:text-4xl">Satu dashboard, tiga pekerjaan yang biasanya bikin repot.</h2>
                    <p class="mt-4 max-w-md text-sm leading-relaxed text-white/65">
                        Tidak perlu bisa desain, tidak perlu bikin website. Isi profil, unggah foto produk, dan poster promosi dibuatkan.
                    </p>
                    <div class="mt-7 flex flex-wrap gap-3">
                        <a href="{{ route('register') }}" class="btn btn-primary">Daftar sebagai penjual</a>
                        <a href="{{ route('demo') }}" class="btn border border-white/20 text-white hover:bg-white/10">Masuk akun demo</a>
                    </div>
                    <p class="mt-4 text-xs text-white/40">Akun demo langsung membuka dashboard Kopi Sudut Gang, lengkap dengan data contoh.</p>
                </div>
                <div class="grid gap-0 divide-y divide-white/10 border-t border-white/10 lg:border-t-0">
                    <div class="grid grid-cols-[auto_1fr] gap-4 py-5">
                        <span class="font-display text-xs font-bold tabular-nums text-white/40">01</span>
                        <div>
                            <h3 class="font-display text-base font-semibold">Etalase instan, tiga pilihan tampilan</h3>
                            <p class="mt-1 text-sm leading-relaxed text-white/60">Ganti tema tanpa mengubah isi katalog. Cocokkan tampilan dengan karakter usahamu.</p>
                        </div>
                    </div>
                    <div class="grid grid-cols-[auto_1fr] gap-4 py-5">
                        <span class="font-display text-xs font-bold tabular-nums text-white/40">02</span>
                        <div>
                            <h3 class="font-display text-base font-semibold">Katalog, promo, dan QR meja</h3>
                            <p class="mt-1 text-sm leading-relaxed text-white/60">Atur harga diskon, pantau jumlah dilihat dan klik WhatsApp, lalu cetak kartu QR untuk ditempel di meja.</p>
                        </div>
                    </div>
                    <div class="grid grid-cols-[auto_1fr] gap-4 py-5">
                        <span class="font-display text-xs font-bold tabular-nums text-white/40">03</span>
                        <div>
                            <h3 class="font-display text-base font-semibold">Poster promosi tanpa aplikasi desain</h3>
                            <p class="mt-1 text-sm leading-relaxed text-white/60">Pilih gaya, unggah foto produk, isi harga. Poster dan tiga caption siap dipakai di WA, IG, atau TikTok.</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <section id="poster-studio" data-reveal class="section mt-20 scroll-mt-20 md:mt-28">
        <div class="grid items-center gap-10 md:grid-cols-[0.85fr_1.15fr] lg:gap-16">
            <div class="relative mx-auto w-full max-w-sm">
                <img src="{{ asset('images/poster-ref/ref-2.svg') }}" alt="Contoh poster promosi buatan Poster Studio" class="w-full rounded-2xl border border-line shadow-soft">
                <span class="absolute -right-3 top-5 rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-ink shadow-soft">Contoh poster</span>
            </div>
            <div>
                <p class="eyebrow">Poster Studio</p>
                <h2 class="mt-2 font-display text-3xl font-bold leading-tight md:text-4xl">Foto dagangan biasa, jadi poster yang layak dipajang.</h2>
                <p class="mt-4 max-w-lg text-sm leading-relaxed text-muted">
                    Pilih salah satu gaya poster, unggah foto produk, lalu isi nama dan harga. Teks ditempel rapi di atas gambar supaya tidak ada tulisan yang salah ketik. Tiga caption siap salin ikut dibuat.
                </p>
                <ul class="mt-6 space-y-3 text-sm">
                    <li class="flex items-start gap-3">
                        <x-icon name="check" class="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                        <span>Hasil bisa diunduh sebagai PNG dan diterbitkan ke etalase.</span>
                    </li>
                    <li class="flex items-start gap-3">
                        <x-icon name="check" class="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                        <span>Caption WhatsApp, Instagram, dan TikTok dibuat sekaligus.</span>
                    </li>
                    <li class="flex items-start gap-3">
                        <x-icon name="check" class="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                        <span>Teks bisa kamu ganti sendiri sebelum diunduh.</span>
                    </li>
                </ul>
                <a href="{{ auth()->check() ? route('poster.index') : route('demo') }}" class="btn btn-primary mt-7">
                    <x-icon name="sparkles" class="h-4 w-4" />
                    Coba buat poster
                </a>
            </div>
        </div>
    </section>

    <section data-reveal class="section mt-20 md:mt-28">
        <div class="flex flex-col items-start justify-between gap-6 rounded-2xl border border-line bg-white px-6 py-8 md:flex-row md:items-center md:px-10">
            <div>
                <h2 class="font-display text-xl font-bold md:text-2xl">Punya usaha yang belum dikenal?</h2>
                <p class="mt-1 text-sm text-muted">Buat etalase pertamamu hari ini. Gratis, tanpa perlu kartu kredit.</p>
            </div>
            <div class="flex shrink-0 gap-3">
                <a href="{{ route('register') }}" class="btn btn-primary">Mulai sekarang</a>
                <a href="{{ route('login') }}" class="btn btn-outline">Masuk</a>
            </div>
        </div>
    </section>
@endsection
