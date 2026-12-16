import { useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    BarChart3,
    HelpCircle,
    LayoutDashboard,
    LogOut,
    Menu,
    ShieldCheck,
    ShoppingBag,
    Store,
    UserCog,
    Users,
    X,
} from 'lucide-react';
import BrandLogo from './BrandLogo';
import FlashToast from './FlashToast';
import { initials } from '../lib/format';

const NAV_ITEMS = [
    {
        href: '/developer',
        match: (p) => p === '/developer',
        icon: LayoutDashboard,
        label: 'Ringkasan',
    },
    {
        href: '/developer/pengguna',
        match: (p) => p.startsWith('/developer/pengguna'),
        icon: Users,
        label: 'Pengguna',
    },
    {
        href: '/developer/pesanan',
        match: (p) => p.startsWith('/developer/pesanan'),
        icon: ShoppingBag,
        label: 'Pesanan',
    },
    {
        href: '/developer/laporan',
        match: (p) => p.startsWith('/developer/laporan'),
        icon: BarChart3,
        label: 'Laporan',
    },
    {
        href: '/akun/profil',
        match: (p) => p.startsWith('/akun/profil'),
        icon: UserCog,
        label: 'Profil & Sandi',
    },
    {
        href: '/bantuan',
        match: (p) => p.startsWith('/bantuan'),
        icon: HelpCircle,
        label: 'Tanya Jawab',
    },
    {
        href: '/',
        match: (p) => p === '/',
        icon: Store,
        label: 'Lihat Direktori',
    },
];

