<!DOCTYPE html>
<html lang="id" class="scroll-smooth">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>@yield('title', 'SobatLokal — Etalase UMKM di sekitarmu')</title>
    <meta name="description" content="@yield('meta_description', 'Temukan warung, jasa jahit, dan kerajinan tetangga sendiri. Setiap etalase dikelola langsung oleh pemiliknya.')">
    <meta name="theme-color" content="#FAF9F6">
    <meta property="og:title" content="@yield('title', 'SobatLokal — Etalase UMKM di sekitarmu')">
    <meta property="og:description" content="@yield('meta_description', 'Direktori UMKM lokal, etalase digital instan, dan pembuat poster promosi dalam satu tempat.')">
    <meta property="og:type" content="website">
    <meta property="og:image" content="{{ asset('images/seed/hero-warung.jpg') }}">
    <link rel="icon" href="{{ asset('favicon.svg') }}" type="image/svg+xml">
    <link rel="preload" href="{{ asset('fonts/fonts.css') }}" as="style">
    <link rel="stylesheet" href="{{ asset('fonts/fonts.css') }}">
    @vite(['resources/css/app.css', 'resources/js/app.js'])
    @stack('head')
</head>
<body class="min-h-screen bg-canvas">
    <a href="#konten" class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-white">
        Lompat ke konten
    </a>

    <header x-data="{ open: false }" class="sticky top-0 z-50 border-b border-line/80 bg-canvas/90 backdrop-blur-md">
        <div class="section flex h-[68px] items-center justify-between gap-4">
            <a href="{{ route('home') }}" class="flex items-center gap-2.5" aria-label="SobatLokal, kembali ke beranda">
                <svg viewBox="0 0 36 36" class="h-9 w-9 shrink-0" aria-hidden="true">
                    <rect width="36" height="36" rx="11" fill="#C8452B" />
                    <path d="M10 15.2 11.5 10h13l1.5 5.2" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                    <path d="M11.5 15.2V26h13V15.2" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                    <path d="M15.2 26v-5.6h5.6V26" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                    <circle cx="27.3" cy="8.7" r="3.1" fill="#FACC15" stroke="#C8452B" stroke-width="1.6" />
                </svg>
                <span class="leading-none">
                    <span class="block font-display text-[19px] font-extrabold tracking-[-0.04em]">SobatLokal</span>
                    <span class="mt-1 hidden text-[10px] font-medium uppercase tracking-[0.16em] text-muted sm:block">Etalase UMKM sekitar</span>
                </span>
            </a>

            <nav class="hidden items-center gap-1 md:flex" aria-label="Navigasi utama">
                <a href="{{ route('home') }}#direktori" class="rounded-lg px-3.5 py-2 text-sm font-medium text-ink-soft transition-colors hover:bg-ink/5 hover:text-ink">Jelajah UMKM</a>
                <a href="{{ route('home') }}#cara-kerja" class="rounded-lg px-3.5 py-2 text-sm font-medium text-ink-soft transition-colors hover:bg-ink/5 hover:text-ink">Cara kerja</a>
                <a href="{{ route('home') }}#poster-studio" class="rounded-lg px-3.5 py-2 text-sm font-medium text-ink-soft transition-colors hover:bg-ink/5 hover:text-ink">Bikin poster</a>
            </nav>

            <div class="flex items-center gap-2">
                @auth
                    <a href="{{ route('dashboard') }}" class="btn btn-outline btn-sm hidden sm:inline-flex">
                        <x-icon name="layout" class="h-4 w-4" />
                        Dashboard
                    </a>
                    <a href="{{ route('dashboard') }}" class="flex h-10 w-10 items-center justify-center rounded-full bg-ink text-xs font-bold text-white" aria-label="Buka dashboard">
                        {{ initials(auth()->user()->name) }}
                    </a>
                @else
                    <a href="{{ route('login') }}" class="hidden rounded-lg px-3 py-2 text-sm font-medium text-ink-soft transition-colors hover:text-ink sm:block">Masuk</a>
                    <a href="{{ route('register') }}" class="btn btn-primary btn-sm">Daftar gratis</a>
                @endauth

                <button type="button" @click="open = !open" class="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-white text-ink md:hidden" :aria-expanded="open" aria-label="Buka menu">
                    <x-icon name="menu" class="h-5 w-5" x-show="!open" />
                    <x-icon name="x" class="h-5 w-5" x-show="open" x-cloak />
                </button>
            </div>
        </div>

        <div x-show="open" x-cloak x-transition.opacity class="border-t border-line bg-white md:hidden">
            <div class="section flex flex-col gap-1 py-4">
                <a href="{{ route('home') }}#direktori" class="rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-canvas">Jelajah UMKM</a>
                <a href="{{ route('home') }}#cara-kerja" class="rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-canvas">Cara kerja</a>
                <a href="{{ route('home') }}#poster-studio" class="rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-canvas">Bikin poster</a>
                <div class="divider my-2"></div>
                @auth
                    <a href="{{ route('dashboard') }}" class="btn btn-primary">Buka dashboard</a>
                @else
                    <a href="{{ route('login') }}" class="rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-canvas">Masuk ke akun</a>
                    <a href="{{ route('register') }}" class="btn btn-primary mt-1">Daftar gratis</a>
                @endauth
            </div>
        </div>
    </header>

    <x-flash />

    <main id="konten">
        @yield('content')
    </main>

    <footer class="mt-24 border-t border-line bg-white">
        <div class="section py-12">
            <div class="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
                <div>
                    <div class="flex items-center gap-2.5">
                        <svg viewBox="0 0 36 36" class="h-8 w-8" aria-hidden="true">
                            <rect width="36" height="36" rx="11" fill="#C8452B" />
                            <path d="M10 15.2 11.5 10h13l1.5 5.2M11.5 15.2V26h13V15.2M15.2 26v-5.6h5.6V26" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                            <circle cx="27.3" cy="8.7" r="3.1" fill="#FACC15" stroke="#C8452B" stroke-width="1.6" />
                        </svg>
                        <span class="font-display text-lg font-extrabold tracking-[-0.04em]">SobatLokal</span>
                    </div>
                    <p class="mt-4 max-w-sm text-sm leading-relaxed text-muted">
                        Ruang bertemu untuk usaha kecil dan pembeli di sekitarnya. Etalase, katalog, poster promosi, semuanya bisa diurus dari satu dashboard.
                    </p>
                </div>
                <div>
                    <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Untuk pembeli</p>
                    <ul class="mt-4 space-y-2.5 text-sm">
                        <li><a href="{{ route('home') }}#direktori" class="text-ink-soft hover:text-brand">Jelajah UMKM</a></li>
                        <li><a href="{{ route('home') }}#cara-kerja" class="text-ink-soft hover:text-brand">Cara memesan</a></li>
                        <li><a href="{{ route('home') }}#poster-studio" class="text-ink-soft hover:text-brand">Lihat poster contoh</a></li>
                    </ul>
                </div>
                <div>
                    <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Untuk pemilik usaha</p>
                    <ul class="mt-4 space-y-2.5 text-sm">
                        <li><a href="{{ route('register') }}" class="text-ink-soft hover:text-brand">Buat etalase gratis</a></li>
                        <li><a href="{{ route('demo') }}" class="text-ink-soft hover:text-brand">Coba akun demo</a></li>
                        <li><a href="{{ route('login') }}" class="text-ink-soft hover:text-brand">Masuk ke dashboard</a></li>
                    </ul>
                </div>
            </div>
            <div class="mt-10 flex flex-col gap-3 border-t border-line pt-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
                <p>Dibuat untuk Techcomfest 2027 · Sub-Tema 2, Ekonomi &amp; Pemberdayaan Digital.</p>
                <p>Mendukung SDG 8: pekerjaan layak dan pertumbuhan ekonomi.</p>
            </div>
        </div>
    </footer>

    @stack('scripts')
</body>
</html>
