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
    <section class="relative overflow-hidden">
        <div class="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(70%_100%_at_50%_0%,#F3EDE2_0%,rgba(250,249,246,0)_72%)]"></div>

        <div class="section relative grid items-center gap-12 pb-14 pt-10 md:pt-16 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16 lg:pb-20">
            <div>
                <p class="inline-flex items-center gap-2 rounded-full border border-line bg-white/80 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft">
                    <span class="h-1.5 w-1.5 rounded-full bg-jade"></span>
                    Direktori UMKM lokal · Bandung
                </p>

                <h1 class="mt-6 font-display text-[2.6rem] font-extrabold leading-[1.03] tracking-[-0.04em] sm:text-6xl">
                    Yang kamu cari,<br>
                    mungkin ada di
                    <span class="relative inline-block whitespace-nowrap text-brand">
                        ujung gang.
                        <svg class="absolute -bottom-1 left-0 h-2.5 w-full text-brand/45" viewBox="0 0 200 10" preserveAspectRatio="none" aria-hidden="true">
                            <path d="M2 7c38-5 84-6 196-3" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
                        </svg>
                    </span>
                </h1>

                <p class="mt-6 max-w-xl text-base leading-relaxed text-muted md:text-[17px]">
                    Warung kopi, jasa jahit, sampai rajutan tangan—semuanya dari tetangga sendiri.
                    Lihat etalase, cek harga, lalu pesan langsung lewat WhatsApp. Tanpa aplikasi tambahan.
                </p>

                <form action="{{ route('home') }}#direktori" method="GET" class="mt-7 max-w-xl">
                    <div class="flex flex-col gap-2 rounded-2xl border border-line bg-white p-2 shadow-soft sm:flex-row sm:items-center">
                        <div class="flex flex-1 items-center gap-2.5 px-2">
                            <x-icon name="search" class="h-5 w-5 shrink-0 text-muted" />
                            <input
                                type="search"
                                name="q"
                                value="{{ $search }}"
                                placeholder="Cari bakso, jahit, atau nama toko…"
                                class="w-full border-0 bg-transparent py-2.5 text-sm text-ink placeholder:text-muted/70 focus:outline-none"
                                aria-label="Cari UMKM atau produk"
                            >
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
                        @if ($lat && $lng)
                            <input type="hidden" name="lat" value="{{ $lat }}">
                            <input type="hidden" name="lng" value="{{ $lng }}">
                        @endif
                        <button type="submit" class="btn btn-primary sm:w-auto">
                            Cari UMKM
                            <x-icon name="arrow-right" class="h-4 w-4" />
                        </button>
                    </div>
                </form>

                <div class="mt-5 flex flex-wrap items-center gap-2" x-data="locationFilter">
                    <button
                        type="button"
                        @click="locate('{{ route('home') }}')"
                        :disabled="busy"
                        class="pill disabled:opacity-60"
                    >
                        <x-icon name="map-pin" class="h-3.5 w-3.5 text-brand" />
                        <span x-show="!busy">{{ $lat && $lng ? 'Lokasi aktif' : 'Dekat saya' }}</span>
                        <span x-show="busy" x-cloak>Mencari…</span>
                    </button>
                    @if ($lat && $lng)
                        <a href="{{ $toggleLink(['lat' => null, 'lng' => null]) }}" class="text-xs font-medium text-muted underline decoration-line-strong underline-offset-4 hover:text-ink">Hapus lokasi</a>
                    @endif
                    <span class="text-xs text-muted" x-show="message" x-text="message" x-cloak></span>
                    @if (! $lat)
                        <span class="hidden text-xs text-muted sm:inline">Izinkan lokasi untuk melihat jarak ke toko.</span>
                    @endif
                </div>

                <dl class="mt-9 grid max-w-lg grid-cols-3 divide-x divide-line border-t border-line pt-5">
                    <div class="pr-4">
                        <dt class="text-[11px] font-medium uppercase tracking-[0.12em] text-muted">Usaha terdaftar</dt>
                        <dd class="mt-1 stat-num">{{ $stats['shops'] }}</dd>
                    </div>
                    <div class="px-4">
                        <dt class="text-[11px] font-medium uppercase tracking-[0.12em] text-muted">Produk lokal</dt>
                        <dd class="mt-1 stat-num">{{ $stats['products'] }}</dd>
                    </div>
                    <div class="pl-4">
                        <dt class="text-[11px] font-medium uppercase tracking-[0.12em] text-muted">Ulasan pembeli</dt>
                        <dd class="mt-1 stat-num">{{ $stats['reviews'] }}</dd>
                    </div>
                </dl>
            </div>

            @if ($heroShop)
                <div class="relative mx-auto w-full max-w-md lg:max-w-none">
                    <div class="absolute -left-4 -top-4 hidden h-full w-full rounded-[2rem] border border-line-strong/60 sm:block" aria-hidden="true"></div>
                    <figure class="relative overflow-hidden rounded-[2rem] border border-line bg-white p-2 shadow-soft">
                        <img
                            src="{{ $heroShop->coverImage() ?? asset('images/seed/hero-warung.jpg') }}"
                            alt="Suasana {{ $heroShop->shop_name }}"
                            class="aspect-[4/5] w-full rounded-[1.6rem] object-cover"
                            loading="eager"
                        >
                    </figure>

                    <a href="{{ route('storefront', $heroShop) }}" class="absolute inset-x-4 bottom-5 rounded-2xl border border-line bg-white/95 p-4 shadow-lift backdrop-blur transition-transform hover:-translate-y-0.5">
                        <div class="flex items-start justify-between gap-3">
                            <div>
                                <p class="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Lagi buka di sekitar</p>
                                <p class="mt-1 font-display text-base font-bold leading-tight">{{ $heroShop->shop_name }}</p>
                            </div>
                            <span class="badge {{ $heroShop->is_open ? 'badge-open' : 'badge-closed' }}">
                                <span class="h-1.5 w-1.5 rounded-full {{ $heroShop->is_open ? 'bg-jade' : 'bg-red-600' }}"></span>
                                {{ $heroShop->is_open ? 'Buka' : 'Tutup' }}
                            </span>
                        </div>
                        <div class="mt-3 flex items-end justify-between gap-3 border-t border-line pt-3">
                            <div class="min-w-0">
                                @if ($heroPromo)
                                    <p class="truncate text-xs text-muted">Promo {{ $heroPromo->name }}</p>
                                    <p class="mt-0.5 text-sm font-semibold tabular-nums">
                                        {{ rupiah($heroPromo->discount_price) }}
                                        <span class="ml-1 text-xs font-normal text-muted line-through">{{ rupiah($heroPromo->price) }}</span>
                                    </p>
                                @else
                                    <p class="truncate text-xs text-muted">{{ $heroShop->products->count() }} produk siap dipesan</p>
                                    <p class="mt-0.5 text-sm font-semibold">Lihat etalase</p>
                                @endif
                            </div>
                            <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-white">
                                <x-icon name="arrow-right" class="h-4 w-4" />
                            </span>
                        </div>
                    </a>
                </div>
            @endif
        </div>
    </section>

    <section id="direktori" class="section scroll-mt-20">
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

        <div class="no-scrollbar -mx-5 mt-5 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">
            <a href="{{ $toggleLink(['kategori' => null]) }}" class="pill shrink-0 {{ $category === '' ? 'pill-active' : '' }}">
                Semua kategori
            </a>
            @foreach ($categories as $key => $item)
                <a href="{{ $toggleLink(['kategori' => $category === $key ? null : $key]) }}" class="pill shrink-0 {{ $category === $key ? 'pill-active' : '' }}">
                    <x-icon :name="$item['icon']" class="h-3.5 w-3.5" />
                    {{ $item['label'] }}
                </a>
            @endforeach
        </div>

        @if ($shops->isEmpty())
            <div class="mt-10 rounded-2xl border border-dashed border-line-strong bg-white px-6 py-16 text-center">
                <span class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-canvas text-muted">
                    <x-icon name="search" class="h-5 w-5" />
                </span>
                <h3 class="mt-4 font-display text-lg font-bold">Belum ada yang cocok</h3>
                <p class="mx-auto mt-1 max-w-sm text-sm text-muted">Coba kata kunci lain, atau hapus filter promo dan status buka.</p>
                <a href="{{ route('home') }}#direktori" class="btn btn-outline mt-5">Tampilkan semua UMKM</a>
            </div>
        @else
            <div class="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                @foreach ($shops as $shop)
                    @php
                        $promo = $shop->promoProduct();
                        $rating = $shop->averageRating();
                        $discount = $promo && $promo->discount_price ? round((1 - $promo->discount_price / $promo->price) * 100) : null;
                    @endphp
                    <article class="group">
                        <a href="{{ route('storefront', $shop) }}" class="block">
                            <div class="relative overflow-hidden rounded-2xl border border-line bg-white">
                                <img
                                    src="{{ $shop->coverImage() ?? asset('images/seed/hero-warung.jpg') }}"
                                    alt="Produk {{ $shop->shop_name }}"
                                    class="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.025]"
                                    loading="lazy"
                                >
                                <div class="absolute left-3 top-3 flex flex-wrap gap-1.5">
                                    <span class="badge bg-white/95 text-ink shadow-sm">{{ $categories[$shop->category]['label'] ?? ucfirst($shop->category) }}</span>
                                    @if ($shop->isNew())
                                        <span class="badge badge-new">Baru</span>
                                    @endif
                                </div>
                                <span class="absolute right-3 top-3 badge {{ $shop->is_open ? 'bg-white/95 text-jade' : 'bg-white/95 text-red-700' }} shadow-sm">
                                    <span class="h-1.5 w-1.5 rounded-full {{ $shop->is_open ? 'bg-jade' : 'bg-red-600' }}"></span>
                                    {{ $shop->is_open ? 'Buka' : 'Tutup' }}
                                </span>
                                @if ($promo)
                                    <span class="absolute bottom-3 left-3 badge badge-promo shadow-sm">
                                        <x-icon name="tag" class="h-3 w-3" />
                                        Lagi promo{{ $discount ? ' · -'.$discount.'%' : '' }}
                                    </span>
                                @endif
                            </div>

                            <div class="pt-4">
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
                                            <span class="inline-flex items-center gap-1 font-semibold text-ink group-hover:text-brand">
                                                Lihat etalase
                                                <x-icon name="arrow-right" class="h-3 w-3" />
                                            </span>
                                        @endif
                                    </div>
                                </div>
                            </div>
                        </a>
                    </article>
                @endforeach
            </div>
        @endif
    </section>

    <section id="cara-kerja" class="section mt-24 scroll-mt-20">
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

    <section id="poster-studio" class="section mt-20 scroll-mt-20">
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
                        <x-icon name="check" class="mt-0.5 h-4 w-4 shrink-0 text-jade" />
                        <span>Hasil bisa diunduh sebagai PNG dan diterbitkan ke etalase.</span>
                    </li>
                    <li class="flex items-start gap-3">
                        <x-icon name="check" class="mt-0.5 h-4 w-4 shrink-0 text-jade" />
                        <span>Caption WhatsApp, Instagram, dan TikTok dibuat sekaligus.</span>
                    </li>
                    <li class="flex items-start gap-3">
                        <x-icon name="check" class="mt-0.5 h-4 w-4 shrink-0 text-jade" />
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

    <section class="section mt-24">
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
