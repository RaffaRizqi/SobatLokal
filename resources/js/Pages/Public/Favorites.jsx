import { useMemo, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import { ArrowRight, Heart, Search, X } from 'lucide-react';
import AppLayout from '../../Components/AppLayout';
import ShopCard from '../../Components/ShopCard';
import { useFavorites } from '../../lib/favorites';
import ListSkeleton from '../../Components/Skeletons';
import { Reveal } from '../../lib/motion';
import { useInertiaPending } from '../../lib/pending';

export default function Favorites({ shops = [] }) {
    const { items, has, toggle, clear } = useFavorites();
    const pending = useInertiaPending();
    const [query, setQuery] = useState('');

    const savedShops = useMemo(
        () => shops.filter((shop) => items.includes(shop.slug)),
        [shops, items],
    );

    const filteredShops = useMemo(() => {
        const needle = query.trim().toLowerCase();
        if (!needle) return savedShops;

        return savedShops.filter((shop) =>
            [shop.shop_name, shop.category_label, shop.area, shop.city, shop.address]
                .filter(Boolean)
                .some((field) => field.toLowerCase().includes(needle)),
        );
    }, [savedShops, query]);

    const total = savedShops.length;

    return (
        <AppLayout>
            <Head title="Favorit saya" />

            <section className="section pt-5 sm:pt-8">
                <nav
                    aria-label="Remah roti"
                    className="flex items-center gap-1.5 text-[11px] font-medium text-muted"
                >
                    <Link href="/" className="transition-colors hover:text-brand">
                        Beranda
                    </Link>
                    <span aria-hidden="true">/</span>
                    <span className="text-ink">Favorit</span>
                </nav>

                <div className="mt-4 flex flex-col gap-3 sm:mt-5 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="eyebrow">
                            <Heart className="h-3.5 w-3.5" />
                            Koleksi pribadi
                        </p>
                        <h1 className="mt-1.5 font-display text-[1.7rem] font-extrabold leading-tight tracking-[-0.035em] sm:text-[2.1rem]">
                            UMKM favorit saya
                        </h1>
                        <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-muted sm:text-sm">
                            Simpan warung dan pengrajin langgananmu supaya gampang ditemukan lagi.
                            Tersimpan di perangkat ini, tanpa perlu akun.
                        </p>
                    </div>

                    {total > 0 ? (
                        <div className="flex items-center gap-2">
                            <span className="inline-flex h-11 items-center gap-1.5 rounded-full border border-line bg-white px-3 text-xs font-semibold text-ink-soft">
                                <Heart className="h-3.5 w-3.5 fill-brand text-brand" />
                                {total} tersimpan
                            </span>
                            <button
                                type="button"
                                onClick={clear}
                                className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-xs font-semibold text-ink-soft transition-colors hover:border-brand/30 hover:text-brand"
                            >
                                <X className="h-3.5 w-3.5" />
                                Hapus semua
                            </button>
                        </div>
                    ) : null}
                </div>
            </section>

            <section className="section mt-5 pb-16 sm:mt-6 md:pb-24">
                {total > 0 ? (
                    <div className="mb-4 max-w-sm">
                        <label htmlFor="cari-favorit" className="sr-only">
                            Cari di favorit
                        </label>
                        <div className="relative">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                            <input
                                id="cari-favorit"
                                type="search"
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                                placeholder="Cari nama, kategori, atau daerah…"
                                className="field h-11 min-h-11 pl-9"
                            />
                        </div>
                    </div>
                ) : null}

                {total === 0 ? (
                    <div className="rounded-2xl border border-dashed border-line-strong bg-white px-6 py-14 text-center">
                        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">
                            <Heart className="h-5 w-5" />
                        </span>
                        <h2 className="mt-4 font-display text-lg font-bold">Belum ada favorit</h2>
                        <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted">
                            Tekan ikon hati di kartu UMKM mana pun untuk menyimpannya di sini.
                        </p>
                        <Link href="/jelajah" className="btn btn-primary mt-5">
                            Jelajahi UMKM
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>
                ) : filteredShops.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-line-strong bg-white px-6 py-14 text-center">
                        <h2 className="font-display text-lg font-bold">Tidak ada yang cocok</h2>
                        <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted">
                            Coba kata kunci lain untuk menemukan favoritmu.
                        </p>
                        <button
                            type="button"
                            onClick={() => setQuery('')}
                            className="btn btn-outline mt-5"
                        >
                            Bersihkan pencarian
                        </button>
                    </div>
                ) : pending && filteredShops.length > 0 ? (
                    <ListSkeleton count={3} />
                ) : (
                    <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
                        {filteredShops.map((shop, index) => (
                            <Reveal key={shop.slug} delay={Math.min(index, 5) * 60} className="h-full min-w-0">
                                <ShopCard
                                    shop={shop}
                                    isFavorite={has(shop.slug)}
                                    onToggleFavorite={toggle}
                                    className="h-full"
                                />
                            </Reveal>
                        ))}
                    </div>
                )}
            </section>
        </AppLayout>
    );
}
