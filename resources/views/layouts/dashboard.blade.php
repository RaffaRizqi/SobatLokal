<!DOCTYPE html>
<html lang="id" class="scroll-smooth">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>@yield('title', 'Dashboard — SobatLokal')</title>
    <meta name="theme-color" content="#FAF9F6">
    <link rel="icon" href="{{ asset('favicon.svg') }}" type="image/svg+xml">
    <link rel="stylesheet" href="{{ asset('fonts/fonts.css') }}">
    @vite(['resources/css/app.css', 'resources/js/app.js'])
    @stack('head')
</head>
<body class="bg-canvas">
    @php $profile = auth()->user()->profile; @endphp

    <div x-data="{ nav: false }" class="min-h-screen lg:grid lg:grid-cols-[268px_minmax(0,1fr)]">
        <aside class="sticky top-0 hidden h-screen border-r border-line bg-white lg:flex lg:flex-col">
            <div class="flex h-full flex-col overflow-y-auto p-5">
                <a href="{{ route('home') }}" class="flex items-center gap-2.5 px-1">
                    <svg viewBox="0 0 36 36" class="h-9 w-9" aria-hidden="true">
                        <rect width="36" height="36" rx="11" fill="#C8452B" />
                        <path d="M10 15.2 11.5 10h13l1.5 5.2M11.5 15.2V26h13V15.2M15.2 26v-5.6h5.6V26" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                        <circle cx="27.3" cy="8.7" r="3.1" fill="#FACC15" stroke="#C8452B" stroke-width="1.6" />
                    </svg>
                    <span class="leading-none">
                        <span class="block font-display text-lg font-extrabold tracking-[-0.04em]">SobatLokal</span>
                        <span class="mt-1 block text-[10px] font-medium uppercase tracking-[0.14em] text-muted">Dashboard penjual</span>
                    </span>
                </a>

                @if ($profile)
                    <div class="mt-6 rounded-2xl border border-line bg-canvas/70 p-3.5">
                        <div class="flex items-center gap-3">
                            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">{{ initials($profile->shop_name) }}</span>
                            <div class="min-w-0">
                                <p class="truncate text-sm font-semibold leading-tight">{{ $profile->shop_name }}</p>
                                <p class="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted">
                                    <span class="h-1.5 w-1.5 rounded-full {{ $profile->is_open ? 'bg-jade' : 'bg-red-500' }}"></span>
                                    {{ $profile->is_open ? 'Sedang buka' : 'Tutup sementara' }}
                                </p>
                            </div>
                        </div>
                        <a href="{{ route('storefront', $profile) }}" target="_blank" rel="noopener" class="mt-3 flex items-center justify-between rounded-lg border border-line bg-white px-2.5 py-1.5 text-[11px] font-medium text-ink-soft hover:border-ink/25">
                            Lihat etalase
                            <x-icon name="external" class="h-3 w-3" />
                        </a>
                    </div>
                @endif

                <div class="mt-6">
                    <p class="px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Menu</p>
                    <div class="mt-2">
                        @include('dashboard._nav')
                    </div>
                </div>

                <div class="mt-auto space-y-2 pt-6">
                    <a href="{{ route('home') }}" class="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-muted hover:bg-canvas hover:text-ink">
                        <x-icon name="store" class="h-4 w-4" />
                        Kembali ke direktori
                    </a>
                    <div class="flex items-center justify-between rounded-xl bg-canvas px-3 py-2">
                        <span class="truncate text-xs font-medium text-ink-soft">{{ auth()->user()->name }}</span>
                        <form action="{{ route('logout') }}" method="POST">
                            @csrf
                            <button type="submit" class="flex items-center gap-1 text-[11px] font-medium text-muted hover:text-brand">
                                <x-icon name="logout" class="h-3.5 w-3.5" />
                                Keluar
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </aside>

        <div class="min-w-0">
            <header class="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-canvas/95 px-5 backdrop-blur lg:hidden">
                <a href="{{ route('dashboard') }}" class="flex items-center gap-2">
                    <svg viewBox="0 0 36 36" class="h-8 w-8" aria-hidden="true">
                        <rect width="36" height="36" rx="11" fill="#C8452B" />
                        <path d="M10 15.2 11.5 10h13l1.5 5.2M11.5 15.2V26h13V15.2M15.2 26v-5.6h5.6V26" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                    <span class="font-display text-base font-extrabold tracking-[-0.04em]">SobatLokal</span>
                </a>
                <button type="button" @click="nav = true" class="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-white text-ink" aria-label="Buka menu dashboard">
                    <x-icon name="menu" class="h-5 w-5" />
                </button>
            </header>

            <div class="hidden h-16 items-center justify-between border-b border-line bg-white/70 px-8 lg:flex">
                <p class="text-xs text-muted">
                    Dashboard penjual
                    <span class="mx-1.5 text-line-strong">/</span>
                    <span class="font-medium text-ink">@yield('page', 'Ringkasan')</span>
                </p>
                <div class="flex items-center gap-4">
                    <span class="text-xs text-muted">{{ now()->translatedFormat('l, j F Y') }}</span>
                    @if ($profile)
                        <a href="{{ route('storefront', $profile) }}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">
                            Lihat etalase
                            <x-icon name="external" class="h-3.5 w-3.5" />
                        </a>
                    @endif
                </div>
            </div>

            <main class="px-5 py-7 md:px-8 lg:px-10 lg:py-9">
                <x-flash />
                @yield('content')
            </main>
        </div>

        <div x-show="nav" x-cloak class="fixed inset-0 z-50 lg:hidden">
            <div class="absolute inset-0 bg-ink/40" @click="nav = false"></div>
            <div x-transition:enter="transition duration-200 ease-out" x-transition:enter-start="-translate-x-full" x-transition:enter-end="translate-x-0" class="absolute inset-y-0 left-0 flex w-[84%] max-w-xs flex-col bg-white p-5 shadow-lift">
                <div class="flex items-center justify-between">
                    <span class="font-display text-base font-extrabold tracking-[-0.04em]">SobatLokal</span>
                    <button type="button" @click="nav = false" class="flex h-9 w-9 items-center justify-center rounded-lg border border-line" aria-label="Tutup menu">
                        <x-icon name="x" class="h-4 w-4" />
                    </button>
                </div>

                @if ($profile)
                    <div class="mt-5 rounded-xl border border-line bg-canvas p-3">
                        <p class="truncate text-sm font-semibold">{{ $profile->shop_name }}</p>
                        <p class="mt-0.5 text-[11px] text-muted">{{ $profile->is_open ? 'Sedang buka' : 'Tutup sementara' }}</p>
                    </div>
                @endif

                <div class="mt-5" @click="nav = false">
                    @include('dashboard._nav')
                </div>

                <div class="mt-auto space-y-3 border-t border-line pt-4">
                    <a href="{{ route('storefront', $profile) }}" class="btn btn-outline w-full">Lihat etalase</a>
                    <form action="{{ route('logout') }}" method="POST">
                        @csrf
                        <button type="submit" class="btn btn-ghost w-full text-sm">Keluar dari akun</button>
                    </form>
                </div>
            </div>
        </div>
    </div>

    @stack('scripts')
</body>
</html>
