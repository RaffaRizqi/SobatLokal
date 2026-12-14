<!DOCTYPE html>
<html lang="id" class="scroll-smooth">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>@yield('title', 'Masuk — SobatLokal')</title>
    <meta name="theme-color" content="#FAF9F6">
    <link rel="icon" href="{{ asset('favicon.svg') }}" type="image/svg+xml">
    <link rel="stylesheet" href="{{ asset('fonts/fonts.css') }}">
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="bg-canvas">
    <div class="min-h-screen lg:grid lg:grid-cols-[1.02fr_1fr]">
        <aside class="relative hidden overflow-hidden bg-ink lg:block">
            <img src="{{ asset('images/seed/hero-warung.jpg') }}" alt="" class="absolute inset-0 h-full w-full object-cover opacity-55">
            <div class="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-ink/20"></div>
            <div class="relative flex h-full flex-col justify-between p-10 text-white">
                <a href="{{ route('home') }}" class="flex items-center gap-2.5">
                    <svg viewBox="0 0 36 36" class="h-9 w-9" aria-hidden="true">
                        <rect width="36" height="36" rx="11" fill="#C8452B" />
                        <path d="M10 15.2 11.5 10h13l1.5 5.2M11.5 15.2V26h13V15.2M15.2 26v-5.6h5.6V26" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                        <circle cx="27.3" cy="8.7" r="3.1" fill="#FACC15" stroke="#C8452B" stroke-width="1.6" />
                    </svg>
                    <span class="font-display text-lg font-extrabold tracking-[-0.04em]">SobatLokal</span>
                </a>

                <div class="max-w-md">
                    <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/50">@yield('aside-label', 'Etalase UMKM sekitar')</p>
                    <p class="mt-4 font-display text-[2rem] font-bold leading-[1.15] tracking-[-0.03em]">
                        @yield('aside-title', 'Usaha kecil kamu, ketemu pembeli di sekitar.')
                    </p>
                    <p class="mt-4 text-sm leading-relaxed text-white/60">
                        @yield('aside-copy', 'Satu tempat untuk katalog, promo, poster, dan kartu QR. Tanpa biaya bulanan.')
                    </p>
                </div>

                <div class="flex items-center gap-3 text-xs text-white/50">
                    <span class="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5">
                        <span class="h-1.5 w-1.5 rounded-full bg-jade"></span>
                        Dipakai UMKM di Bandung
                    </span>
                    <span>Techcomfest 2027</span>
                </div>
            </div>
        </aside>

        <main class="flex min-h-screen flex-col px-5 py-8 sm:px-10">
            <div class="flex items-center justify-between lg:justify-end">
                <a href="{{ route('home') }}" class="flex items-center gap-2 lg:hidden">
                    <svg viewBox="0 0 36 36" class="h-8 w-8" aria-hidden="true">
                        <rect width="36" height="36" rx="11" fill="#C8452B" />
                        <path d="M10 15.2 11.5 10h13l1.5 5.2M11.5 15.2V26h13V15.2M15.2 26v-5.6h5.6V26" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                    <span class="font-display text-base font-extrabold tracking-[-0.04em]">SobatLokal</span>
                </a>
                <a href="{{ route('home') }}" class="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink">
                    <x-icon name="arrow-left" class="h-3.5 w-3.5" />
                    Kembali ke direktori
                </a>
            </div>

            <div class="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-10">
                @yield('form')
            </div>

            <p class="mx-auto w-full max-w-[420px] text-center text-[11px] leading-relaxed text-muted">
                Dengan melanjutkan, kamu setuju menggunakan layanan ini dengan wajar dan menjaga data pelanggan tetap sopan.
            </p>
        </main>
    </div>
</body>
</html>
