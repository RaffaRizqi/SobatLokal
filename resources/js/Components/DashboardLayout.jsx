import { useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    BarChart3,
    BookOpen,
    Calculator,
    ExternalLink,
    HelpCircle,
    Home,
    Image,
    Images,
    LayoutDashboard,
    LogOut,
    Menu,
    MessageSquare,
    Package,
    QrCode,
    Settings,
    ShoppingBag,
    Store,
    User,
    X,
} from 'lucide-react';
import BrandLogo from './BrandLogo';
import FlashToast from './FlashToast';
import UserAvatar from './UserAvatar';
import FloatingBusinessAssistant from './FloatingBusinessAssistant';
import { initials } from '../lib/format';
import { useReveal } from '../lib/motion';

const NAV_ITEMS = [
    { href: '/dashboard', match: (p) => p === '/dashboard', icon: LayoutDashboard, label: 'Ringkasan' },
    {
        href: '/kasir',
        match: (p) => p.startsWith('/kasir'),
        icon: Calculator,
        label: 'Kasir',
        badge: 'Baru',
    },
    {
        href: '/dashboard/pesanan',
        match: (p) => p.startsWith('/dashboard/pesanan'),
        icon: ShoppingBag,
        label: 'Pesanan',
    },
    {
        href: '/dashboard/produk',
        match: (p) => p.startsWith('/dashboard/produk'),
        icon: Package,
        label: 'Produk & promo',
    },
    {
        href: '/dashboard/ulasan',
        match: (p) => p.startsWith('/dashboard/ulasan'),
        icon: MessageSquare,
        label: 'Ulasan pembeli',
    },
    {
        href: '/dashboard/analitik',
        match: (p) => p.startsWith('/dashboard/analitik'),
        icon: BarChart3,
        label: 'Analitik',
    },
    {
        href: '/dashboard/asisten',
        match: (p) => p.startsWith('/dashboard/asisten'),
        icon: MessageSquare,
        label: 'AI Asisten',
        badge: 'Baru',
    },
    {
        href: '/dashboard/poster-studio',
        match: (p) => p.startsWith('/dashboard/poster-studio'),
        icon: Image,
        label: 'Poster Studio',
        badge: 'Baru',
    },
    {
        href: '/dashboard/poster',
        match: (p) => p === '/dashboard/poster',
        icon: Images,
        label: 'Galeri Poster',
    },
    {
        href: '/dashboard/panduan',
        match: (p) => p.startsWith('/dashboard/panduan'),
        icon: BookOpen,
        label: 'Panduan',
    },
    {
        href: '/dashboard/pengaturan',
        match: (p) => p === '/dashboard/pengaturan',
        icon: Settings,
        label: 'Pengaturan toko',
    },
    {
        href: '/dashboard/pengaturan/kartu-qr',
        match: (p) => p === '/dashboard/pengaturan/kartu-qr',
        icon: QrCode,
        label: 'Kartu QR',
    },
    {
        href: '/akun/profil',
        match: (p) => p.startsWith('/akun/profil'),
        icon: User,
        label: 'Profil & Sandi',
    },
    {
        href: '/bantuan',
        match: (p) => p.startsWith('/bantuan'),
        icon: HelpCircle,
        label: 'Tanya Jawab',
    },
];

