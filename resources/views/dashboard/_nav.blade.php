@php
    $items = [
        ['route' => 'dashboard', 'active' => request()->routeIs('dashboard'), 'icon' => 'layout', 'label' => 'Ringkasan'],
        ['route' => 'products.index', 'active' => request()->routeIs('products.*'), 'icon' => 'package', 'label' => 'Produk & promo'],
        ['route' => 'reviews.index', 'active' => request()->routeIs('reviews.*'), 'icon' => 'message', 'label' => 'Ulasan pembeli'],
        ['route' => 'poster.index', 'active' => request()->routeIs('poster.*'), 'icon' => 'sparkles', 'label' => 'Poster Studio'],
        ['route' => 'settings.edit', 'active' => request()->routeIs('settings.edit'), 'icon' => 'settings', 'label' => 'Pengaturan toko'],
        ['route' => 'settings.qr', 'active' => request()->routeIs('settings.qr'), 'icon' => 'qr', 'label' => 'Kartu QR'],
    ];
@endphp

<nav class="space-y-1" aria-label="Navigasi dashboard">
    @foreach ($items as $item)
        <a
            href="{{ route($item['route']) }}"
            class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors {{ $item['active'] ? 'bg-ink text-white' : 'text-ink-soft hover:bg-canvas hover:text-ink' }}"
        >
            <x-icon :name="$item['icon']" class="h-[18px] w-[18px] shrink-0 {{ $item['active'] ? 'text-white' : 'text-muted' }}" />
            {{ $item['label'] }}
            @if ($item['route'] === 'poster.index')
                <span class="ml-auto rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider {{ $item['active'] ? 'bg-white/15 text-white' : 'bg-brand-soft text-brand' }}">Baru</span>
            @endif
        </a>
    @endforeach
</nav>
