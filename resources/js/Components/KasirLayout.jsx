import { Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft, Calculator, LogOut, User } from 'lucide-react';
import BrandLogo from './BrandLogo';
import FlashToast from './FlashToast';
import UserAvatar from './UserAvatar';
import { initials } from '../lib/format';
import { useReveal } from '../lib/motion';

export default function KasirLayout({ pageTitle = 'Kasir', profile = null, children }) {
    const { url, props } = usePage();
    const user = props.auth?.user ?? null;
    const activeProfile = profile ?? props.profile ?? props.shopProfile ?? null;
    const isOwner = user?.role === 'umkm';

    useReveal();

    return (
        <div className="min-h-screen bg-canvas text-ink">
            <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur print:hidden">
                <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
                    <div className="flex min-w-0 items-center gap-3">
                        <Link
                            href="/kasir"
                            className="flex shrink-0 items-center gap-2"
                            aria-label="Beranda Kasir SobatLokal"
                        >
                            <BrandLogo
                                iconClassName="h-8 w-8 shrink-0"
                                wordmarkClassName="text-base"
                            />
                        </Link>

                        {activeProfile ? (
                            <div className="flex min-w-0 items-center gap-2.5 border-l border-line pl-3">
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
                                <div className="min-w-0">
                                    <p className="truncate font-display text-sm font-bold leading-tight text-ink">
                                        {activeProfile.shop_name}
                                    </p>
                                    <p className="flex items-center gap-1 text-[11px] text-muted">
                                        <Calculator className="h-3 w-3 text-brand" aria-hidden="true" />
                                        <span>{pageTitle}</span>
                                    </p>
                                </div>
                            </div>
                        ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {isOwner ? (
                            <Link
                                href="/dashboard"
                                className="btn btn-outline btn-sm min-h-11"
                            >
                                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                                <span>Kembali ke Dashboard</span>
                            </Link>
                        ) : null}

                        {user ? (
                            <Link
                                href="/akun/profil"
                                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-canvas px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink/30"
                                aria-label="Profil & Sandi"
                                title="Profil & Sandi"
                            >
                                <UserAvatar user={user} className="h-7 w-7" textClassName="text-[10px]" />
                                <span className="hidden max-w-[120px] truncate sm:inline">
                                    {user.name}
                                </span>
                                <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand">
                                    {isOwner ? 'Pemilik' : 'Kasir'}
                                </span>
                            </Link>
                        ) : (
                            <Link
                                href="/akun/profil"
                                className="btn btn-outline btn-sm min-h-11"
                            >
                                <User className="h-4 w-4" aria-hidden="true" />
                                <span>Profil</span>
                            </Link>
                        )}

                        <button
                            type="button"
                            onClick={() => router.post('/keluar')}
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-xs font-semibold text-muted transition-colors hover:border-brand/40 hover:text-brand"
                            aria-label="Keluar dari akun"
                        >
                            <LogOut className="h-4 w-4" aria-hidden="true" />
                            <span className="hidden sm:inline">Keluar</span>
                        </button>
                    </div>
                </div>
            </header>

            <main
                key={url}
                className="animate-page-enter mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-10 lg:pt-8 print:max-w-none print:p-0"
            >
                <FlashToast />
                {children}
            </main>
        </div>
    );
}
