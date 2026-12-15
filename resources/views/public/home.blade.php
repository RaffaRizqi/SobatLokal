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
    <section class="section pt-5 md:pt-9">
        <div class="grid gap-4 lg:grid-cols-[1.06fr_0.94fr] lg:gap-6">
            <div class="card animate-rise relative overflow-hidden p-5 sm:p-7 md:p-8">
                <div class="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full bg-brand-soft" aria-hidden="true"></div>

                <div class="relative">
                    <p class="inline-flex items-center gap-2 rounded-full border border-line bg-canvas px-3 py-1.5 text-[11px] font-semibold tracking-[0.02em] text-ink-soft">
                        <span class="live-dot"></span>
                        Direktori UMKM lokal · Bandung
                    </p>

                    <h1 class="mt-4 font-display text-[2rem] font-extrabold leading-[1.08] tracking-[-0.045em] sm:text-[2.6rem] lg:text-[2.9rem]">
                        Cari UMKM di sini,
                        <span class="block text-brand">atau tambahkan UMKMmu.</span>
                    </h1>

                    <p class="mt-3 max-w-lg text-sm leading-relaxed text-muted md:text-[15px]">
                        Warung kopi, jasa jahit, sampai rajutan tangan—semuanya dari tetangga sendiri. Cek etalase, lalu pesan langsung lewat WhatsApp.
                    </p>

                    <form action="{{ route('home') }}#direktori" method="GET" class="mt-5">
                        <div class="flex items-center gap-1.5 rounded-full border border-line bg-white p-1.5 shadow-soft focus-within:border-brand/40 focus-within:ring-4 focus-within:ring-brand/10">
                            <span class="pl-2.5 text-muted">
                                <x-icon name="search" class="h-4.5 w-4.5" />
                            </span>
                            <input
                                type="search"
                                name="q"
                                value="{{ $search }}"
                                placeholder="Cari UMKM atau daerah…"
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
                            <button type="submit" class="btn btn-primary min-h-10 shrink-0 px-4 text-xs sm:px-5 sm:text-sm">
                                Cari
                            </button>
                        </div>
                    </form>

                    <div class="mt-3 flex flex-wrap items-center gap-2" x-data="locationFilter">
                        <button
                            type="button"
                            @click="locate('{{ route('home') }}')"
                            :disabled="busy"
                            class="pill border-transparent bg-brand-soft text-brand hover:border-brand/20 hover:text-brand"
                        >
                            <x-icon name="map-pin" class="h-3.5 w-3.5" />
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

                    <dl class="mt-6 grid grid-cols-3 divide-x divide-line border-t border-line pt-4">
                        <div class="pr-3">
                            <dt class="text-[10px] font-medium uppercase tracking-[0.1em] text-muted">Usaha</dt>
                            <dd class="mt-0.5 stat-num text-xl" data-countup="{{ $stats['shops'] }}">{{ $stats['shops'] }}</dd>
                        </div>
                        <div class="px-3">
                            <dt class="text-[10px] font-medium uppercase tracking-[0.1em] text-muted">Produk</dt>
                            <dd class="mt-0.5 stat-num text-xl" data-countup="{{ $stats['products'] }}">{{ $stats['products'] }}</dd>
                        </div>
                        <div class="pl-3">
                            <dt class="text-[10px] font-medium uppercase tracking-[0.1em] text-muted">Ulasan</dt>
                            <dd class="mt-0.5 stat-num text-xl" data-countup="{{ $stats['reviews'] }}">{{ $stats['reviews'] }}</dd>
                        </div>
                    </dl>
                </div>
            </div>

            <div class="animate-rise animate-rise-delay-1 relative isolate overflow-hidden rounded-[24px] bg-brand p-5 text-white sm:p-7">
                @if ($heroShop)
                    <img src="{{ $heroShop->coverImage() ?? asset('images/seed/hero-warung.jpg') }}" alt="" class="kenburns absolute inset-0 -z-10 h-full w-full object-cover" loading="eager">
                    <div class="absolute inset-0 -z-10 bg-[linear-gradient(160deg,rgba(217,35,50,0.96)_0%,rgba(185,28,28,0.9)_55%,rgba(24,24,27,0.92)_100%)]"></div>
                @else
                    <div class="absolute inset-0 -z-10 bg-[linear-gradient(160deg,#d92332_0%,#b91c1c_60%,#18181b_100%)]"></div>
                @endif
                <div class="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full border border-white/15" aria-hidden="true"></div>
                <div class="pointer-events-none absolute -bottom-16 -left-10 h-48 w-48 rounded-full border border-white/10" aria-hidden="true"></div>

                <div class="relative flex h-full min-h-[260px] flex-col justify-between gap-6">
                    <div>
                        <p class="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] backdrop-blur">
                            <x-icon name="sparkles" class="h-3 w-3" />
                            Pilihan minggu ini
                        </p>
                        <h2 class="mt-3 max-w-xs font-display text-2xl font-extrabold leading-tight tracking-[-0.035em] sm:text-[1.75rem]">
                            Dukung UMKM lokal untuk Indonesia lebih maju.
                        </h2>
                        <p class="mt-2 max-w-xs text-xs leading-relaxed text-white/75">
                            Setiap pesanan lewat WhatsApp langsung sampai ke pemilik usahanya.
                        </p>
                    </div>

                    @if ($heroShop)
                        <a href="{{ route('storefront', $heroShop) }}" class="group flex items-center gap-3 rounded-2xl bg-white/95 p-2.5 text-ink shadow-[0_18px_40px_-24px_rgba(0,0,0,0.8)] backdrop-blur transition-transform hover:-translate-y-0.5">
                            <img src="{{ $heroShop->coverImage() ?? asset('images/seed/hero-warung.jpg') }}" alt="{{ $heroShop->shop_name }}" class="h-14 w-14 shrink-0 rounded-xl object-cover">
                            <span class="min-w-0 flex-1">
                                <span class="block text-[10px] font-semibold uppercase tracking-[0.1em] text-brand">{{ $heroShop->is_open ? 'Buka sekarang' : 'Tutup sementara' }}</span>
                                <span class="mt-0.5 block truncate font-display text-sm font-bold">{{ $heroShop->shop_name }}</span>
                                <span class="mt-0.5 block truncate text-[11px] text-muted">
                                    @if ($heroPromo)
                                        {{ $heroPromo->name }} · {{ rupiah($heroPromo->discount_price) }}
                                    @else
                                        {{ $heroShop->address ?: area_name($heroShop->address) }}
                                    @endif
                                </span>
                            </span>
                            <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-white">
                                <x-icon name="arrow-right" class="h-4 w-4" />
                            </span>
                        </a>
                        <a href="{{ route('home') }}#direktori" class="link-arrow inline-flex items-center gap-1.5 text-xs font-semibold text-white/90 hover:text-white">
                            Jelajahi sekarang
                            <x-icon name="arrow-right" class="icon-arrow h-3.5 w-3.5" />
                        </a>
                    @else
                        <a href="{{ route('home') }}#direktori" class="btn bg-white text-brand hover:bg-white/90">Jelajahi sekarang</a>
                    @endif
                </div>
            </div>
        </div>

        <div id="kategori" class="mt-5 grid grid-cols-2 gap-3 scroll-mt-20 md:grid-cols-4">
            @foreach ($categories as $key => $item)
                <a href="{{ $toggleLink(['kategori' => $category === $key ? null : $key]) }}" style="--reveal-delay: {{ ($loop->index % 4) * 70 }}ms" data-reveal class="card-lift group flex min-h-[92px] flex-col items-start justify-between rounded-[20px] border p-4 {{ $category === $key ? 'border-brand bg-brand text-white' : 'border-line bg-white hover:border-brand/30 hover:bg-brand-soft/40' }}">
                    <span class="flex h-9 w-9 items-center justify-center rounded-full transition-colors duration-300 {{ $category === $key ? 'bg-white/15 text-white' : 'bg-brand-soft text-brand group-hover:bg-brand group-hover:text-white' }}">
                        <x-icon :name="$item['icon']" class="h-4.5 w-4.5" />
                    </span>
                    <span class="mt-3">
                        <span class="block text-sm font-semibold">{{ $item['label'] }}</span>
                        <span class="mt-0.5 block text-[11px] leading-snug {{ $category === $key ? 'text-white/70' : 'text-muted' }}">{{ $item['desc'] }}</span>
                    </span>
                </a>
            @endforeach
        </div>
    </section>


    <section id="direktori" class="section mt-8 scroll-mt-20 md:mt-12">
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
            <div class="mt-8 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                @foreach ($shops as $shop)
                    @php
                        $promo = $shop->promoProduct();
                        $rating = $shop->averageRating();
                        $discount = $promo && $promo->discount_price ? round((1 - $promo->discount_price / $promo->price) * 100) : null;
                    @endphp
                    <article data-reveal style="--reveal-delay: {{ ($loop->index % 4) * 60 }}ms" class="card-lift group overflow-hidden rounded-[20px] border border-line bg-white shadow-soft">
                        <a href="{{ route('storefront', $shop) }}" class="block">
                            <div class="relative overflow-hidden bg-white">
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
                                <span class="absolute right-3 top-3 badge {{ $shop->is_open ? 'bg-white/95 text-brand' : 'bg-white/95 text-red-700' }} shadow-sm">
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
                    </article>
                @endforeach
            </div>
        @endif
    </section>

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
