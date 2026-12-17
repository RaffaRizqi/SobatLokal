import { useEffect, useMemo, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Check,
    ChevronDown,
    Clock,
    MapPin,
    Navigation,
    Package,
    Search,
    Scissors,
    Shirt,
    Star,
    Store,
    Tag,
    Utensils,
} from 'lucide-react';
import AppLayout from '../../Components/AppLayout';
import GpsBanner from '../../Components/GpsBanner';
import LeafletMap from '../../Components/LeafletMap';
import { buildMapsRouteUrl } from '../../Components/MapEmbed';
import PromoCard from '../../Components/PromoCard';
import ShopCard from '../../Components/ShopCard';
import { useFavorites } from '../../lib/favorites';
import { initials, rupiah } from '../../lib/format';
import {
    clearCachedGps,
    distanceKm,
    formatDistance,
    getCachedGps,
    requestUserGps,
    saveCachedGps,
} from '../../lib/geolocation';
import { useCountUp } from '../../lib/motion';

const QUICK_CITIES = ['Jakarta', 'Bandung', 'Surabaya', 'Yogyakarta', 'Denpasar', 'Makassar'];

const CATEGORY_ICONS = {
    bowl: Utensils,
    package: Package,
    shirt: Shirt,
    scissors: Scissors,
};

const CATEGORY_TINTS = {
    kuliner: 'bg-brand-soft text-brand',
    kerajinan: 'bg-amber-50 text-amber-700',
    fesyen: 'bg-rose-50 text-rose-600',
    jasa: 'bg-stone-100 text-stone-600',
};

function CategoryIcon({ name, className }) {
    const Icon = CATEGORY_ICONS[name] || Store;
    return <Icon className={className} />;
}

