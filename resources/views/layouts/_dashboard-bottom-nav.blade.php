<nav class="bottom-nav" aria-label="Navigasi dashboard bawah">
    <div class="mx-auto grid max-w-md grid-cols-5 items-end px-2">
        <a href="{{ route('dashboard') }}" class="bottom-nav-link" @if (request()->routeIs('dashboard')) aria-current="page" @endif>
            <x-icon name="home" class="h-[21px] w-[21px]" />
            Ringkasan
        </a>
        <a href="{{ route('products.index') }}" class="bottom-nav-link" @if (request()->routeIs('products.*')) aria-current="page" @endif>
            <x-icon name="package" class="h-[21px] w-[21px]" />
            Produk
        </a>
        <a href="{{ route('poster.index') }}" class="flex flex-col items-center gap-1 pb-1 text-[10px] font-semibold text-muted">
            <span class="bottom-nav-add">
                <x-icon name="plus" class="h-6 w-6" />
            </span>
            Poster
        </a>
        <a href="{{ route('reviews.index') }}" class="bottom-nav-link" @if (request()->routeIs('reviews.*')) aria-current="page" @endif>
            <x-icon name="message" class="h-[21px] w-[21px]" />
            Ulasan
        </a>
        <a href="{{ route('settings.edit') }}" class="bottom-nav-link" @if (request()->routeIs('settings.*')) aria-current="page" @endif>
            <x-icon name="settings" class="h-[21px] w-[21px]" />
            Atur
        </a>
    </div>
</nav>
