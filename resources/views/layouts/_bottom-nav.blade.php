<nav class="bottom-nav" aria-label="Navigasi bawah">
    <div class="mx-auto grid max-w-md grid-cols-5 items-end px-2">
        <a href="{{ route('home') }}" class="bottom-nav-link" @if (request()->routeIs('home')) aria-current="page" @endif>
            <x-icon name="home" class="h-[21px] w-[21px]" />
            Beranda
        </a>
        <a href="{{ route('home') }}#kategori" class="bottom-nav-link">
            <x-icon name="grid" class="h-[21px] w-[21px]" />
            Kategori
        </a>
        <a href="{{ auth()->check() ? route('poster.index') : route('home').'#poster-studio' }}" class="flex flex-col items-center gap-1 pb-1 text-[10px] font-semibold text-muted">
            <span class="bottom-nav-add">
                <x-icon name="plus" class="h-6 w-6" />
            </span>
            Poster
        </a>
        <a href="{{ route('home') }}#direktori" class="bottom-nav-link">
            <x-icon name="search" class="h-[21px] w-[21px]" />
            Jelajah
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