function SectionTitle({ eyebrow, title, description, href, action, onAction }) {
    return (
        <div className="flex items-end justify-between gap-4">
            <div className="min-w-0">
                {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
                <h2 className="mt-1.5 font-display text-lg font-bold sm:text-xl md:text-[1.65rem]">
                    {title}
                </h2>
                {description ? (
                    <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
                        {description}
                    </p>
                ) : null}
            </div>
            {href || onAction ? (
                href ? (
                    <Link
                        href={href}
                        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 sm:min-h-9 py-1 text-xs font-semibold text-brand transition-colors hover:text-brand-dark sm:text-[13px]"
                    >
                        {action || 'Lihat semua'}
                    </Link>
                ) : (
                    <button
                        type="button"
                        onClick={onAction}
                        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 sm:min-h-9 py-1 text-xs font-semibold text-brand transition-colors hover:text-brand-dark sm:text-[13px]"
                    >
                        {action || 'Lihat semua'}
                    </button>
                )
            ) : null}
        </div>
    );
}

export default function Home({
    shops = [],
    heroShop = null,
    newShops = [],
    promos = [],
    testimonials = [],
    testimonialsAvgRating = 0,
    categories = {},
    search = '',
    category = '',
    provinces = [],
    selectedProvince = '',
    cities = [],
    selectedCity = '',
    onlyPromo = false,
    onlyOpen = false,
    minRating = null,
    sort = 'relevan',
    lat = null,
    lng = null,
    stats = { shops: 0, products: 0, reviews: 0 },
}) {
    const { auth } = usePage().props;
    const isAuthenticated = Boolean(auth?.user);
    const { has, toggle } = useFavorites();

    const [heroQuery, setHeroQuery] = useState(search);
    const [geoBusy, setGeoBusy] = useState(false);
    const [geoMessage, setGeoMessage] = useState('');
    const [gpsStatus, setGpsStatus] = useState('idle');
    const [userCoords, setUserCoords] = useState(() =>
        lat !== null && lng !== null
            ? { lat: Number(lat), lng: Number(lng) }
            : getCachedGps(),
    );
    const [selectedMapSlug, setSelectedMapSlug] = useState(null);

    useEffect(() => {
        if (lat !== null && lng !== null) {
            const next = { lat: Number(lat), lng: Number(lng) };
            setUserCoords(next);
            setGpsStatus('granted');
            saveCachedGps(next);
        }
    }, [lat, lng]);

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
    };

    const applyFilters = (changes, scrollToDirectory = true) => {
        const merged = { ...currentFilters, ...changes };
        const clean = {};

        Object.entries(merged).forEach(([key, value]) => {
            if (value !== null && value !== '' && value !== false && value !== undefined) {
                clean[key] = value;
            }
        });

        router.get('/', clean, {
            preserveState: true,
            preserveScroll: true,
            onSuccess: () => {
                if (scrollToDirectory) {
                    document.getElementById('direktori')?.scrollIntoView({ behavior: 'smooth' });
                }
            },
        });
    };

    const resetAllFilters = () => {
        setHeroQuery('');
        router.get(
            '/',
            {},
            {
                preserveState: true,
                preserveScroll: true,
                onSuccess: () => {
                    document.getElementById('direktori')?.scrollIntoView({ behavior: 'smooth' });
                },
            },
        );
    };

    const handleLocate = async (scrollToDirectory = true) => {
        setGeoBusy(true);
        setGeoMessage('');

        const result = await requestUserGps();
        setGeoBusy(false);

        if (result.ok) {
            setUserCoords(result.coords);
            setGpsStatus('granted');
            applyFilters(
                {
                    lat: result.coords.lat.toFixed(6),
                    lng: result.coords.lng.toFixed(6),
                    urut: 'terdekat',
                },
                scrollToDirectory,
            );
            return;
        }

        setGpsStatus(result.status);
        setGeoMessage(result.message);
    };

    const handleDisableGps = () => {
        clearCachedGps();
        setUserCoords(null);
        setGpsStatus('idle');
        setGeoMessage('');

        if (lat !== null || lng !== null || sort === 'terdekat') {
            applyFilters(
                {
                    lat: null,
                    lng: null,
                    urut: sort === 'terdekat' ? null : sort,
                },
                false,
            );
        }
    };

    const hasActiveFilters = Boolean(
        search ||
            category ||
            selectedProvince !== '' ||
            selectedCity !== '' ||
            onlyPromo ||
            onlyOpen ||
            minRating ||
            sort !== 'relevan',
    );

    const categoryEntries = Object.entries(categories);
    const heroPromo = heroShop?.promo ?? null;
    const hasGeo = Boolean(userCoords);

    const animatedShops = useCountUp(stats.shops);
    const animatedProducts = useCountUp(stats.products);
    const animatedReviews = useCountUp(stats.reviews);

    const shopsWithDistance = useMemo(() => {
        const mapped = shops.map((shop) => {
            const computed = userCoords
                ? distanceKm(userCoords.lat, userCoords.lng, shop.lat, shop.lng)
                : shop.distance_km ?? null;

            return {
                ...shop,
                computedDistanceKm: computed,
            };
        });

        if (userCoords && sort === 'terdekat') {
            return [...mapped].sort(
                (a, b) =>
                    (a.computedDistanceKm ?? Number.POSITIVE_INFINITY) -
                    (b.computedDistanceKm ?? Number.POSITIVE_INFINITY),
            );
        }

        return mapped;
    }, [shops, userCoords, sort]);

    const directoryShops = shopsWithDistance.slice(0, 6);
    const mapMarkers = useMemo(
        () =>
            shopsWithDistance
                .filter(
                    (shop) =>
                        shop.lat !== null &&
                        shop.lat !== undefined &&
                        shop.lat !== '' &&
                        shop.lng !== null &&
                        shop.lng !== undefined &&
                        shop.lng !== '' &&
                        Number.isFinite(Number(shop.lat)) &&
                        Number.isFinite(Number(shop.lng)),
                )
                .map((shop) => ({
                    slug: shop.slug,
                    shop_name: shop.shop_name,
                    area: shop.area,
                    category_label: shop.category_label,
                    lat: Number(shop.lat),
                    lng: Number(shop.lng),
                    distanceKm: shop.computedDistanceKm,
                    storefront_url: shop.url || `/toko/${shop.slug}`,
                })),
        [shopsWithDistance],
    );
    const selectedMapShop =
        shopsWithDistance.find((shop) => shop.slug === selectedMapSlug) ||
        shopsWithDistance[0] ||
        null;

    return (
        <AppLayout>
            <Head title="Etalase UMKM di sekitarmu" />

            {/* Hero */}
            <section className="section pt-3 sm:pt-5 lg:pt-7">
                <div className="bg-batik-crimson relative isolate overflow-hidden rounded-2xl text-white shadow-md sm:rounded-[26px]">
                    <div className="relative grid gap-8 p-5 sm:p-8 md:grid-cols-[1.12fr_0.88fr] md:items-stretch md:gap-8 lg:grid-cols-[1.12fr_0.88fr] lg:gap-10 lg:p-10">
                        <div className="flex min-w-0 flex-col justify-center">
                            <span className="animate-rise hidden w-fit items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[11px] font-medium text-white sm:inline-flex">
                                <Store className="h-3.5 w-3.5" />
                                Gerakan belanja &amp; dukung tetangga
                            </span>

                            <h1 className="animate-rise animate-rise-delay-1 mt-0 max-w-[15ch] font-display text-[2.05rem] font-extrabold leading-[1.04] tracking-[-0.045em] sm:mt-4 sm:text-[clamp(2.5rem,4.6vw,3.4rem)]">
                                Temukan yang enak di sekitar.
                            </h1>

                            <p className="animate-rise animate-rise-delay-2 mt-2.5 max-w-lg text-[13px] leading-relaxed text-red-50 sm:mt-3.5 sm:text-[15px]">
                                Jajanan, kopi, kerajinan, dan jasa tetangga. Cari yang paling dekat,
                                lalu pesan langsung ke pemiliknya.
                            </p>

                            <form
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    applyFilters({ q: heroQuery.trim() || null }, true);
                                }}
                                className="animate-rise animate-rise-delay-3 mt-4 max-w-xl sm:mt-6"
                            >
                                <div className="flex min-h-[56px] items-center gap-1 rounded-[14px] bg-white p-1.5 shadow-sm focus-within:ring-2 focus-within:ring-white/80">
                                    <Search className="ml-2 h-4 w-4 shrink-0 text-muted" />
                                    <input
                                        type="search"
                                        name="q"
                                        value={heroQuery}
                                        onChange={(event) => setHeroQuery(event.target.value)}
                                        placeholder="Cari warung, kopi, batikâ€¦"
                                        className="min-w-0 flex-1 border-0 bg-transparent px-1 py-3 text-sm text-ink placeholder:text-muted/70 focus:outline-none"
                                        aria-label="Cari UMKM atau produk"
                                    />
                                    <button
                                        type="submit"
                                        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-[10px] bg-brand px-4 text-[13px] font-semibold text-white transition-colors hover:bg-brand-dark"
                                    >
                                        Jelajahi
                                    </button>
                                </div>
                            </form>

                            <div className="animate-rise animate-rise-delay-3 mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
                                <button
                                    type="button"
                                    onClick={() => handleLocate(true)}
                                    disabled={geoBusy}
                                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-2 font-semibold text-white transition-colors hover:bg-white/20"
                                >
                                    <Navigation className="h-3.5 w-3.5" />
                                    {geoBusy ? 'Mencari…' : hasGeo ? 'Lokasi aktif' : 'Dekat saya'}
                                </button>
                                {hasGeo ? (
                                    <button
                                        type="button"
                                        onClick={handleDisableGps}
                                        className="font-medium text-red-50 underline decoration-white/60 underline-offset-4 hover:text-white"
                                    >
                                        Hapus lokasi
                                    </button>
                                ) : null}
                                <span className="hidden text-red-50 sm:inline">
                                    atau pilih kota populer:
                                </span>
                                <div className="hidden items-center gap-1 sm:flex">
                                    {QUICK_CITIES.slice(0, 4).map((city) => (
                                        <button
                                            key={city}
                                            type="button"
                                            onClick={() => applyFilters({ kota: city }, true)}
                                            className={`rounded-full px-2 py-1 text-[11px] font-medium transition-colors ${
                                                selectedCity === city
                                                    ? 'bg-white text-brand'
                                                    : 'text-white hover:bg-white/15'
                                            }`}
                                        >
                                            {city}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {geoMessage ? (
                                <p className="mt-2 text-[11px] text-red-50" role="status">
                                    {geoMessage}
                                </p>
                            ) : null}

                            <dl className="animate-rise animate-rise-delay-4 mt-6 hidden max-w-md grid-cols-3 divide-x divide-white/20 border-t border-white/20 pt-4 sm:grid">
                                <div className="pr-3">
                                    <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-red-50">
                                        Usaha
                                    </dt>
                                    <dd className="mt-0.5 font-display text-lg font-bold tabular-nums sm:text-xl">
                                        {animatedShops}
                                    </dd>
                                </div>
                                <div className="px-3">
                                    <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-red-50">
                                        Produk
                                    </dt>
                                    <dd className="mt-0.5 font-display text-lg font-bold tabular-nums sm:text-xl">
                                        {animatedProducts}
                                    </dd>
                                </div>
                                <div className="pl-3">
                                    <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-red-50">
                                        Ulasan
                                    </dt>
                                    <dd className="mt-0.5 font-display text-lg font-bold tabular-nums sm:text-xl">
                                        {animatedReviews}
                                    </dd>
                                </div>
                            </dl>
                        </div>

                        {heroShop ? (
                            <div className="relative hidden min-h-[300px] overflow-hidden rounded-2xl border border-white/15 bg-black/20 animate-rise animate-rise-delay-2 md:block lg:min-h-[360px]">
                                <img
                                    src={heroShop.cover_image}
                                    alt={`Etalase ${heroShop.shop_name}`}
                                    className="absolute inset-0 h-full w-full object-cover"
                                    loading="eager"
                                    fetchPriority="high"
                                />
                                <div
                                    className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/10"
                                    aria-hidden="true"
                                />

                                <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4">
                                    <span className="rounded-full border border-white/25 bg-ink/75 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
                                        Etalase pilihan
                                    </span>
                                    <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold text-ink">
                                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                        {heroShop.rating
                                            ? Number(heroShop.rating).toFixed(1).replace('.', ',')
                                            : 'Baru'}
                                    </span>
                                </div>

                                <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-200">
                                        {heroShop.category_label}
                                    </p>
                                    <h2 className="mt-1 font-display text-2xl font-extrabold leading-tight">
                                        {heroShop.shop_name}
                                    </h2>
                                    <p className="mt-1 flex items-center gap-1.5 text-xs text-white/90">
                                        <MapPin className="h-3.5 w-3.5" />
                                        {heroShop.city || heroShop.area}
                                    </p>

                                    {heroPromo ? (
                                        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-white/20 bg-ink/75 px-3 py-2">
                                            <div className="min-w-0">
                                                <p className="truncate text-[11px] text-white">
                                                    {heroPromo.name}
                                                </p>
                                                <p className="font-display text-sm font-bold text-amber-200">
                                                    {rupiah(heroPromo.discount_price)}
                                                </p>
                                            </div>
                                            <a
                                                href={heroShop.url}
                                                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-[11px] font-bold text-brand"
                                            >
                                                Lihat
                                            </a>
                                        </div>
                                    ) : (
                                        <a
                                            href={heroShop.url}
                                            className="mt-3 inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-[11px] font-bold text-brand"
                                        >
                                            Buka etalase
                                        </a>
                                    )}
                                </div>
                            </div>
                        ) : null}
                    </div>
                </div>
            </section>

            {/* Banner GPS */}
            <section className="section mt-4 sm:mt-5" aria-label="Status lokasi GPS">
                <GpsBanner
                    coords={userCoords}
                    status={gpsStatus}
                    busy={geoBusy}
                    message={geoMessage}
                    onActivate={() => handleLocate(false)}
                    onRefresh={() => handleLocate(false)}
                    onDisable={handleDisableGps}
                />
            </section>

            {/* Kategori */}
            <section data-reveal id="kategori" className="section mt-7 scroll-mt-24 sm:mt-10">
                <SectionTitle
                    title="Kategori usaha lokal"
                    href="/jelajah"
                    action="Lihat semua"
                    onAction={() => applyFilters({ kategori: null }, true)}
                />

                <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:mt-4 sm:gap-3 lg:grid-cols-4">
                    {categoryEntries.map(([key, item]) => {
                        const active = category === key;
                        const tintClass = CATEGORY_TINTS[key] || 'bg-brand-soft text-brand';

                        return (
                            <button
                                key={key}
                                type="button"
                                onClick={() => applyFilters({ kategori: active ? null : key }, true)}
                                className={`group flex min-h-[68px] items-center gap-3 rounded-xl border p-3 text-left transition-all duration-200 sm:min-h-[76px] sm:p-3.5 ${
                                    active
                                        ? 'border-brand bg-brand text-white shadow-soft'
                                        : 'border-line bg-white hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-soft'
                                }`}
                            >
                                <span
                                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors ${
                                        active ? 'bg-white/15 text-white' : tintClass
                                    }`}
                                >
                                    <CategoryIcon name={item.icon} className="h-5 w-5" />
                                </span>
                                <span className="min-w-0">
                                    <span className="block font-display text-[12.5px] font-bold leading-[1.2] sm:text-sm">
                                        {item.label}
                                    </span>
                                    <span
                                        className={`mt-0.5 hidden text-[11px] leading-snug sm:block ${
                                            active ? 'text-red-50' : 'text-muted'
                                        }`}
                                    >
                                        {item.desc}
                                    </span>
                                </span>
                            </button>
                        );
                    })}
                </div>
            </section>

            {/* UMKM baru buka */}
            {newShops.length > 0 ? (
                <section data-reveal id="baru" className="section mt-7 scroll-mt-24 sm:mt-10">
                    <SectionTitle
                        title="UMKM baru buka"
                        description="Bantu rintisan usaha kecil agar makin dikenal warga sekitar."
                        onAction={() => applyFilters({ urut: 'terbaru' }, true)}
                        action="Lihat semua"
                    />

                    <div className="rail no-scrollbar -mx-4 mt-3.5 flex gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
                        {newShops.map((shop) => (
                            <ShopCard
                                key={shop.slug}
                                shop={shop}
                                distanceKm={
                                    userCoords
                                        ? distanceKm(userCoords.lat, userCoords.lng, shop.lat, shop.lng)
                                        : shop.distance_km
                                }
                                className="w-[276px] shrink-0 snap-start sm:w-auto"
                                isFavorite={has(shop.slug)}
                                onToggleFavorite={toggle}
                            />
                        ))}
                    </div>
                </section>
            ) : null}

            {/* Promo + peta */}
            {(promos.length > 0 || shops.length > 0) && (
                <section data-reveal className="section mt-7 sm:mt-10">
                    <div className="grid gap-4 lg:grid-cols-12">
                        {promos.length > 0 ? (
                            <div className="rounded-2xl border border-line bg-white p-4 shadow-soft sm:p-5 lg:col-span-7">
                                <div className="flex items-end justify-between gap-3">
                                    <div>
                                        <p className="eyebrow text-promo">Hemat hari ini</p>
                                        <h2 className="mt-1 font-display text-lg font-bold sm:text-xl">
                                            Promo dari tetangga
                                        </h2>
                                    </div>
                                    <Link
                                        href="/promo"
                                        className="inline-flex shrink-0 items-center gap-1 py-1 text-xs font-semibold text-brand hover:text-brand-dark"
                                    >
                                        Semua promo
                                    </Link>
                                </div>

                                <div className="mt-3.5 grid gap-2.5 sm:grid-cols-3 sm:gap-3">
                                    {promos.slice(0, 3).map((promo) => {
                                        const favoriteSlug = promo.umkm?.slug || promo.shop_slug;
                                        return (
                                            <PromoCard
                                                key={promo.id}
                                                promo={promo}
                                                isFavorite={has(favoriteSlug)}
                                                onToggleFavorite={favoriteSlug ? toggle : undefined}
                                            />
                                        );
                                    })}
                                </div>
                            </div>
                        ) : null}

                        <div className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-soft lg:col-span-5">
                            <div className="flex items-start justify-between gap-3 p-4 pb-3 sm:p-5">
                                <div>
                                    <p className="eyebrow">Sekitar kamu</p>
                                    <h2 className="mt-1 font-display text-lg font-bold leading-snug">
                                        Mampir langsung atau minta diantar.
                                    </h2>
                                </div>
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                                    <Navigation className="h-4 w-4" />
                                </span>
                            </div>

                            <div className="relative mx-4 mb-1 overflow-hidden rounded-xl border border-line sm:mx-5">
                                <LeafletMap
                                    markers={mapMarkers}
                                    selectedSlug={selectedMapShop?.slug ?? null}
                                    onSelect={(marker) => {
                                        if (marker?.slug) {
                                            setSelectedMapSlug(marker.slug);
                                        }
                                    }}
                                    userCoords={userCoords}
                                    aspectClassName="aspect-[16/10] md:aspect-[16/9]"
                                />
                                {selectedMapShop ? (
                                    <div className="pointer-events-none absolute bottom-2.5 right-2.5 z-10">
                                        <a
                                            href={buildMapsRouteUrl({
                                                lat: selectedMapShop.lat,
                                                lng: selectedMapShop.lng,
                                                query: [selectedMapShop.shop_name, selectedMapShop.city]
                                                    .filter(Boolean)
                                                    .join(' '),
                                                userCoords,
                                            })}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="pointer-events-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-line bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-ink shadow-sm transition-colors hover:border-brand/30 hover:text-brand"
                                        >
                                            <Navigation className="h-3.5 w-3.5 text-brand" />
                                            <span>
                                                {userCoords ? 'Rute dari lokasimu' : 'Buka di Google Maps'}
                                            </span>
                                        </a>
                                    </div>
                                ) : null}
                            </div>

                            <div className="px-4 pt-3 sm:px-5">
                                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                                    Pilih kota cepat
                                </p>
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                    {QUICK_CITIES.map((quickCity) => {
                                        const active = selectedCity === quickCity;
                                        return (
                                            <button
                                                key={quickCity}
                                                type="button"
                                                onClick={() =>
                                                    applyFilters(
                                                        { kota: active ? null : quickCity },
                                                        true,
                                                    )
                                                }
                                                className={`inline-flex min-h-11 items-center rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                                                    active
                                                        ? 'border-brand bg-brand text-white'
                                                        : 'border-line bg-canvas text-ink-soft hover:border-brand/30 hover:bg-brand-soft hover:text-brand'
                                                }`}
                                            >
                                                {quickCity}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <ul className="mt-3 divide-y divide-line border-t border-line px-4 sm:px-5">
                                {shopsWithDistance.slice(0, 3).map((shop) => {
                                    const isSelected = selectedMapShop?.slug === shop.slug;
                                    const distText = formatDistance(shop.computedDistanceKm);
                                    const shopRouteUrl = buildMapsRouteUrl({
                                        lat: shop.lat,
                                        lng: shop.lng,
                                        query: [shop.shop_name, shop.city].filter(Boolean).join(' '),
                                        userCoords,
                                    });

                                    return (
                                        <li
                                            key={shop.slug}
                                            className={`flex items-center gap-3 py-2.5 transition-colors ${
                                                isSelected ? 'bg-brand-soft/40 -mx-2 rounded-lg px-2' : ''
                                            }`}
                                        >
                                            <button
                                                type="button"
                                                onClick={() => setSelectedMapSlug(shop.slug)}
                                                className="flex min-w-0 flex-1 items-center gap-3 text-left"
                                            >
                                                <img
                                                    src={shop.cover_image}
                                                    alt=""
                                                    className="h-9 w-9 shrink-0 rounded-lg object-cover"
                                                    loading="lazy"
                                                />
                                                <div className="min-w-0 flex-1">
                                                    <span className="block truncate text-xs font-semibold text-ink hover:text-brand">
                                                        {shop.shop_name}
                                                    </span>
                                                    <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-muted">
                                                        <span className="truncate">{shop.area}</span>
                                                        {distText ? (
                                                            <span className="shrink-0 rounded-full bg-brand-soft px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-brand">
                                                                {distText}
                                                            </span>
                                                        ) : null}
                                                    </p>
                                                </div>
                                            </button>
                                            <a
                                                href={shopRouteUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-line text-ink transition-colors hover:border-brand/30 hover:bg-brand-soft hover:text-brand sm:h-8 sm:w-8"
                                                aria-label={
                                                    userCoords
                                                        ? `Rute dari lokasimu ke ${shop.shop_name}`
                                                        : `Buka rute ke ${shop.shop_name}`
                                                }
                                            >
                                                <Navigation className="h-3.5 w-3.5" />
                                            </a>
                                        </li>
                                    );
                                })}
                            </ul>

                            {selectedMapShop ? (
                                <a
                                    href={buildMapsRouteUrl({
                                        lat: selectedMapShop.lat,
                                        lng: selectedMapShop.lng,
                                        query: [selectedMapShop.shop_name, selectedMapShop.city].filter(Boolean).join(' '),
                                        userCoords,
                                    })}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn btn-primary btn-sm mx-4 mb-4 mt-3 sm:mx-5"
                                >
                                    <MapPin className="h-4 w-4" />
                                    {userCoords ? 'Rute dari lokasimu' : 'Buka di Maps'}
                                </a>
                            ) : null}
                        </div>
                    </div>
                </section>
            )}

            {/* Direktori ringkas */}
            <section data-reveal id="direktori" className="section mt-7 scroll-mt-24 sm:mt-11">
                <div className="border-b border-line pb-5">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <p className="eyebrow">Direktori</p>
                            <h2 className="mt-1.5 font-display text-xl font-bold sm:text-2xl">
                                Pilihan di sekitarmu
                            </h2>
                            <p className="mt-1 text-xs text-muted sm:text-sm">
                                {shops.length} usaha ditemukan
                                {search ? ` untuk â€œ${search}â€` : ''}
                                {selectedCity ? ` di ${selectedCity}` : ''}
                                {selectedProvince ? ` (${selectedProvince})` : ''}
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <label htmlFor="home-sort" className="sr-only">
                                Urutkan UMKM
                            </label>
                            <div className="relative">
                                <select
                                    id="home-sort"
                                    value={sort}
                                    onChange={(event) =>
                                        applyFilters(
                                            {
                                                urut:
                                                    event.target.value === 'relevan'
                                                        ? null
                                                        : event.target.value,
                                            },
                                            true,
                                        )
                                    }
                                    className="field h-11 min-h-11 w-auto appearance-none py-0 pl-3 pr-8 text-xs font-medium"
                                >
                                    <option value="relevan">Paling relevan</option>
                                    <option value="terdekat">{userCoords ? 'Terdekat (GPS)' : 'Terdekat'}</option>
                                    <option value="rating">Rating tertinggi</option>
                                    <option value="promo">Sedang promo</option>
                                    <option value="terbaru">Paling baru</option>
                                </select>
                                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                            </div>

                            <button
                                type="button"
                                onClick={() => applyFilters({ promo: onlyPromo ? null : 1 }, true)}
                                className={`inline-flex h-11 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors ${
                                    onlyPromo
                                        ? 'border-promo bg-promo-soft text-promo'
                                        : 'border-line bg-white text-ink-soft hover:border-promo/40 hover:text-promo'
                                }`}
                            >
                                <Tag className="h-3.5 w-3.5" />
                                Promo
                            </button>
                            <button
                                type="button"
                                onClick={() => applyFilters({ buka: onlyOpen ? null : 1 }, true)}
                                className={`inline-flex h-11 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors ${
                                    onlyOpen
                                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                                        : 'border-line bg-white text-ink-soft hover:border-emerald-500/40 hover:text-emerald-700'
                                }`}
                            >
                                <Clock className="h-3.5 w-3.5" />
                                Buka
                            </button>
                            {hasActiveFilters ? (
                                <button
                                    type="button"
                                    onClick={resetAllFilters}
                                    className="inline-flex h-11 items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-brand hover:bg-brand-soft"
                                >
                                    Reset
                                </button>
                            ) : null}
                        </div>
                    </div>

                    <div className="rail no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:flex-wrap sm:px-0">
                        <button
                            type="button"
                            onClick={() => applyFilters({ kategori: null }, true)}
                            className={`pill shrink-0 whitespace-nowrap ${
                                category === '' ? 'pill-active' : ''
                            }`}
                        >
                            Semua
                        </button>
                        {categoryEntries.map(([key, item]) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => applyFilters({ kategori: key }, true)}
                                className={`pill shrink-0 whitespace-nowrap ${
                                    category === key ? 'pill-active' : ''
                                }`}
                            >
                                <CategoryIcon name={item.icon} className="h-3.5 w-3.5" />
                                {item.label}
                            </button>
                        ))}
                        {minRating ? (
                            <button
                                type="button"
                                onClick={() => applyFilters({ rating: null }, true)}
                                className="pill shrink-0 whitespace-nowrap"
                            >
                                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                                Rating {minRating}+
                            </button>
                        ) : null}
                        <Link
                            href="/jelajah"
                            className="ml-auto hidden shrink-0 items-center gap-1 px-2 text-xs font-semibold text-brand hover:text-brand-dark sm:inline-flex"
                        >
                            Filter lengkap
                        </Link>
                    </div>
                </div>

                {shops.length === 0 ? (
                    <div className="mt-5 rounded-2xl border border-dashed border-line-strong bg-white px-6 py-14 text-center">
                        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-canvas text-muted">
                            <Search className="h-5 w-5" />
                        </span>
                        <h3 className="mt-4 font-display text-lg font-bold">Belum ada yang cocok</h3>
                        <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
                            Coba kata kunci lain, atau hapus filter promo dan status buka.
                        </p>
                        <button type="button" onClick={resetAllFilters} className="btn btn-outline mt-5">
                            Tampilkan semua UMKM
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
                            {directoryShops.map((shop) => (
                                <ShopCard
                                    key={shop.slug}
                                    shop={shop}
                                    distanceKm={shop.computedDistanceKm}
                                    isFavorite={has(shop.slug)}
                                    onToggleFavorite={toggle}
                                />
                            ))}
                        </div>

                        {shops.length > directoryShops.length ? (
                            <div className="mt-4 flex justify-center">
                                <Link href="/jelajah" className="btn btn-outline">
                                    Lihat semua {shops.length} UMKM
                                </Link>
                            </div>
                        ) : null}
                    </>
                )}
            </section>

            {/* Ulasan */}
            {testimonials.length > 0 ? (
                <section data-reveal className="section mt-8 sm:mt-12">
                    <SectionTitle
                        eyebrow="Kata warga sekitar"
                        title="Ulasan jujur dari pembeli"
                        description={`Rating rata-rata ${Number(testimonialsAvgRating || 0)
                            .toFixed(1)
                            .replace('.', ',')} dari ${stats.reviews} ulasan.`}
                    />

                    <div className="mt-3.5 grid gap-3 sm:mt-4 sm:grid-cols-3">
                        {testimonials.map((review) => (
                            <figure
                                key={review.id}
                                className="flex h-full flex-col rounded-2xl border border-line bg-white p-4"
                            >
                                <div className="flex items-center gap-0.5">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <Star
                                            key={star}
                                            className={`h-3.5 w-3.5 ${
                                                star <= review.rating
                                                    ? 'fill-amber-400 text-amber-400'
                                                    : 'text-line-strong'
                                            }`}
                                        />
                                    ))}
                                </div>
                                <blockquote className="mt-2.5 flex-1 text-[13px] leading-relaxed text-ink-soft">
                                    â€œ{review.comment}â€
                                </blockquote>
                                <figcaption className="mt-3.5 flex items-center gap-2.5 border-t border-line pt-3.5">
                                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-soft text-[10px] font-bold text-brand">
                                        {initials(review.reviewer_name)}
                                    </span>
                                    <span className="min-w-0">
                                        <span className="block truncate text-xs font-semibold">
                                            {review.reviewer_name}
                                        </span>
                                        <a
                                            href={review.shop_url}
                                            className="block truncate text-[11px] text-muted hover:text-brand"
                                        >
                                            {review.shop_name}
                                        </a>
                                    </span>
                                </figcaption>
                            </figure>
                        ))}
                    </div>
                </section>
            ) : null}

            <span id="cara-kerja" className="block scroll-mt-24" />
            <span id="poster-studio" className="block scroll-mt-24" />

            {/* Untuk pemilik usaha */}
            <section data-reveal className="section mt-8 sm:mt-12">
                <div className="overflow-hidden rounded-2xl bg-ink text-white sm:rounded-[26px]">
                    <div className="grid gap-6 p-5 sm:p-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-12 lg:p-10">
                        <div>
                            <p className="inline-flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.2em] text-amber-300">
                                <Store className="h-3.5 w-3.5" />
                                Untuk pemilik usaha
                            </p>
                            <h2 className="mt-2.5 max-w-md font-display text-2xl font-bold leading-tight sm:text-[1.9rem]">
                                Etalase, poster, dan QR dalam satu dashboard.
                            </h2>
                            <p className="mt-2.5 max-w-md text-[13px] leading-relaxed text-white/65 sm:text-sm">
                                Tidak perlu jago desain atau coding. Masukkan nama usaha dan produk,
                                bagikan tautannya ke pelanggan hari ini juga.
                            </p>

                            <ul className="mt-5 space-y-3 text-[13px]">
                                {[
                                    'Halaman toko gratis dengan katalog dan promo.',
                                    'Poster 1080×1350 plus caption WhatsApp dan Instagram.',
                                    'Kartu QR untuk ditempel di meja atau etalase.',
                                ].map((item) => (
                                    <li key={item} className="flex items-start gap-2.5">
                                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white/10">
                                            <Check className="h-3 w-3 text-amber-300" />
                                        </span>
                                        <span className="text-white/80">{item}</span>
                                    </li>
                                ))}
                            </ul>

                            <div className="mt-6 flex flex-wrap gap-2.5">
                                <Link
                                    href={isAuthenticated ? '/dashboard' : '/daftar'}
                                    className="btn btn-primary"
                                >
                                    Buka etalase gratis
                                </Link>
                                <a href="/masuk-demo" className="btn border border-white/20 bg-white/5 text-white hover:bg-white/10">
                                    Coba akun demo
                                </a>
                            </div>
                        </div>

                        <div className="relative hidden min-h-[300px] overflow-hidden rounded-2xl border border-white/10 bg-white/5 lg:block">
                            <img
                                src="/images/seed/kopi-susu.jpg"
                                alt="Contoh poster promosi buatan Poster Studio"
                                className="absolute inset-0 h-full w-full object-cover"
                                loading="lazy"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                            <div className="absolute left-4 top-4 flex items-center gap-2">
                                <span className="rounded-md bg-brand px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.1em] text-white">
                                    Promo hari ini
                                </span>
                                <span className="rounded-md bg-white/90 px-2 py-1 text-[10px] font-semibold text-ink">
                                    1080 × 1350
                                </span>
                            </div>
                            <div className="absolute inset-x-0 bottom-0 p-5">
                                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-300">
                                    Kopi Sudut Gang
                                </p>
                                <p className="mt-1 font-display text-xl font-extrabold">
                                    Kopi Susu Gula Aren
                                </p>
                                <div className="mt-2 flex items-end justify-between gap-3">
                                    <p className="font-display text-2xl font-extrabold text-amber-300">
                                        Rp18.000
                                    </p>
                                    <span className="rounded-lg bg-white px-3 py-1.5 text-[11px] font-bold text-brand">
                                        Pesan via WA
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* CTA penutup */}
            <section data-reveal className="section mt-6 sm:mt-9">
                <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-line bg-brand-soft px-5 py-5 sm:flex-row sm:items-center sm:px-7 sm:py-6">
                    <div>
                        <h2 className="font-display text-lg font-bold sm:text-xl">
                            Punya usaha yang belum dikenal?
                        </h2>
                        <p className="mt-1 text-[13px] text-muted">
                            Daftar hari ini, gratis, tanpa perlu kartu kredit.
                        </p>
                    </div>
                    <div className="flex w-full shrink-0 gap-2 sm:w-auto">
                        <Link href="/daftar" className="btn btn-primary flex-1 sm:flex-none">
                            Daftarkan tokomu
                        </Link>
                        <Link href="/bantuan" className="btn btn-outline flex-1 bg-transparent sm:flex-none">
                            Tanya jawab
                        </Link>
                    </div>
                </div>
            </section>
        </AppLayout>
    );
}
