<!DOCTYPE html>
<html lang="id" class="scroll-smooth">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title inertia>{{ config('app.name', 'SobatLokal') }} - Etalase UMKM di sekitarmu</title>
    <meta name="description" content="Temukan warung, jasa jahit, dan kerajinan tetangga sendiri. Setiap etalase dikelola langsung oleh pemiliknya.">
    <meta name="theme-color" content="#FAF9F6">
    <link rel="canonical" href="{{ url()->current() }}">
    <meta property="og:title" content="SobatLokal - Etalase UMKM di sekitarmu">
    <meta property="og:description" content="Direktori UMKM lokal, etalase digital instan, dan pembuat poster promosi dalam satu tempat.">
    <meta property="og:type" content="website">
    <meta property="og:url" content="{{ url()->current() }}">
    <meta property="og:image" content="{{ asset('images/seed/hero-warung.jpg') }}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="SobatLokal - Etalase UMKM di sekitarmu">
    <meta name="twitter:description" content="Direktori UMKM lokal, etalase digital instan, dan pembuat poster promosi dalam satu tempat.">
    <meta name="twitter:image" content="{{ asset('images/seed/hero-warung.jpg') }}">
    <link rel="icon" href="{{ asset('favicon.svg') }}" type="image/svg+xml">
    <link rel="preload" href="{{ asset('fonts/fonts.css') }}" as="style">
    <link rel="stylesheet" href="{{ asset('fonts/fonts.css') }}">
    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/app.jsx'])
    @if (!request()->routeIs('storefront', 'storefront.subdomain'))
    @php
        $headSchemaJson = json_encode([
            '@context' => 'https://schema.org',
            '@graph' => [
                [
                    '@type' => 'WebSite',
                    'name' => 'SobatLokal',
                    'url' => url('/'),
                    'potentialAction' => [
                        '@type' => 'SearchAction',
                        'target' => url('/').'?q={search_term_string}',
                        'query-input' => 'required name=search_term_string',
                    ],
                ],
                [
                    '@type' => 'Organization',
                    'name' => 'SobatLokal',
                    'url' => url('/'),
                    'logo' => asset('favicon.svg'),
                ],
            ],
        ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    @endphp
    <script type="application/ld+json">{!! $headSchemaJson !!}</script>
    @endif
    <noscript><style>.boot-splash { display: none !important; }</style></noscript>
    @inertiaHead
</head>
<body class="min-h-screen bg-canvas font-sans text-ink antialiased">
    <div id="boot-splash" class="boot-splash" aria-hidden="true">
        <div class="boot-splash__card">
            <span style="display:flex;align-items:center;gap:10px">
                <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
                    <rect width="40" height="40" rx="12" fill="#D92332"/>
                    <g transform="translate(8 8)" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M6 7h12l1 13H5L6 7z" fill="#FFFFFF" fill-opacity="0.15"/>
                        <path d="M9 7V5a3 3 0 0 1 6 0v2"/>
                        <path d="M9 12h6M10 15h4"/>
                    </g>
                </svg>
                <span style="font-family:'Plus Jakarta Sans','Inter',sans-serif;font-weight:800;font-size:22px;letter-spacing:-0.04em;color:#18181B">Sobat<span style="color:#D92332">Lokal</span></span>
            </span>
            <span style="font-size:10px;font-weight:500;letter-spacing:0.16em;text-transform:uppercase;color:#6F6B66">Teman Tumbuh Usaha Lokal</span>
            <div class="boot-splash__bar"><span></span></div>
        </div>
    </div>
    <script>
        (function () {
            var splash = document.getElementById('boot-splash');
            if (!splash) return;
            var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            var seen = false;
            try { seen = window.sessionStorage.getItem('sobatlokal:booted') === '1'; } catch (e) {}
            if (reduce || seen) { splash.remove(); return; }
            try { window.sessionStorage.setItem('sobatlokal:booted', '1'); } catch (e) {}
            window.setTimeout(function () { splash.classList.add('is-leaving'); }, 380);
            window.setTimeout(function () { splash.remove(); }, 640);
        })();
    </script>
    @inertia
</body>
</html>