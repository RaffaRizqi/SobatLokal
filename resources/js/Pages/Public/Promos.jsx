import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    ChevronDown,
    RefreshCw,
    Search,
    Store,
    Tag,
    X,
} from 'lucide-react';
import AppLayout from '../../Components/AppLayout';
import PromoCard from '../../Components/PromoCard';
import { useFavorites } from '../../lib/favorites';
import ListSkeleton from '../../Components/Skeletons';
import { Reveal } from '../../lib/motion';
import { useInertiaPending } from '../../lib/pending';

export default function Promos({
    promos = [],
    categories = {},
    cities = [],
    selectedCategory = '',
    selectedCity = '',
    search = '',
}) {
    const { has, toggle } = useFavorites();
    const pending = useInertiaPending();
    const [query, setQuery] = useState(search);

    const applyFilters = (changes) => {
        const merged = {
            q: search || null,
            kategori: selectedCategory || null,
            kota: selectedCity || null,
            ...changes,
        };
        const clean = {};

        Object.entries(merged).forEach(([key, value]) => {
            if (value !== null && value !== '' && value !== undefined) {
                clean[key] = value;
            }
        });

        router.get('/promo', clean, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const resetFilters = () => {
        setQuery('');
        router.get('/promo', {}, { preserveState: true, preserveScroll: true });
    };

    const handleSearch = (event) => {
        event.preventDefault();
        applyFilters({ q: query.trim() || null });
    };

    const hasFilters = Boolean(search || selectedCategory || selectedCity);

    return (
        <AppLayout>
            <Head title="Promo UMKM Lokal" />

            <section className="section pt-5 sm:pt-8">
                <nav
                    aria-label="Breadcrumb"
                    className="flex items-center gap-1.5 text-[11px] font-medium text-muted"
                >
                    <Link href="/" className="transition-colors hover:text-brand">
                        Beranda
                    </Link>
                    <span aria-hidden="true">/</span>
                    <span className="text-ink">Promo Lokal</span>
                </nav>

                <div className="mt-4 flex flex-col gap-3 sm:mt-5 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="eyebrow text-promo">
                            <Tag className="h-3.5 w-3.5" />
                            Harga hemat hari ini
                        </p>
                        <h1 className="mt-1.5 font-display text-[1.7rem] font-extrabold leading-tight tracking-[-0.035em] text-ink sm:text-[2.1rem]">
                            Promo aktif dari UMKM sekitar
                        </h1>
                        <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-muted sm:text-sm">
                            Produk dan paket spesial dengan harga diskon langsung dari pemilik usaha
                            lokal, tanpa biaya tambahan aplikasi.
                        </p>
                    </div>

                    <Link
                        href="/jelajah"
                        className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 text-xs font-semibold text-ink-soft transition-colors hover:border-brand/30 hover:text-brand"
                    >
                        <Store className="h-3.5 w-3.5 text-brand" />
                        Jelajah semua toko
                    </Link>
                </div>
            </section>

            <section className="section mt-4 sm:mt-5">
                <div className="rounded-2xl border border-line bg-white p-3 shadow-soft sm:p-4">
                    <div className="grid gap-2 sm:grid-cols-[1fr_200px_auto]">
                        <form onSubmit={handleSearch} className="flex gap-2">
                            <div className="relative flex-1">
                                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                                <input
                                    type="search"
                                    value={query}
                                    onChange={(event) => setQuery(event.target.value)}
                                    placeholder="Cari produk promo atau warung…"
                                    aria-label="Cari produk promo atau nama warung"
                                    className="field h-11 min-h-11 pl-9"
                                />
                            </div>
                            <button
                                type="submit"
                                className="inline-flex h-11 shrink-0 items-center rounded-[10px] bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-dark"
                            >
                                Cari
                            </button>
                        </form>

                        <div className="relative">
                            <select
                                aria-label="Filter kota"
                                value={selectedCity}
                                onChange={(event) =>
                                    applyFilters({ kota: event.target.value || null })
                                }
                                className="field h-11 min-h-11 appearance-none pr-8 text-xs"
                            >
                                <option value="">Semua kota</option>
                                {cities.map((city) => (
                                    <option key={city} value={city}>
                                        {city}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                        </div>

                        {hasFilters ? (
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[10px] border border-line bg-white px-3 text-xs font-semibold text-ink-soft transition-colors hover:border-brand/30 hover:text-brand"
                            >
                                <X className="h-3.5 w-3.5" />
                                Reset
                            </button>
                        ) : null}
                    </div>

                    <div className="rail no-scrollbar mt-3 flex gap-2 overflow-x-auto border-t border-line pt-3">
                        <button
                            type="button"
                            onClick={() => applyFilters({ kategori: null })}
                            className={`pill shrink-0 whitespace-nowrap ${
                                !selectedCategory ? 'pill-active' : ''
                            }`}
                        >
                            <Tag className="h-3.5 w-3.5" />
                            Semua
                        </button>
                        {Object.entries(categories).map(([key, item]) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() =>
                                    applyFilters({
                                        kategori: selectedCategory === key ? null : key,
                                    })
                                }
                                className={`pill shrink-0 whitespace-nowrap ${
                                    selectedCategory === key ? 'pill-active' : ''
                                }`}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>

                    <p className="mt-2.5 text-xs text-muted">
                        <strong className="font-semibold text-ink">{promos.length}</strong> produk
                        promo ditemukan
                    </p>
                </div>
            </section>

            <section className="section mt-5 pb-16 sm:mt-6 md:pb-24">
                {promos.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-line-strong bg-white px-6 py-14 text-center">
                        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-promo-soft text-promo">
                            <Tag className="h-5 w-5" />
                        </span>
                        <h2 className="mt-4 font-display text-lg font-bold text-ink">
                            Belum ada promo yang cocok
                        </h2>
                        <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted">
                            Coba pilih kategori atau kota lain untuk melihat penawaran hemat dari
                            UMKM lokal.
                        </p>
                        <button type="button" onClick={resetFilters} className="btn btn-primary mt-5">
                            <RefreshCw className="h-4 w-4" />
                            Lihat semua promo
                        </button>
                    </div>
                ) : pending ? (
                    <ListSkeleton count={6} variant="promo" />
                ) : (
                    <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
                        {promos.map((item, index) => {
                            const umkm = item.umkm;
                            return (
                                <Reveal key={item.id} delay={Math.min(index, 5) * 60} className="h-full min-w-0">
                                    <PromoCard
                                        promo={item}
                                        isFavorite={umkm ? has(umkm.slug) : false}
                                        onToggleFavorite={umkm ? toggle : undefined}
                                        className="h-full"
                                    />
                                </Reveal>
                            );
                        })}
                    </div>
                )}
            </section>
        </AppLayout>
    );
}
