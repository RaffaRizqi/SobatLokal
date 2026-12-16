import { useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { Heart, Home, Image, LayoutDashboard, Menu, Search, User, X } from 'lucide-react';
import BrandLogo from './BrandLogo';
import FlashToast from './FlashToast';
import UserAvatar from './UserAvatar';
import { useFavorites } from '../lib/favorites';
import { ScrollProgressBar, useReveal } from '../lib/motion';

export default function AppLayout({ children }) {
    const { url, props } = usePage();
    const user = props.auth?.user ?? null;
    const defaultStorefrontUrl = props.defaultStorefrontUrl || '/#direktori';
    const { count: favCount } = useFavorites();

    useReveal();

    const [menuOpen, setMenuOpen] = useState(false);
    const [stuck, setStuck] = useState(false);

    useEffect(() => {
        const onScroll = () => setStuck(window.scrollY > 6);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    useEffect(() => {
        setMenuOpen(false);
    }, [url]);

    const currentPath = url.split('?')[0].split('#')[0];
    const isHome = currentPath === '/';
    const isExplore = currentPath === '/jelajah';
    const isFavorites = currentPath === '/favorit';
    const isPoster = currentPath.startsWith('/dashboard/poster-studio');
    const isLogin = currentPath === '/masuk';

    const storefrontUrl = user?.profile_slug
        ? `/toko/${user.profile_slug}`
        : defaultStorefrontUrl;
    const posterUrl = user?.role === 'umkm' ? '/dashboard/poster-studio' : '/#poster-studio';

    const isDeveloper = user?.role === 'developer';
    const isBuyer = user?.role === 'pembeli';
    const accountUrl = isDeveloper ? '/developer' : isBuyer ? '/favorit' : '/dashboard';
    const accountLabel = isDeveloper ? 'Panel Dev' : isBuyer ? 'Favorit Saya' : 'Dashboard';

    return (
        <div className="min-h-screen pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0">
            <ScrollProgressBar />
            <a
                href="#konten"
                className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-white"
            >
                Lompat ke konten
            </a>

            <header
                className={`sticky top-0 z-50 border-b border-line/80 backdrop-blur-md transition-[background-color,box-shadow] duration-300 ${
                    stuck
                        ? 'bg-white/95 shadow-[0_14px_34px_-28px_rgba(24,24,27,0.42)]'
                        : 'bg-white/90'
                }`}
            >
                <div className="section flex h-16 items-center justify-between gap-2 sm:h-[72px] sm:gap-4">
                    <Link
                        href="/"
                        className="flex min-h-11 shrink-0 items-center gap-2.5"
                        aria-label="SobatLokal, kembali ke beranda"
                    >
                        <BrandLogo
                            iconClassName="h-8 w-8 shrink-0 sm:h-9 sm:w-9"
                            wordmarkClassName="text-base sm:text-[19px]"
                            subtitle="Teman Tumbuh Usaha Lokal"
                        />
                    </Link>

                    <nav
                        className="hidden items-center md:flex md:gap-0.5 lg:gap-1.5"
                        aria-label="Navigasi utama"
                    >
                        <Link
                            href="/"
                            className="nav-link whitespace-nowrap px-2 text-[13px] lg:px-3 lg:text-sm"
                            aria-current={isHome ? 'page' : undefined}
                        >
                            Beranda
                        </Link>
                        <Link
                            href="/jelajah"
                            className="nav-link whitespace-nowrap px-2 text-[13px] lg:px-3 lg:text-sm"
                            aria-current={isExplore ? 'page' : undefined}
                        >
                            Jelajah UMKM
                        </Link>
                        <Link
                            href="/favorit"
                            className="nav-link inline-flex items-center whitespace-nowrap px-2 text-[13px] lg:px-3 lg:text-sm"
                            aria-current={isFavorites ? 'page' : undefined}
                        >
                            Favorit
                            {favCount > 0 ? (
                                <span className="ml-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold leading-none text-white">
                                    {favCount}
                                </span>
                            ) : null}
                        </Link>
                        <a
                            href={storefrontUrl}
                            className="nav-link hidden whitespace-nowrap px-2 text-[13px] lg:inline-flex lg:px-3 lg:text-sm"
                        >
                            Halaman Toko
                        </a>
                        <Link
                            href={posterUrl}
                            className="nav-link inline-flex items-center whitespace-nowrap px-2 text-[13px] lg:px-3 lg:text-sm"
                            aria-current={isPoster ? 'page' : undefined}
                        >
                            Studio Poster
                        </Link>
                    </nav>

                    <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                        <Link
                            href="/jelajah"
                            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-ink-soft transition-colors hover:bg-white hover:text-ink max-[340px]:hidden md:hidden"
                            aria-label="Cari UMKM"
                            title="Cari UMKM"
                        >
                            <Search className="h-5 w-5" />
                        </Link>
                        {user ? (
                            <>
                                <Link
                                    href={accountUrl}
                                    className="btn btn-outline btn-sm hidden whitespace-nowrap lg:inline-flex"
                                >
                                    <LayoutDashboard className="h-4 w-4" />
                                    {accountLabel}
                                </Link>
                                {(isBuyer || isDeveloper) ? (
                                    <button
                                        type="button"
                                        onClick={() => router.post('/keluar')}
                                        className="btn btn-outline btn-sm hidden whitespace-nowrap md:inline-flex"
                                    >
                                        Keluar
                                    </button>
                                ) : null}
                                <Link
                                    href="/akun/profil"
                                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-white transition-colors hover:bg-brand"
                                    aria-label="Buka profil & kata sandi"
                                    title="Profil & Sandi"
                                >
                                    <UserAvatar user={user} className="h-11 w-11" textClassName="text-xs" />
                                </Link>
                            </>
                        ) : (
                            <>
                                <Link
                                    href="/masuk"
                                    className="hidden whitespace-nowrap rounded-lg px-2 py-2 text-sm font-medium text-ink-soft transition-colors hover:text-ink sm:block lg:px-3"
                                >
                                    Masuk
                                </Link>
                                <Link
                                    href="/daftar"
                                    className="btn btn-primary btn-sm whitespace-nowrap px-2 sm:px-3 lg:px-4"
                                >
                                    <span className="sm:hidden">Daftar</span>
                                    <span className="hidden sm:inline">Tambah UMKM</span>
                                </Link>
                            </>
                        )}

                        <button
                            type="button"
                            onClick={() => setMenuOpen((prev) => !prev)}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-white text-ink transition-colors hover:border-line-strong md:hidden"
                            aria-expanded={menuOpen}
                            aria-label="Buka menu"
                        >
                            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                        </button>
                    </div>
                </div>

                {menuOpen ? (
                    <div className="border-t border-line bg-white md:hidden">
                        <div className="section flex flex-col gap-1 py-4">
                            <Link
                                href="/"
                                className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-medium hover:bg-canvas"
                            >
                                Beranda
                            </Link>
                            <Link
                                href="/jelajah"
                                className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-medium hover:bg-canvas"
                            >
                                Jelajah UMKM
                            </Link>
                            <Link
                                href="/promo"
                                className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-medium hover:bg-canvas"
                            >
                                Promo
                            </Link>
                            <Link
                                href="/lacak-pesanan"
                                className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-medium hover:bg-canvas"
                            >
                                Lacak Pesanan
                            </Link>
                            <Link
                                href="/favorit"
                                className="flex min-h-11 items-center justify-between rounded-lg px-3 py-2 text-sm font-medium hover:bg-canvas"
                            >
                                <span className="inline-flex items-center gap-2">
                                    <Heart className="h-4 w-4 text-brand" />
                                    Favorit
                                </span>
                                {favCount > 0 ? (
                                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-[11px] font-bold leading-none text-white">
                                        {favCount}
                                    </span>
                                ) : null}
                            </Link>
                            <a
                                href={storefrontUrl}
                                className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-medium hover:bg-canvas"
                            >
                                Halaman Toko
                            </a>
                            <Link
                                href={posterUrl}
                                className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-medium hover:bg-canvas"
                            >
                                Studio Poster
                            </Link>
                            <Link
                                href="/bantuan"
                                className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-medium hover:bg-canvas"
                            >
                                Tanya Jawab
                            </Link>
                            <Link
                                href="/tentang"
                                className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-medium hover:bg-canvas"
                            >
                                Tentang
                            </Link>
                            <div className="divider my-2" />
                            {user ? (
                                <>
                                    <Link href={accountUrl} className="btn btn-primary">
                                        Buka {accountLabel.toLowerCase()}
                                    </Link>
                                    <Link
                                        href="/akun/profil"
                                        className="btn btn-outline mt-1"
                                    >
                                        Profil &amp; Sandi
                                    </Link>
                                    <button
                                        type="button"
                                        onClick={() => router.post('/keluar')}
                                        className="btn btn-outline mt-1"
                                    >
                                        Keluar
                                    </button>
                                </>
                            ) : (
                                <>
                                    <Link
                                        href="/masuk"
                                        className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-medium hover:bg-canvas"
                                    >
                                        Masuk ke akun
                                    </Link>
                                    <Link href="/daftar" className="btn btn-primary mt-1">
                                        Daftar UMKM
                                    </Link>
                                    <Link
                                        href="/daftar/pelanggan"
                                        className="btn btn-outline mt-1"
                                    >
                                        Daftar Pelanggan
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                ) : null}
            </header>

            <FlashToast />

            <main id="konten" key={url} className="animate-page-enter">
                {children}
            </main>

            <footer className="mt-10 border-t border-line bg-white sm:mt-16 md:mt-24">
                <div className="section py-6 sm:py-12">
                    <div className="flex items-center justify-between gap-4 md:hidden">
                        <BrandLogo iconClassName="h-7 w-7 shrink-0" wordmarkClassName="text-base" />
                    </div>
                    <nav className="mt-4 grid grid-cols-2 gap-x-5 border-y border-line py-2 text-sm font-medium text-ink-soft md:hidden" aria-label="Tautan footer">
                        <Link href="/jelajah" className="flex min-h-11 items-center hover:text-brand">Jelajah UMKM</Link>
                        <Link href="/promo" className="flex min-h-11 items-center hover:text-brand">Promo</Link>
                        <Link href="/lacak-pesanan" className="flex min-h-11 items-center hover:text-brand">Lacak pesanan</Link>
                        <Link href="/bantuan" className="flex min-h-11 items-center hover:text-brand">Pusat bantuan</Link>
                        <Link href="/daftar" className="col-span-2 flex min-h-11 items-center hover:text-brand">Daftarkan usaha</Link>
                    </nav>
                    <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
                        <div className="hidden md:block">
                            <BrandLogo
                                iconClassName="h-8 w-8 shrink-0"
                                wordmarkClassName="text-lg"
                            />
                            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
                                Ruang bertemu untuk usaha kecil dan pembeli di sekitarnya. Etalase,
                                katalog, poster promosi, semuanya bisa diurus dari satu dashboard.
                            </p>
                        </div>
                        <div className="hidden md:block">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                                Untuk pembeli
                            </p>
                            <ul className="mt-4 space-y-2.5 text-sm">
                                <li>
                                    <Link href="/jelajah" className="text-ink-soft hover:text-brand">
                                        Jelajah UMKM
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/promo" className="text-ink-soft hover:text-brand">
                                        Promo
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href="/lacak-pesanan"
                                        className="text-ink-soft hover:text-brand"
                                    >
                                        Lacak Pesanan
                                    </Link>
                                </li>
                                <li>
                                    <a href="/#cara-kerja" className="text-ink-soft hover:text-brand">
                                        Cara memesan
                                    </a>
                                </li>
                                <li>
                                    <a
                                        href="/#poster-studio"
                                        className="text-ink-soft hover:text-brand"
                                    >
                                        Lihat poster contoh
                                    </a>
                                </li>
                                <li>
                                    <Link href="/bantuan" className="text-ink-soft hover:text-brand">
                                        Tanya Jawab
                                    </Link>
                                </li>
                                {isBuyer ? (
                                    <li>
                                        <Link
                                            href="/akun/profil"
                                            className="text-ink-soft hover:text-brand"
                                        >
                                            Profil &amp; Sandi
                                        </Link>
                                    </li>
                                ) : null}
                            </ul>
                        </div>
                        <div className="hidden md:block">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                                Untuk pemilik usaha
                            </p>
                            <ul className="mt-4 space-y-2.5 text-sm">
                                <li>
                                    <Link href="/daftar" className="text-ink-soft hover:text-brand">
                                        Buat etalase gratis
                                    </Link>
                                </li>
                                <li>
                                    <a href="/masuk-demo" className="text-ink-soft hover:text-brand">
                                        Coba akun demo
                                    </a>
                                </li>
                                <li>
                                    <Link href="/masuk" className="text-ink-soft hover:text-brand">
                                        Masuk ke dashboard
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/tentang" className="text-ink-soft hover:text-brand">
                                        Tentang
                                    </Link>
                                </li>
                            </ul>
                        </div>
                    </div>
                    <div className="mt-4 flex flex-col gap-1 border-t border-line pt-3 text-[11px] leading-relaxed text-muted sm:mt-10 sm:gap-3 sm:pt-6 sm:text-xs md:flex-row md:items-center md:justify-between">
                        <p>
                            Dibuat untuk Techcomfest 2027 · Sub-Tema 2, Ekonomi &amp; Pemberdayaan
                            Digital.
                        </p>
                        <p>Mendukung SDG 8: pekerjaan layak dan pertumbuhan ekonomi.</p>
                    </div>
                </div>
            </footer>

            <nav className="bottom-nav md:hidden" aria-label="Navigasi bawah">
                <div className="mx-auto grid h-16 max-w-md grid-cols-5 items-center gap-1 px-2">
                    <Link
                        href="/"
                        className="bottom-nav-link"
                        aria-current={isHome ? 'page' : undefined}
                    >
                        <Home className="h-5 w-5" />
                        <span>Beranda</span>
                    </Link>
                    <Link
                        href="/jelajah"
                        className="bottom-nav-link"
                        aria-current={isExplore ? 'page' : undefined}
                    >
                        <Search className="h-5 w-5" />
                        <span>Jelajah</span>
                    </Link>
                    <Link
                        href="/favorit"
                        className="bottom-nav-link"
                        aria-current={isFavorites ? 'page' : undefined}
                    >
                        <span className="relative inline-flex items-center justify-center">
                            <Heart className="h-5 w-5" />
                            {favCount > 0 ? (
                                <span className="absolute -right-2.5 -top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[9px] font-bold leading-none text-white ring-2 ring-white">
                                    {favCount}
                                </span>
                            ) : null}
                        </span>
                        <span>Favorit</span>
                    </Link>
                    <Link
                        href={posterUrl}
                        className="bottom-nav-link"
                        aria-current={isPoster ? 'page' : undefined}
                    >
                        <Image className="h-5 w-5" />
                        <span>Poster</span>
                    </Link>
                    {user ? (
                        <Link
                            href={accountUrl}
                            className="bottom-nav-link"
                            aria-current={
                                currentPath.startsWith('/dashboard') ||
                                currentPath.startsWith('/developer')
                                    ? 'page'
                                    : undefined
                            }
                        >
                            <User className="h-5 w-5" />
                            <span>{isDeveloper ? 'Dev' : 'Akun'}</span>
                        </Link>
                    ) : (
                        <Link
                            href="/masuk"
                            className="bottom-nav-link"
                            aria-current={isLogin ? 'page' : undefined}
                        >
                            <User className="h-5 w-5" />
                            <span>Masuk</span>
                        </Link>
                    )}
                </div>
            </nav>
        </div>
    );
}