export default function DashboardLayout({ pageTitle = 'Ringkasan', profile = null, children }) {
    const { url, props } = usePage();
    const user = props.auth?.user ?? null;
    const activeProfile = profile ?? props.profile ?? props.shopProfile ?? null;
    const storefrontHref = activeProfile?.slug
        ? `/toko/${activeProfile.slug}`
        : user?.profile_slug
          ? `/toko/${user.profile_slug}`
          : null;

    const [drawerOpen, setDrawerOpen] = useState(false);

    useReveal();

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
        <nav className="space-y-1" aria-label="Navigasi dashboard">
            {NAV_ITEMS.map((item) => {
                const active = item.match(currentPath);
                const Icon = item.icon;
                return (
                    <Link
                        key={item.href}
                        href={item.href}
                        onClick={onNavigate}
                        className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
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
                        {item.label}
                        {item.badge ? (
                            <span
                                className={`ml-auto rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                                    active ? 'bg-white/15 text-white' : 'bg-brand-soft text-brand'
                                }`}
                            >
                                {item.badge}
                            </span>
                        ) : null}
                    </Link>
                );
            })}
        </nav>
    );

    return (
        <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[268px_minmax(0,1fr)]">
            <aside className="sticky top-0 hidden h-screen border-r border-line bg-white lg:flex lg:flex-col">
                <div className="flex h-full flex-col overflow-y-auto p-5">
                    <Link href="/" className="flex items-center gap-2.5 px-1">
                        <BrandLogo
                            wordmarkClassName="text-lg"
                            subtitle="Dashboard penjual"
                            subtitleClassName="mt-1 block text-[10px] font-medium uppercase tracking-[0.14em] text-muted"
                        />
                    </Link>

                    {activeProfile ? (
                        <div className="mt-6 rounded-2xl border border-line bg-canvas/70 p-3.5">
                            <div className="flex items-center gap-3">
                                {activeProfile.logo_url ? (
                                    <img
                                        src={activeProfile.logo_url}
                                        alt={`Logo ${activeProfile.shop_name}`}
                                        className="h-10 w-10 shrink-0 rounded-full object-cover"
                                        loading="lazy"
                                    />
                                ) : (
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">
                                        {initials(activeProfile.shop_name)}
                                    </span>
                                )}
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold leading-tight">
                                        {activeProfile.shop_name}
                                    </p>
                                    <p className="mt-0.5 flex items-center gap-1.5 text-[11px]">
                                        <span
                                            className={
                                                activeProfile.is_open
                                                    ? 'text-emerald-700'
                                                    : 'text-red-600'
                                            }
                                        >
                                            {activeProfile.is_open
                                                ? 'Sedang buka'
                                                : 'Tutup sementara'}
                                        </span>
                                    </p>
                                </div>
                            </div>
                            {storefrontHref ? (
                                <a
                                    href={storefrontHref}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-3 flex items-center justify-between rounded-lg border border-line bg-white px-2.5 py-1.5 text-[11px] font-medium text-ink-soft hover:border-ink/25"
                                >
                                    Lihat etalase
                                    <ExternalLink className="h-3 w-3" />
                                </a>
                            ) : null}
                        </div>
                    ) : null}

                    <div className="mt-6">
                        <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                            Menu
                        </p>
                        <div className="mt-2">{renderNavLinks()}</div>
                    </div>

                    <div className="mt-auto space-y-2 pt-6">
                        <Link
                            href="/"
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-muted hover:bg-canvas hover:text-ink"
                        >
                            <Store className="h-4 w-4" />
                            Kembali ke direktori
                        </Link>
                        {user ? (
                            <div className="flex items-center justify-between gap-2 rounded-xl bg-canvas px-3 py-2">
                                <Link
                                    href="/akun/profil"
                                    className="flex min-w-0 items-center gap-2 rounded-lg py-0.5 text-ink-soft transition-colors hover:text-ink"
                                    aria-label="Profil & Sandi"
                                    title="Profil & Sandi"
                                >
                                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-[10px] font-bold text-white">
                                        <UserAvatar user={user} className="h-7 w-7" textClassName="text-[10px]" />
                                    </span>
                                    <span className="truncate text-xs font-medium">
                                        {user.name}
                                    </span>
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => router.post('/keluar')}
                                    className="flex shrink-0 items-center gap-1 text-[11px] font-medium text-muted hover:text-brand"
                                >
                                    <LogOut className="h-3.5 w-3.5" />
                                    Keluar
                                </button>
                            </div>
                        ) : null}
                    </div>
                </div>
            </aside>

            <div className="min-w-0">
                <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-line bg-white/95 px-3 backdrop-blur sm:px-6 lg:hidden">
                    <Link href="/dashboard" className="flex min-h-11 min-w-0 items-center gap-2">
                        <BrandLogo iconClassName="h-8 w-8 shrink-0" wordmarkClassName="text-base" />
                    </Link>
                    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                        {user ? (
                            <Link
                                href="/akun/profil"
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-white transition-colors hover:bg-brand"
                                aria-label="Profil & Sandi"
                                title="Profil & Sandi"
                            >
                                <UserAvatar user={user} className="h-11 w-11" />
                            </Link>
                        ) : null}
                        <button
                            type="button"
                            onClick={() => setDrawerOpen(true)}
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-white text-ink transition-colors hover:border-ink/30 active:scale-[0.98]"
                            aria-label="Buka menu dashboard"
                        >
                            <Menu className="h-5 w-5" />
                        </button>
                    </div>
                </header>

                <div className="hidden h-16 items-center justify-between border-b border-line bg-white/70 px-8 lg:flex">
                    <p className="text-xs text-muted">
                        Dashboard penjual
                        <span className="mx-1.5 text-line-strong">/</span>
                        <span className="font-medium text-ink">{pageTitle}</span>
                    </p>
                    <div className="flex items-center gap-4">
                        <span className="text-xs text-muted">{todayLabel}</span>
                        {storefrontHref ? (
                            <a
                                href={storefrontHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-outline btn-sm"
                            >
                                Lihat etalase
                                <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                        ) : null}
                        {user ? (
                            <Link
                                href="/akun/profil"
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-white transition-colors hover:bg-brand"
                                aria-label="Profil & Sandi"
                                title={`${user.name} · Profil & Sandi`}
                            >
                                <UserAvatar user={user} className="h-9 w-9" />
                            </Link>
                        ) : null}
                    </div>
                </div>

                <main
                    key={url}
                    className="animate-page-enter px-4 pb-28 pt-6 sm:px-5 md:px-8 lg:px-10 lg:pb-9 lg:pt-9"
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
                            <Link href="/dashboard" className="flex min-h-11 items-center gap-2">
                                <BrandLogo
                                    iconClassName="h-8 w-8 shrink-0"
                                    wordmarkClassName="text-base"
                                />
                            </Link>
                            <button
                                type="button"
                                onClick={() => setDrawerOpen(false)}
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line text-ink transition-colors hover:border-ink/30"
                                aria-label="Tutup menu"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        {activeProfile ? (
                            <div className="mt-5 rounded-xl border border-line bg-canvas p-3">
                                <p className="truncate text-sm font-semibold">
                                    {activeProfile.shop_name}
                                </p>
                                <p
                                    className={`mt-0.5 text-[11px] ${
                                        activeProfile.is_open ? 'text-emerald-700' : 'text-red-600'
                                    }`}
                                >
                                    {activeProfile.is_open ? 'Sedang buka' : 'Tutup sementara'}
                                </p>
                            </div>
                        ) : null}

                        <div className="mt-5">{renderNavLinks(() => setDrawerOpen(false))}</div>

                        <div className="mt-auto space-y-3 border-t border-line pt-4">
                            {storefrontHref ? (
                                <a href={storefrontHref} className="btn btn-outline w-full">
                                    Lihat etalase
                                </a>
                            ) : null}
                            <button
                                type="button"
                                onClick={() => router.post('/keluar')}
                                className="btn btn-ghost w-full text-sm"
                            >
                                Keluar dari akun
                            </button>
                        </div>
                    </div>
                </div>
            ) : null}

            {user?.role === 'umkm' ? (
                <FloatingBusinessAssistant
                    shopName={activeProfile?.shop_name || 'SobatLokal'}
                    hidden={drawerOpen || currentPath.startsWith('/dashboard/asisten')}
                />
            ) : null}

            <nav className="bottom-nav md:hidden" aria-label="Navigasi dashboard bawah">
                <div className="mx-auto grid h-16 max-w-md grid-cols-5 items-center gap-1 px-2">
                    <Link
                        href="/dashboard"
                        className="bottom-nav-link"
                        aria-current={currentPath === '/dashboard' ? 'page' : undefined}
                    >
                        <Home className="h-5 w-5" />
                        <span>Ringkasan</span>
                    </Link>
                    <Link
                        href="/dashboard/produk"
                        className="bottom-nav-link"
                        aria-current={
                            currentPath.startsWith('/dashboard/produk') ? 'page' : undefined
                        }
                    >
                        <Package className="h-5 w-5" />
                        <span>Produk</span>
                    </Link>
                    <Link
                        href="/kasir"
                        className="bottom-nav-link"
                        aria-current={
                            currentPath.startsWith('/kasir') ? 'page' : undefined
                        }
                    >
                        <Calculator className="h-5 w-5" />
                        <span>Kasir</span>
                    </Link>
                    <Link
                        href="/dashboard/ulasan"
                        className="bottom-nav-link"
                        aria-current={
                            currentPath.startsWith('/dashboard/ulasan') ? 'page' : undefined
                        }
                    >
                        <MessageSquare className="h-5 w-5" />
                        <span>Ulasan</span>
                    </Link>
                    <Link
                        href="/dashboard/pengaturan"
                        className="bottom-nav-link"
                        aria-current={
                            currentPath.startsWith('/dashboard/pengaturan') ? 'page' : undefined
                        }
                    >
                        <Settings className="h-5 w-5" />
                        <span>Atur</span>
                    </Link>
                </div>
            </nav>
        </div>
    );
}
