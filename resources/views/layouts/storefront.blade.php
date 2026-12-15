<!DOCTYPE html>
<html lang="id" class="scroll-smooth">
<head>
    <script>document.documentElement.classList.add('js');</script>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>{{ $umkm->shop_name }} — {{ config('umkm.categories')[$umkm->category]['label'] ?? 'UMKM' }} di {{ Str::afterLast($umkm->address ?: 'Indonesia', ', ') }} | SobatLokal</title>
    <meta name="description" content="{{ Str::limit($umkm->description ?: $umkm->shop_name.' di '.($umkm->address ?: 'Indonesia').'. Lihat katalog, promo, dan pesan langsung lewat WhatsApp.', 155) }}">
    <meta name="theme-color" content="{{ $umkm->accent_color }}">
    <link rel="canonical" href="{{ route('storefront', $umkm) }}">
    <meta property="og:type" content="business.business">
    <meta property="og:title" content="{{ $umkm->shop_name }} — SobatLokal">
    <meta property="og:description" content="{{ Str::limit($umkm->description ?: 'Lihat katalog dan promo '.$umkm->shop_name.'.', 150) }}">
    <meta property="og:url" content="{{ route('storefront', $umkm) }}">
    @if ($umkm->coverImage())
        <meta property="og:image" content="{{ $umkm->coverImage() }}">
    @endif
    <link rel="icon" href="{{ asset('favicon.svg') }}" type="image/svg+xml">
    <link rel="stylesheet" href="{{ asset('fonts/fonts.css') }}">
    @vite(['resources/css/app.css', 'resources/js/app.js'])

    @php
        $schema = array_filter([
            '@context' => 'https://schema.org',
            '@type' => 'LocalBusiness',
            'name' => $umkm->shop_name,
            'description' => $umkm->description,
            'image' => $umkm->coverImage(),
            'url' => route('storefront', $umkm),
            'telephone' => '+'.$umkm->cleanWaNumber(),
            'address' => $umkm->address ? [
                '@type' => 'PostalAddress',
                'streetAddress' => $umkm->address,
                'addressCountry' => 'ID',
            ] : null,
            'geo' => $umkm->lat ? [
                '@type' => 'GeoCoordinates',
                'latitude' => $umkm->lat,
                'longitude' => $umkm->lng,
            ] : null,
            'aggregateRating' => $umkm->reviews_avg_rating ? [
                '@type' => 'AggregateRating',
                'ratingValue' => round((float) $umkm->reviews_avg_rating, 1),
                'reviewCount' => $umkm->reviews->count(),
            ] : null,
        ]);
    @endphp
    <script type="application/ld+json">{!! json_encode($schema, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) !!}</script>
    @stack('head')
</head>
<body class="@yield('body-class', 'bg-white text-ink') pb-24 md:pb-0">
    @yield('content')
    <x-flash />
    @stack('scripts')
</body>
</html>
