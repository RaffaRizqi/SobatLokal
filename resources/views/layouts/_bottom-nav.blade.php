<nav class="bottom-nav" aria-label="Navigasi bawah" x-data>
    <div class="mx-auto grid max-w-md grid-cols-5 items-end px-2">
        <a href="{{ route('home') }}" class="bottom-nav-link" @if (request()->routeIs('home')) aria-current="page" @endif>
            <x-icon name="home" class="h-[21px] w-[21px]" />
            Beranda
        </a>
        <a href="{{ route('home') }}#direktori" class="bottom-nav-link">
            <x-icon name="search" class="h-[21px] w-[21px]" />
            Jelajah
        </a>
        <a
            href="{{ route('favorites') }}"
            class="flex flex-col items-center gap-1 pb-1 text-[10px] font-semibold transition-colors"
            :class="$store.favorit.items.length ? 'text-brand' : 'text-muted'"
            @if (request()->routeIs('favorites')) aria-current="page" @endif
        >
            <span class="bottom-nav-add relative">
                <x-icon name="heart" class="h-6 w-6" />
                <span
                    x-show="$store.favorit.items.length"
                    x-cloak
                    x-text="$store.favorit.items.length"
                    class="absolute -right-1 -top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-brand bg-white px-1 text-[10px] font-extrabold leading-none text-brand"
                ></span>
            </span>
            Favorit
        </a>
        <a href="{{ auth()->check() ? route('poster.index') : route('home').'#poster-studio' }}" class="bottom-nav-link">
            <x-icon name="sparkles" class="h-[21px] w-[21px]" />
            Poster AI
        </a>
        @auth
            <a href="{{ route('dashboard') }}" class="bottom-nav-link" @if (request()->routeIs('dashboard')) aria-current="page" @endif>
                <x-icon name="user" class="h-[21px] w-[21px]" />
                Akun
            </a>
        @else
            <a href="{{ route('login') }}" class="bottom-nav-link">
                <x-icon name="user" class="h-[21px] w-[21px]" />
                Masuk
            </a>
        @endauth
    </div>
</nav>
