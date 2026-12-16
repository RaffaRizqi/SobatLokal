import { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ChevronDown,
    Compass,
    MapPin,
    Navigation,
    Package,
    RefreshCw,
    Scissors,
    Search,
    Shirt,
    SlidersHorizontal,
    Star,
    Store,
    Tag,
    Utensils,
    X,
} from 'lucide-react';
import AppLayout from '../../Components/AppLayout';
import MapEmbed from '../../Components/MapEmbed';
import ShopCard from '../../Components/ShopCard';
import ListSkeleton from '../../Components/Skeletons';
import { useFavorites } from '../../lib/favorites';
import { Reveal } from '../../lib/motion';
import { useInertiaPending } from '../../lib/pending';

const CATEGORY_ICONS = {
    bowl: Utensils,
    package: Package,
    shirt: Shirt,
    scissors: Scissors,
};

function CategoryIcon({ name, className }) {
    const Icon = CATEGORY_ICONS[name] || Store;
    return <Icon className={className} />;
}

export default function Explore({
    shops = [],
    categories = {},
    provinces = [],
    cities = [],
    search = '',
    category = '',
    selectedProvince = '',
    selectedCity = '',
    onlyPromo = false,
    onlyOpen = false,
    minRating = null,
    sort = 'relevan',
    lat = null,
    lng = null,
    totalShops = 0,
}) {
    const { has, toggle } = useFavorites();
    const pending = useInertiaPending();
    const { url } = usePage();
    const mapOpen = new URLSearchParams((url || '').split('?')[1] || '').get('peta') === '1';
    const [query, setQuery] = useState(search);
    const [geoBusy, setGeoBusy] = useState(false);
    const [geoMessage, setGeoMessage] = useState('');
    const [filtersOpen, setFiltersOpen] = useState(false);

    const currentFilters = {
        q: search || null,
        kategori: category || null,
        provinsi: selectedProvince || null,
        kota: selectedCity || null,
        promo: onlyPromo ? 1 : null,
        buka: onlyOpen ? 1 : null,
        rating: minRating || null,
        urut: sort && sort !== 'relevan' ? sort : null,
        lat: lat ?? null,
        lng: lng ?? null,
        peta: mapOpen ? 1 : null,
    };

    const applyFilters = (changes) => {
        const merged = { ...currentFilters, ...changes };
        const clean = {};

        Object.entries(merged).forEach(([key, value]) => {
            if (value !== null && value !== '' && value !== false && value !== undefined) {
                clean[key] = value;
            }
        });

        router.get('/jelajah', clean, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const resetFilters = () => {
        setQuery('');
        setGeoMessage('');
        router.get('/jelajah', {}, { preserveState: true, preserveScroll: true });
    };

    const handleSearchSubmit = (event) => {
        event.preventDefault();
        applyFilters({ q: query.trim() || null });
    };

    const handleLocate = () => {
        if (!navigator.geolocation) {
            setGeoMessage('Browser ini tidak mendukung fitur lokasi.');
            return;
        }

        setGeoBusy(true);
        setGeoMessage('');

        navigator.geolocation.getCurrentPosition(
            (position) => {
                setGeoBusy(false);
                applyFilters({
                    lat: position.coords.latitude.toFixed(6),
                    lng: position.coords.longitude.toFixed(6),
                    urut: 'terdekat',
                });
            },
            () => {
                setGeoBusy(false);
                setGeoMessage('Izin lokasi ditolak. Kamu tetap bisa memilih provinsi atau kota.');
            },
            { enableHighAccuracy: false, timeout: 8000 },
        );
    };

    const hasActiveFilters = Boolean(
        search ||
            category ||
            selectedProvince ||
            selectedCity ||
            onlyPromo ||
            onlyOpen ||
            minRating ||
            (sort && sort !== 'relevan'),
    );

    const activeFilterCount = [
        selectedProvince,
        selectedCity,
        onlyPromo,
        onlyOpen,
        minRating,
    ].filter(Boolean).length;

    return (
        <AppLayout>
            <Head title="Jelajah UMKM Lokal" />

            <section className="section pt-5 sm:pt-8">
                <nav
                    aria-label="Breadcrumb"
                    className="flex items-center gap-1.5 text-[11px] font-medium text-muted"
                >
                    <Link href="/" className="transition-colors hover:text-brand">
                        Beranda
                    </Link>
                    <span aria-hidden="true">/</span>
                    <span className="text-ink">Jelajah UMKM</span>
                </nav>

                <div className="mt-4 flex flex-col gap-3 sm:mt-5 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="font-display text-[1.7rem] font-extrabold leading-tight tracking-[-0.035em] text-ink sm:text-[2.1rem]">
                            Jelajah UMKM di sekitar kamu
                        </h1>
                        <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-muted sm:text-sm">
                            {totalShops} usaha lokal terverifikasi. Saring menurut kategori, kota,
                            promo aktif, atau toko yang sedang buka.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Link
                            href="/promo"
                            className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 text-xs font-semibold text-ink-soft transition-colors hover:border-brand/30 hover:text-brand"
                        >
                            <Tag className="h-3.5 w-3.5 text-brand" />
                            Semua promo
                        </Link>
                        <button
                            type="button"
                            onClick={handleLocate}
                            disabled={geoBusy}
                            className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-brand px-3.5 text-xs font-semibold text-white transition-colors hover:bg-brand-dark disabled:opacity-60"
                        >
                            <Navigation className="h-3.5 w-3.5" />
                            {geoBusy ? 'Mencari…' : 'Terdekat'}
                        </button>
                    </div>
                </div>

                {geoMessage ? (
                    <p className="mt-2 text-[11px] font-medium text-brand" role="status">
                        {geoMessage}
                    </p>
                ) : null}
            </section>

            {/* Pencarian & filter */}
            <section className="section mt-4 sm:mt-5">
                <div className="rounded-2xl border border-line bg-white p-3 shadow-soft sm:p-4">
                    <form onSubmit={handleSearchSubmit} className="flex gap-2">
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                            <input
                                type="search"
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                                placeholder="Cari toko, produk, atau alamat…"
                                aria-label="Cari nama toko, produk, atau alamat"
                                className="field h-11 min-h-11 pl-9"
                            />
                        </div>
                        <button type="submit" className="btn btn-primary h-11 min-h-11 shrink-0 px-4">
                            Cari
                        </button>
                    </form>

                    <div className="mt-3 flex items-center gap-2">
                        <div className="rail no-scrollbar flex flex-1 gap-2 overflow-x-auto">
                            <button
                                type="button"
                                onClick={() => applyFilters({ kategori: null })}
                                className={`pill shrink-0 whitespace-nowrap ${
                                    !category ? 'pill-active' : ''
                                }`}
                            >
                                <Store className="h-3.5 w-3.5" />
                                Semua
                            </button>
                            {Object.entries(categories).map(([key, item]) => (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() =>
                                        applyFilters({ kategori: category === key ? null : key })
                                    }
                                    className={`pill shrink-0 whitespace-nowrap ${
                                        category === key ? 'pill-active' : ''
                                    }`}
                                >
                                    <CategoryIcon name={item.icon} className="h-3.5 w-3.5" />
                                    {item.label}
                                </button>
                            ))}
                        </div>

                        <button
                            type="button"
                            onClick={() => setFiltersOpen((open) => !open)}
                            aria-expanded={filtersOpen}
                            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-line bg-white px-3 text-xs font-semibold text-ink-soft transition-colors hover:border-brand/30 hover:text-brand lg:hidden"
                        >
                            <SlidersHorizontal className="h-3.5 w-3.5" />
                            Filter
                            {activeFilterCount > 0 ? (
                                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[9px] font-bold text-white">
                                    {activeFilterCount}
                                </span>
                            ) : null}
                        </button>
                    </div>

                    <div
                        className={`${filtersOpen ? 'grid' : 'hidden'} mt-3 gap-2.5 border-t border-line pt-3 sm:grid-cols-2 lg:grid lg:grid-cols-4`}
                    >
                        <div>
                            <label htmlFor="filter-provinsi" className="label">
                                Provinsi
                            </label>
                            <div className="relative">
                                <select
                                    id="filter-provinsi"
                                    value={selectedProvince}
                                    onChange={(event) =>
                                        applyFilters({
                                            provinsi: event.target.value || null,
                                            kota: null,
                                        })
                                    }
                                    className="field h-11 min-h-11 appearance-none pr-8"
                                >
                                    <option value="">Semua provinsi</option>
                                    {provinces.map((province) => (
                                        <option key={province} value={province}>
                                            {province}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="filter-kota" className="label">
                                Kota / Kabupaten
                            </label>
                            <div className="relative">
                                <select
                                    id="filter-kota"
                                    value={selectedCity}
                                    onChange={(event) =>
                                        applyFilters({ kota: event.target.value || null })
                                    }
                                    className="field h-11 min-h-11 appearance-none pr-8"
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
                        </div>

                        <div>
                            <label htmlFor="filter-urut" className="label">
                                Urutkan
                            </label>
                            <div className="relative">
                                <select
                                    id="filter-urut"
                                    value={sort}
                                    onChange={(event) => applyFilters({ urut: event.target.value })}
                                    className="field h-11 min-h-11 appearance-none pr-8"
                                >
                                    <option value="relevan">Paling relevan</option>
                                    <option value="terdekat">Terdekat</option>
                                    <option value="rating">Rating tertinggi</option>
                                    <option value="promo">Sedang promo</option>
                                    <option value="terbaru">Paling baru</option>
                                </select>
                                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                            </div>
                        </div>

                        <div>
                            <span className="label">Filter cepat</span>
                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={() => applyFilters({ buka: onlyOpen ? null : 1 })}
                                    className={`pill h-11 flex-1 justify-center border-emerald-200 ${
                                        onlyOpen
                                            ? 'border-emerald-600 bg-emerald-600 text-white hover:text-white'
                                            : 'text-emerald-700'
                                    }`}
                                >
                                    Sedang buka
                                </button>
                                <button
                                    type="button"
                                    onClick={() => applyFilters({ promo: onlyPromo ? null : 1 })}
                                    className={`pill h-11 flex-1 justify-center ${
                                        onlyPromo
                                            ? 'border-promo bg-promo text-white hover:text-white'
                                            : 'text-promo'
                                    }`}
                                >
                                    Lagi promo
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        applyFilters({
                                            rating: minRating ? null : 4,
                                        })
                                    }
                                    className={`pill h-11 flex-1 justify-center ${
                                        minRating
                                            ? 'border-amber-500 bg-amber-500 text-white hover:text-white'
                                            : ''
                                    }`}
                                >
                                    <Star className="h-3.5 w-3.5" />4+
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                        <span className="text-xs text-muted">
                            Menampilkan{' '}
                            <strong className="font-semibold text-ink">{shops.length}</strong> dari{' '}
                            {totalShops} UMKM
                        </span>
                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                onClick={() => applyFilters({ peta: mapOpen ? null : 1 })}
                                aria-pressed={mapOpen}
                                className={`inline-flex h-11 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                                    mapOpen
                                        ? 'bg-brand text-white'
                                        : 'text-ink-soft hover:bg-canvas'
                                }`}
                            >
                                <MapPin className="h-3.5 w-3.5" />
                                Peta
                            </button>
                            {hasActiveFilters ? (
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="inline-flex h-11 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-brand transition-colors hover:bg-brand-soft"
                                >
                                    <X className="h-3.5 w-3.5" />
                                    Reset filter
                                </button>
                            ) : null}
                        </div>
                    </div>
                </div>
            </section>

            {mapOpen ? (
                <section className="section mt-4" aria-label="Peta UMKM">
                    <div className="grid gap-3 md:grid-cols-[1.15fr_0.85fr] md:items-start">
                        <MapEmbed
                            embedUrl={shops[0]?.maps_embed_src}
                            lat={shops[0]?.lat}
                            lng={shops[0]?.lng}
                            query={[shops[0]?.shop_name, shops[0]?.city].filter(Boolean).join(' ')}
                            routeUrl={shops[0]?.maps_url}
                            shopName={shops[0]?.shop_name || 'Belum ada UMKM'}
                            area={
                                selectedCity
                                    ? `Toko teratas di ${selectedCity}`
                                    : 'Toko teratas dari hasil filter'
                            }
                            title="Peta UMKM hasil filter"
                            className="rounded-2xl"
                        />
                        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
                            {shops.slice(0, 5).map((shop) => (
                                <li key={shop.slug} className="flex items-center gap-3 px-4 py-3">
                                    <div className="min-w-0 flex-1">
                                        <a
                                            href={shop.url}
                                            className="block truncate text-sm font-semibold text-ink hover:text-brand"
                                        >
                                            {shop.shop_name}
                                        </a>
                                        <p className="mt-0.5 truncate text-[11px] text-muted">
                                            {shop.area}
                                            {shop.distance_km !== null && shop.distance_km !== undefined
                                                ? ` · ${shop.distance_km} km`
                                                : ''}
                                        </p>
                                    </div>
                                    <a
                                        href={shop.maps_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label={`Buka rute ke ${shop.shop_name}`}
                                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-line text-ink transition-colors hover:border-brand/30 hover:bg-brand-soft hover:text-brand"
                                    >
                                        <Navigation className="h-4 w-4" />
                                    </a>
                                </li>
                            ))}
                            {shops.length === 0 ? (
                                <li className="px-4 py-6 text-center text-xs text-muted">
                                    Belum ada toko untuk dipetakan.
                                </li>
                            ) : null}
                        </ul>
                    </div>
                </section>
            ) : null}

            <section className="section mt-5 pb-16 sm:mt-6 md:pb-24">
                {shops.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-line-strong bg-white px-6 py-14 text-center">
                        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">
                            <Store className="h-5 w-5" />
                        </span>
                        <h2 className="mt-4 font-display text-lg font-bold text-ink">
                            Belum ada UMKM yang cocok
                        </h2>
                        <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted">
                            Coba kata kunci lain, pilih kota berbeda, atau bersihkan filter yang
                            sedang aktif.
                        </p>
                        <button type="button" onClick={resetFilters} className="btn btn-primary mt-5">
                            <RefreshCw className="h-4 w-4" />
                            Tampilkan semua UMKM
                        </button>
                    </div>
                ) : pending ? (
                    <ListSkeleton count={6} />
                ) : (
                    <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
                        {shops.map((shop, index) => (
                            <Reveal key={shop.slug} delay={Math.min(index, 5) * 60} className="h-full min-w-0">
                                <ShopCard
                                    shop={shop}
                                    showDescription
                                    isFavorite={has(shop.slug)}
                                    onToggleFavorite={toggle}
                                    className="h-full"
                                />
                            </Reveal>
                        ))}
                    </div>
                )}

                {shops.length > 0 ? (
                    <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-[11px] text-muted">
                        <Compass className="h-3.5 w-3.5" />
                        Semua etalase dikelola langsung oleh pemilik usaha.
                    </p>
                ) : null}
            </section>
        </AppLayout>
    );
}
