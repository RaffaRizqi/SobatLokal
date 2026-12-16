import { Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft, Calculator, LogOut, User } from 'lucide-react';
import { BrandIcon, BrandWordmark } from './BrandLogo';
import FlashToast from './FlashToast';
import UserAvatar from './UserAvatar';
import { initials } from '../lib/format';
import { useReveal } from '../lib/motion';

export default function KasirLayout({ pageTitle = 'Kasir', profile = null, children }) {
    const { props } = usePage();
    const user = props.auth?.user ?? null;
    const activeProfile = profile ?? props.profile ?? props.shopProfile ?? null;
    const isOwner = user?.role === 'umkm';

    useReveal();

    return (
        <div className="min-h-screen bg-canvas text-ink">
            <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur print:hidden">
                <div className="mx-auto flex h-16 max-w-7xl flex-nowrap items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
                    <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
                        <Link
                            href="/kasir"
                            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2.5 rounded-xl sm:min-w-0 sm:justify-start"
                            aria-label="Beranda Kasir SobatLokal"
                        >
                            <BrandIcon className="h-8 w-8 shrink-0" />
                            <BrandWordmark className="hidden text-base sm:inline" />
                        </Link>

                        {activeProfile ? (
                            <div className="flex min-w-0 flex-1 items-center gap-2 border-l border-line pl-2 sm:gap-2.5 sm:pl-3">
                                {activeProfile.logo_url ? (
                                    <img
                                        src={activeProfile.logo_url}
                                        alt={`Logo ${activeProfile.shop_name}`}
                                        className="h-8 w-8 shrink-0 rounded-full object-cover"
                                        loading="lazy"
                                    />
                                ) : (
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-[11px] font-bold text-white">
                                        {initials(activeProfile.shop_name)}
                                    </span>
                                )}
                                <div className="min-w-0 flex-1">
                                    <p className="truncate font-display text-sm font-bold leading-tight text-ink">
                                        {activeProfile.shop_name}
                                    </p>
                                    <p className="flex min-w-0 items-center gap-1 text-[11px] text-muted">
                                        <Calculator className="h-3 w-3 shrink-0 text-brand" aria-hidden="true" />
                                        <span className="truncate">{pageTitle}</span>
                                    </p>
                                </div>
                            </div>
                        ) : null}
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                        {isOwner ? (
                            <Link
                                href="/dashboard"
                                className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-2.5 text-xs font-semibold text-ink transition-colors hover:border-ink/30 active:scale-[0.98] sm:px-3"
                                aria-label="Kembali ke Dashboard"
                                title="Kembali ke Dashboard"
                            >
                                <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span className="hidden sm:inline">Dashboard</span>
                            </Link>
                        ) : null}

                        {user ? (
                            <Link
                                href="/akun/profil"
                                className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-line bg-canvas px-1.5 py-1 text-xs font-medium text-ink transition-colors hover:border-ink/30 active:scale-[0.98] sm:gap-2 sm:px-3"
                                aria-label="Profil & Sandi"
                                title="Profil & Sandi"
                            >
                                <UserAvatar user={user} className="h-7 w-7 shrink-0" textClassName="text-[10px]" />
                                <span className="hidden max-w-[120px] truncate md:inline">
                                    {user.name}
                                </span>
                                <span className="hidden shrink-0 whitespace-nowrap rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand sm:inline-flex">
                                    {isOwner ? 'Pemilik' : 'Kasir'}
                                </span>
                            </Link>
                        ) : (
                            <Link
                                href="/akun/profil"
                                className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-2.5 text-xs font-semibold text-ink transition-colors hover:border-ink/30 active:scale-[0.98] sm:px-3"
                            >
                                <User className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span className="hidden sm:inline">Profil</span>
                            </Link>
                        )}

                        <button
                            type="button"
                            onClick={() => router.post('/keluar')}
                            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-2.5 text-xs font-semibold text-muted transition-colors hover:border-brand/40 hover:text-brand active:scale-[0.98] sm:px-3"
                            aria-label="Keluar dari akun"
                            title="Keluar"
                        >
                            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span className="hidden sm:inline">Keluar</span>
                        </button>
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-7xl px-3 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pt-6 lg:px-8 lg:pb-10 lg:pt-8 print:max-w-none print:p-0">
                <FlashToast />
                {children}
            </main>
        </div>
    );
}