export default function DeveloperLayout({ pageTitle = 'Panel Developer', children }) {
    const { url, props } = usePage();
    const user = props.auth?.user ?? null;
    const [drawerOpen, setDrawerOpen] = useState(false);

    useEffect(() => {
        setDrawerOpen(false);
    }, [url]);

    const currentPath = url.split('?')[0].split('#')[0];

    const todayLabel = new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(new Date());

    const renderNavLinks = (onNavigate) => (
        <nav className="space-y-1" aria-label="Navigasi panel developer">
            {NAV_ITEMS.map((item) => {
                const active = item.match(currentPath);
                const Icon = item.icon;
                return (
                    <Link
                        key={item.href}
                        href={item.href}
                        onClick={onNavigate}
                        className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                            active
                                ? 'bg-ink text-white'
                                : 'text-ink-soft hover:bg-canvas hover:text-ink'
                        }`}
                    >
                        <Icon
                            className={`h-[18px] w-[18px] shrink-0 ${
                                active ? 'text-white' : 'text-muted'
                            }`}
                        />
                        <span className="truncate">{item.label}</span>
                    </Link>
                );
            })}
        </nav>
    );

    return (
        <div className="min-h-screen bg-canvas lg:flex">
            <aside className="sticky top-0 hidden h-screen border-r border-line bg-white lg:flex lg:w-64 lg:shrink-0 lg:flex-col">
                <div className="flex h-full flex-col overflow-y-auto p-5">
                    <Link href="/" className="flex items-center gap-2.5 px-1">
                        <BrandLogo
                            wordmarkClassName="text-lg"
                            subtitle="Panel Developer"
                            subtitleClassName="mt-1 block text-[10px] font-medium uppercase tracking-[0.14em] text-muted"
                        />
                    </Link>

                    <Link
                        href="/akun/profil"
                        className="mt-6 block rounded-2xl border border-line bg-canvas/70 p-3.5 transition-colors hover:border-ink/25 hover:bg-canvas"
                        aria-label="Buka profil & kata sandi"
                    >
                        <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">
                                {user ? initials(user.name) : 'DV'}
                            </span>
                            <div className="min-w-0">
                                <p className="truncate text-sm font-semibold leading-tight text-ink">
                                    {user?.name || 'Developer'}
                                </p>
                                <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-brand">
                                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                                    <span>Administrator</span>
                                </p>
                            </div>
                        </div>
                    </Link>

                    <div className="mt-6">
                        <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                            Menu
                        </p>
                        <div className="mt-2">{renderNavLinks()}</div>
                    </div>

                    <div className="mt-auto space-y-2 border-t border-line pt-4">
                        <button
                            type="button"
                            onClick={() => router.post('/keluar')}
                            className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink-soft transition-colors hover:bg-brand-soft hover:text-brand"
                        >
                            <LogOut className="h-4 w-4 shrink-0" />
                            <span>Keluar</span>
                        </button>
                    </div>
                </div>
            </aside>

            <div className="min-w-0 flex-1">
                <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-line bg-white/95 px-3 backdrop-blur sm:px-6 lg:hidden">
                    <Link href="/developer" className="flex min-h-11 min-w-0 items-center gap-2">
                        <BrandLogo
                            iconClassName="h-8 w-8 shrink-0"
                            wordmarkClassName="text-base"
                            subtitle="Panel Developer"
                            subtitleClassName="mt-0.5 block text-[10px] font-medium text-muted"
                        />
                    </Link>
                    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                        {user ? (
                            <Link
                                href="/akun/profil"
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-white transition-colors hover:bg-brand"
                                aria-label="Buka profil & kata sandi"
                                title="Profil & Sandi"
                            >
                                {initials(user.name)}
                            </Link>
                        ) : null}
                        <button
                            type="button"
                            onClick={() => setDrawerOpen(true)}
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-white text-ink transition-colors hover:border-ink/30 active:scale-[0.98]"
                            aria-label="Buka menu panel developer"
                        >
                            <Menu className="h-5 w-5" />
                        </button>
                    </div>
                </header>

                <div className="hidden h-16 items-center justify-between border-b border-line bg-white/70 px-8 lg:flex">
                    <p className="text-xs text-muted">
                        Panel Developer
                        <span className="mx-1.5 text-line-strong">/</span>
                        <span className="font-medium text-ink">{pageTitle}</span>
                    </p>
                    <div className="flex items-center gap-4">
                        <span className="text-xs text-muted">{todayLabel}</span>
                        <Link href="/" className="btn btn-outline btn-sm whitespace-nowrap">
                            <Store className="h-3.5 w-3.5" />
                            Lihat Direktori
                        </Link>
                        {user ? (
                            <Link
                                href="/akun/profil"
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-white transition-colors hover:bg-brand"
                                aria-label="Buka profil & kata sandi"
                                title={`${user.name} · Profil & Sandi`}
                            >
                                {initials(user.name)}
                            </Link>
                        ) : null}
                    </div>
                </div>

                <main
                    key={url}
                    className="animate-page-enter px-4 pb-28 pt-6 sm:px-5 md:px-8 lg:px-10 lg:pb-10 lg:pt-8"
                >
                    <FlashToast />
                    {children}
                </main>
            </div>

            {drawerOpen ? (
                <div className="fixed inset-0 z-[60] lg:hidden">
                    <div
                        className="absolute inset-0 bg-ink/40"
                        onClick={() => setDrawerOpen(false)}
                    />
                    <div className="absolute inset-y-0 left-0 flex w-[84%] max-w-xs flex-col overflow-y-auto bg-white p-5 shadow-lift">
                        <div className="flex items-center justify-between gap-2">
                            <Link href="/developer" className="flex min-h-11 items-center gap-2">
                                <BrandLogo
                                    iconClassName="h-8 w-8 shrink-0"
                                    wordmarkClassName="text-base"
                                />
                            </Link>
                            <button
                                type="button"
                                onClick={() => setDrawerOpen(false)}
                                className="flex h-11 w-11 items-center justify-center rounded-xl border border-line text-ink"
                                aria-label="Tutup menu"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        {user ? (
                            <Link
                                href="/akun/profil"
                                onClick={() => setDrawerOpen(false)}
                                className="mt-5 flex items-center gap-3 rounded-xl border border-line bg-canvas p-3 transition-colors hover:border-ink/25"
                                aria-label="Buka profil & kata sandi"
                            >
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">
                                    {initials(user.name)}
                                </span>
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-ink">
                                        {user.name}
                                    </p>
                                    <p className="mt-0.5 truncate text-[11px] font-medium text-brand">
                                        Administrator · {user.email}
                                    </p>
                                </div>
                            </Link>
                        ) : null}

                        <div className="mt-5">{renderNavLinks(() => setDrawerOpen(false))}</div>

                        <div className="mt-auto space-y-2 border-t border-line pt-4">
                            <button
                                type="button"
                                onClick={() => router.post('/keluar')}
                                className="btn btn-outline min-h-[44px] w-full text-sm text-brand"
                            >
                                <LogOut className="h-4 w-4" />
                                Keluar dari akun
                            </button>
                        </div>
                    </div>
                </div>
            ) : null}

            <nav className="bottom-nav md:hidden" aria-label="Navigasi developer bawah">
                <div className="mx-auto grid h-16 max-w-md grid-cols-5 items-center gap-1 px-2">
                    <Link
                        href="/developer"
                        className="bottom-nav-link"
                        aria-current={currentPath === '/developer' ? 'page' : undefined}
                    >
                        <LayoutDashboard className="h-5 w-5" />
                        <span>Ringkasan</span>
                    </Link>
                    <Link
                        href="/developer/pengguna"
                        className="bottom-nav-link"
                        aria-current={currentPath.startsWith('/developer/pengguna') ? 'page' : undefined}
                    >
                        <Users className="h-5 w-5" />
                        <span>Pengguna</span>
                    </Link>
                    <Link
                        href="/developer/pesanan"
                        className="bottom-nav-link"
                        aria-current={currentPath.startsWith('/developer/pesanan') ? 'page' : undefined}
                    >
                        <ShoppingBag className="h-5 w-5" />
                        <span>Pesanan</span>
                    </Link>
                    <Link
                        href="/developer/laporan"
                        className="bottom-nav-link"
                        aria-current={currentPath.startsWith('/developer/laporan') ? 'page' : undefined}
                    >
                        <BarChart3 className="h-5 w-5" />
                        <span>Laporan</span>
                    </Link>
                    <Link
                        href="/"
                        className="bottom-nav-link"
                        aria-current={currentPath === '/' ? 'page' : undefined}
                    >
                        <Store className="h-5 w-5" />
                        <span>Direktori</span>
                    </Link>
                </div>
            </nav>
        </div>
    );
}
