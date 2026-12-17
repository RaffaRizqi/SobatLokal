import { useState } from 'react';
import {
    ArrowLeft,
    ArrowRight,
    Clock,
    Copy,
    MapPin,
    Navigation,
    Plus,
    Search,
    ShieldCheck,
    ShoppingBag,
    Star,
    Tag,
} from 'lucide-react';
import BrandLogo from '../BrandLogo';
import { rupiah } from '../../lib/format';
import { RevealSection, ScrollProgressBar } from '../../lib/motion';
import LocationCard from './LocationCard';
import ReviewSection from './ReviewSection';

const DEFAULT_SECTION_ORDER = ['katalog', 'poster', 'ulasan', 'lokasi'];

function resolveLayoutConfig(umkm) {
    const cfg =
        umkm?.layout_config && typeof umkm.layout_config === 'object' ? umkm.layout_config : {};
    const valid = new Set(DEFAULT_SECTION_ORDER);
    const rawOrder = Array.isArray(cfg.section_order)
        ? cfg.section_order.filter((key) => valid.has(key))
        : [];
    const dedupedOrder = [...new Set(rawOrder)];
    const sectionOrder = [
        ...dedupedOrder,
        ...DEFAULT_SECTION_ORDER.filter((key) => !dedupedOrder.includes(key)),
    ];
    const hiddenSections = new Set(
        Array.isArray(cfg.hidden_sections) ? cfg.hidden_sections : [],
    );

    return {
        heroLayout: ['split', 'centered', 'banner'].includes(cfg.hero_layout)
            ? cfg.hero_layout
            : 'split',
        catalogLayout: ['grid', 'list'].includes(cfg.catalog_layout)
            ? cfg.catalog_layout
            : 'grid',
        sectionOrder,
        hiddenSections,
        tagline: typeof cfg.tagline === 'string' ? cfg.tagline.trim() : '',
        ctaLabel: typeof cfg.cta_label === 'string' ? cfg.cta_label.trim() : '',
    };
}

function WhatsAppIcon({ className = 'h-4 w-4' }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
        </svg>
    );
}

export default function MinimalisTheme({
    umkm,
    products = [],
    posters = [],
    reviews = [],
    reviewStoreUrl,
    onTrack,
    onAddToCart,
    cartCount = 0,
    onOpenCart,
    posterSection = null,
}) {
    const [copiedLink, setCopiedLink] = useState(false);

    const accent = umkm.accent_color || '#D92332';
    const layout = resolveLayoutConfig(umkm);
    const primaryCtaLabel = layout.ctaLabel || 'Pesan via WhatsApp';
    const promo = products.find((product) => product.is_promo && product.discount_price) || null;
    const coverImage = umkm.cover_image || '/images/seed/hero-warung.jpg';
    const ratingText = umkm.rating ? Number(umkm.rating).toFixed(1).replace('.', ',') : null;

    const handleShareCopy = () => {
        const url = umkm.storefront_url || window.location.href;
        navigator.clipboard?.writeText(url).then(() => {
            setCopiedLink(true);
            setTimeout(() => setCopiedLink(false), 2000);
        });
    };

    const navItems = [
        { key: 'katalog', href: '#produk', label: 'Katalog' },
        ...(posters.length > 0 ? [{ key: 'poster', href: '#poster', label: 'Poster' }] : []),
        { key: 'ulasan', href: '#ulasan', label: 'Ulasan' },
        { key: 'lokasi', href: '#lokasi', label: 'Lokasi' },
    ];
    const orderedNavItems = layout.sectionOrder
        .filter((key) => !layout.hiddenSections.has(key))
        .map((key) => navItems.find((item) => item.key === key))
        .filter(Boolean);

    const renderCatalogSection = () => (
        <RevealSection as="section" id="produk" key="katalog" className="section mt-14 scroll-mt-24">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p
                        className="text-[11px] font-semibold uppercase tracking-[0.16em]"
                        style={{ color: accent }}
                    >
                        Katalog
                    </p>
                    <h2 className="mt-2 font-display text-2xl font-bold md:text-3xl">
                        Yang bisa kamu pesan
                    </h2>
                </div>
                <p className="text-xs text-muted">
                    {products.length} produk · harga sudah termasuk pajak bila ada.
                </p>
            </div>

            {products.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-dashed border-line-strong px-6 py-12 text-center">
                    <p className="text-sm font-semibold">Katalog masih disiapkan</p>
                    <p className="mt-1 text-xs text-muted">
                        Hubungi pemilik lewat WhatsApp untuk menanyakan produk yang tersedia.
                    </p>
                    <a
                        href={umkm.wa_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onTrack?.('wa')}
                        className="btn btn-wa mt-4 whitespace-nowrap"
                    >
                        Tanya lewat WhatsApp
                    </a>
                </div>
            ) : layout.catalogLayout === 'list' ? (
                <div className="mt-6 space-y-3">
                    {products.map((product, index) => (
                        <RevealSection
                            as="article"
                            key={product.id}
                            delay={Math.min(index * 40, 200)}
                            className="group flex flex-col gap-3.5 rounded-xl border border-line bg-white p-3.5 transition-colors hover:border-line-strong sm:flex-row sm:items-center sm:p-4"
                        >
                            <div className="relative h-24 w-full shrink-0 overflow-hidden rounded-lg bg-canvas sm:h-20 sm:w-20">
                                <img
                                    src={product.image_url || '/images/seed/hero-warung.jpg'}
                                    alt={product.name}
                                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                                    loading="lazy"
                                />
                                {product.is_promo && product.discount_price && product.price > 0 ? (
                                    <span className="absolute left-1.5 top-1.5 badge badge-promo shadow-sm">
                                        -{Math.round((1 - product.discount_price / product.price) * 100)}%
                                    </span>
                                ) : null}
                            </div>

                            <div className="min-w-0 flex-1">
                                <h3 className="text-sm font-semibold leading-snug">
                                    {product.name}
                                </h3>
                                {product.description ? (
                                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
                                        {product.description}
                                    </p>
                                ) : null}
                                <div className="mt-2 flex items-baseline gap-2">
                                    <span className="text-sm font-bold tabular-nums" style={{ color: accent }}>
                                        {rupiah(product.final_price)}
                                    </span>
                                    {product.is_promo && product.discount_price ? (
                                        <span className="text-[11px] text-muted line-through tabular-nums">
                                            {rupiah(product.price)}
                                        </span>
                                    ) : null}
                                </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => onAddToCart?.(product)}
                                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-ink px-3.5 text-xs font-semibold text-white transition hover:bg-zinc-800 active:scale-95 sm:flex-initial"
                                >
                                    <Plus className="h-3.5 w-3.5 shrink-0" />
                                    Keranjang
                                </button>
                                <a
                                    href={product.wa_link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={() => onTrack?.('wa')}
                                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-white transition hover:opacity-90"
                                    style={{ backgroundColor: accent }}
                                    title={`Pesan ${product.name} lewat WhatsApp`}
                                    aria-label={`Pesan ${product.name} lewat WhatsApp`}
                                >
                                    <WhatsAppIcon className="h-4 w-4 shrink-0" />
                                </a>
                            </div>
                        </RevealSection>
                    ))}
                </div>
            ) : (
                <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6">
                    {products.map((product, index) => (
                        <RevealSection
                            as="article"
                            key={product.id}
                            delay={Math.min(index * 50, 250)}
                            className="card-lift group overflow-hidden rounded-xl border border-line bg-white transition-colors hover:border-line-strong"
                        >
                            <div className="relative overflow-hidden">
                                <img
                                    src={product.image_url || '/images/seed/hero-warung.jpg'}
                                    alt={product.name}
                                    className="aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                                    loading="lazy"
                                />
                                {product.is_promo && product.discount_price && product.price > 0 ? (
                                    <span className="absolute left-2.5 top-2.5 badge badge-promo shadow-sm">
                                        <Tag className="h-3 w-3" />-
                                        {Math.round(
                                            (1 - product.discount_price / product.price) * 100,
                                        )}
                                        %
                                    </span>
                                ) : null}
                            </div>
                            <div className="flex flex-col p-3.5">
                                <h3 className="text-sm font-semibold leading-snug">
                                    {product.name}
                                </h3>
                                {product.description ? (
                                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted">
                                        {product.description}
                                    </p>
                                ) : null}
                                <div className="mt-2.5 flex items-baseline gap-2">
                                    <span className="text-sm font-bold tabular-nums">
                                        {rupiah(product.final_price)}
                                    </span>
                                    {product.is_promo && product.discount_price ? (
                                        <span className="text-[11px] text-muted line-through tabular-nums">
                                            {rupiah(product.price)}
                                        </span>
                                    ) : null}
                                </div>
                                <div className="mt-3 flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => onAddToCart?.(product)}
                                        className="inline-flex min-h-11 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-ink px-2 text-[11px] font-semibold text-white transition hover:bg-zinc-800 active:scale-95 sm:px-3 sm:text-xs"
                                    >
                                        <Plus className="h-3.5 w-3.5 shrink-0" />
                                        Keranjang
                                    </button>
                                    <a
                                        href={product.wa_link}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={() => onTrack?.('wa')}
                                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-white transition hover:opacity-90"
                                        style={{ backgroundColor: accent }}
                                        title={`Pesan ${product.name} lewat WhatsApp`}
                                        aria-label={`Pesan ${product.name} lewat WhatsApp`}
                                    >
                                        <WhatsAppIcon className="h-4 w-4 shrink-0" />
                                    </a>
                                </div>
                            </div>
                        </RevealSection>
                    ))}
                </div>
            )}
        </RevealSection>
    );

    const renderSectionByKey = (key) => {
        if (key === 'katalog') return renderCatalogSection();
        if (key === 'poster') {
            return posterSection ? (
                <RevealSection key="poster" className="section mt-16">
                    {posterSection}
                </RevealSection>
            ) : null;
        }
        if (key === 'ulasan') {
            return (
                <RevealSection key="ulasan" className="section mt-16">
                    <ReviewSection
                        umkm={umkm}
                        reviews={reviews}
                        reviewStoreUrl={reviewStoreUrl}
                        variant="minimalis"
                    />
                </RevealSection>
            );
        }
        if (key === 'lokasi') {
            return (
                <RevealSection key="lokasi">
                    <LocationCard umkm={umkm} variant="minimalis" onTrack={onTrack} />
                </RevealSection>
            );
        }
        return null;
    };

    return (
        <div className="min-h-screen bg-white text-ink pb-24 md:pb-0" style={{ '--accent': accent }}>
            <ScrollProgressBar />
            <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
                <div className="section flex h-16 items-center justify-between gap-4">
                    <a href={umkm.home_url} className="flex items-center gap-2.5">
                        <BrandLogo iconClassName="h-8 w-8 shrink-0" wordmarkClassName="text-base" />
                    </a>

                    <nav className="hidden items-center gap-1 md:flex">
                        {orderedNavItems.map((item) => (
                            <a
                                key={item.key}
                                href={item.href}
                                className="rounded-lg px-3 py-2 text-xs font-medium text-muted hover:bg-canvas hover:text-ink"
                            >
                                {item.label}
                            </a>
                        ))}
                    </nav>

                    <div className="flex items-center gap-2">
                        {cartCount > 0 ? (
                            <button
                                type="button"
                                onClick={onOpenCart}
                                className="btn min-h-11 whitespace-nowrap px-3.5 py-2 text-xs text-white"
                                style={{ backgroundColor: accent }}
                            >
                                <ShoppingBag className="h-4 w-4 shrink-0" />
                                Keranjang ({cartCount})
                            </button>
                        ) : null}
                        <button
                            type="button"
                            onClick={handleShareCopy}
                            className="hidden h-11 items-center gap-1.5 rounded-lg border border-line px-3 text-[11px] font-medium text-muted hover:border-ink/25 hover:text-ink sm:flex"
                        >
                            <Copy className="h-3.5 w-3.5" />
                            <span>{copiedLink ? 'Tersalin' : 'Bagikan'}</span>
                        </button>
                        <a
                            href={umkm.home_url}
                            className="flex h-11 w-11 items-center justify-center rounded-lg border border-line text-muted hover:border-ink/25 hover:text-ink"
                            title="Kembali ke direktori"
                            aria-label="Kembali ke direktori"
                        >
                            <Search className="h-4 w-4" />
                        </a>
                    </div>
                </div>
            </header>

            {layout.heroLayout === 'banner' ? (
                <section className="relative overflow-hidden bg-ink text-white">
                    <img
                        src={coverImage}
                        alt={`Produk andalan ${umkm.shop_name}`}
                        fetchPriority="high"
                        className="absolute inset-0 h-full w-full object-cover opacity-40"
                    />
                    <div
                        className="absolute inset-0 bg-gradient-to-t from-ink via-ink/70 to-ink/35"
                        aria-hidden="true"
                    />
                    <div className="section relative py-12 md:py-18">
                        <a
                            href={`${umkm.home_url}#direktori`}
                            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/75 hover:text-white"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Semua UMKM
                        </a>

                        <div className="animate-rise mt-6 max-w-3xl">
                            <div className="flex flex-wrap items-center gap-2">
                                <span
                                    className="badge text-white"
                                    style={{ backgroundColor: accent }}
                                >
                                    {umkm.category_label}
                                </span>
                                {umkm.is_new ? (
                                    <span className="badge bg-white/15 text-white">
                                        Baru terdaftar
                                    </span>
                                ) : null}
                                <span
                                    className={`badge ${
                                        umkm.is_open
                                            ? 'bg-emerald-500/20 text-emerald-200'
                                            : 'bg-red-500/20 text-red-200'
                                    }`}
                                >
                                    {umkm.is_open ? 'Sedang buka' : 'Tutup sementara'}
                                </span>
                            </div>

                            {layout.tagline ? (
                                <p className="mt-4 text-sm font-semibold text-white/85 md:text-base">
                                    {layout.tagline}
                                </p>
                            ) : null}

                            {umkm.logo_url ? (
                                <img
                                    src={umkm.logo_url}
                                    alt={`Logo ${umkm.shop_name}`}
                                    className="mt-5 h-16 w-16 rounded-2xl border border-white/25 object-cover shadow-lg"
                                />
                            ) : null}

                            <h1 className="mt-3 font-display text-3xl font-extrabold leading-[1.03] tracking-[-0.04em] sm:text-5xl">
                                {umkm.shop_name}
                            </h1>

                            <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/80 md:text-base">
                                {umkm.description ||
                                    'Etalase kecil yang dikelola langsung oleh pemiliknya. Silakan lihat katalog di bawah atau hubungi lewat WhatsApp.'}
                            </p>

                            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/75">
                                {ratingText ? (
                                    <span className="inline-flex items-center gap-1.5 font-medium text-white">
                                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                                        {ratingText} ({umkm.reviews_count} ulasan)
                                    </span>
                                ) : null}
                                {umkm.address ? (
                                    <span className="inline-flex items-center gap-1.5">
                                        <MapPin className="h-3.5 w-3.5" />
                                        {umkm.address}
                                    </span>
                                ) : null}
                                {umkm.open_hours ? (
                                    <span className="inline-flex items-center gap-1.5">
                                        <Clock className="h-3.5 w-3.5" />
                                        {umkm.open_hours}
                                    </span>
                                ) : null}
                            </div>

                            <div className="mt-6 flex flex-wrap gap-3">
                                <a
                                    href={umkm.wa_link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={() => onTrack?.('wa')}
                                    className="btn whitespace-nowrap text-white"
                                    style={{ backgroundColor: accent }}
                                >
                                    <WhatsAppIcon className="h-4 w-4 shrink-0" />
                                    {primaryCtaLabel}
                                </a>
                                <a
                                    href={umkm.maps_route_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={() => onTrack?.('maps')}
                                    className="btn whitespace-nowrap border border-white/25 bg-white/10 text-white hover:bg-white/20"
                                >
                                    <Navigation className="h-4 w-4 shrink-0" />
                                    Rute ke lokasi
                                </a>
                            </div>
                        </div>
                    </div>
                </section>
            ) : (
                <div className="section pt-5">
                    <a
                        href={`${umkm.home_url}#direktori`}
                        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted hover:text-ink"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Semua UMKM
                    </a>

                    {layout.heroLayout === 'centered' ? (
                        <div className="animate-rise mt-6">
                            <div className="mx-auto max-w-2xl text-center">
                                <div className="flex flex-wrap items-center justify-center gap-2">
                                    <span
                                        className="badge"
                                        style={{ background: `${accent}14`, color: accent }}
                                    >
                                        {umkm.category_label}
                                    </span>
                                    {umkm.is_new ? (
                                        <span className="badge badge-new">Baru terdaftar</span>
                                    ) : null}
                                    <span
                                        className={`badge ${
                                            umkm.is_open
                                                ? 'bg-emerald-50 text-emerald-700'
                                                : 'bg-red-50 text-red-700'
                                        }`}
                                    >
                                        {umkm.is_open ? 'Sedang buka' : 'Tutup sementara'}
                                    </span>
                                </div>

                                {layout.tagline ? (
                                    <p
                                        className="mt-4 text-sm font-semibold md:text-base"
                                        style={{ color: accent }}
                                    >
                                        {layout.tagline}
                                    </p>
                                ) : null}

                                <h1 className="mt-3 font-display text-3xl font-extrabold leading-[1.03] tracking-[-0.04em] sm:text-4xl lg:text-[3.4rem]">
                                    {umkm.shop_name}
                                </h1>

                                <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-ink-soft md:text-base">
                                    {umkm.description ||
                                        'Etalase kecil yang dikelola langsung oleh pemiliknya. Silakan lihat katalog di bawah atau hubungi lewat WhatsApp.'}
                                </p>

                                <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted">
                                    {ratingText ? (
                                        <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                                            <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                                            {ratingText}{' '}
                                            <span className="font-normal text-muted">
                                                ({umkm.reviews_count} ulasan)
                                            </span>
                                        </span>
                                    ) : null}
                                    {umkm.address ? (
                                        <span className="inline-flex items-center gap-1.5">
                                            <MapPin className="h-3.5 w-3.5" />
                                            {umkm.address}
                                        </span>
                                    ) : null}
                                    {umkm.open_hours ? (
                                        <span className="inline-flex items-center gap-1.5">
                                            <Clock className="h-3.5 w-3.5" />
                                            {umkm.open_hours}
                                        </span>
                                    ) : null}
                                </div>

                                <div className="mt-6 flex flex-wrap justify-center gap-3">
                                    <a
                                        href={umkm.wa_link}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={() => onTrack?.('wa')}
                                        className="btn whitespace-nowrap text-white"
                                        style={{ backgroundColor: accent }}
                                    >
                                        <WhatsAppIcon className="h-4 w-4 shrink-0" />
                                        {primaryCtaLabel}
                                    </a>
                                    <a
                                        href={umkm.maps_route_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={() => onTrack?.('maps')}
                                        className="btn btn-outline whitespace-nowrap"
                                    >
                                        <Navigation className="h-4 w-4 shrink-0" />
                                        Rute ke lokasi
                                    </a>
                                </div>
                            </div>

                            <div className="mx-auto mt-8 max-w-3xl">
                                <figure className="overflow-hidden rounded-2xl border border-line bg-canvas">
                                    <img
                                        src={coverImage}
                                        alt={`Produk andalan ${umkm.shop_name}`}
                                        fetchPriority="high"
                                        className="aspect-[16/9] w-full object-cover"
                                    />
                                </figure>
                            </div>
                        </div>
                    ) : (
                        <div className="animate-rise mt-5 grid gap-8 md:grid-cols-[1.1fr_0.9fr] md:items-start lg:gap-14">
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <span
                                        className="badge"
                                        style={{ background: `${accent}14`, color: accent }}
                                    >
                                        {umkm.category_label}
                                    </span>
                                    {umkm.is_new ? (
                                        <span className="badge badge-new">Baru terdaftar</span>
                                    ) : null}
                                    <span
                                        className={`badge ${
                                            umkm.is_open
                                                ? 'bg-emerald-50 text-emerald-700'
                                                : 'bg-red-50 text-red-700'
                                        }`}
                                    >
                                        {umkm.is_open ? 'Sedang buka' : 'Tutup sementara'}
                                    </span>
                                </div>

                                {layout.tagline ? (
                                    <p
                                        className="mt-4 text-sm font-semibold md:text-base"
                                        style={{ color: accent }}
                                    >
                                        {layout.tagline}
                                    </p>
                                ) : null}

                                <h1 className="mt-3 font-display text-3xl font-extrabold leading-[1.03] tracking-[-0.04em] sm:text-4xl lg:text-[3.4rem]">
                                    {umkm.shop_name}
                                </h1>

                                {umkm.description ? (
                                    <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-soft md:text-base">
                                        {umkm.description}
                                    </p>
                                ) : (
                                    <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
                                        Etalase kecil yang dikelola langsung oleh pemiliknya.
                                        Silakan lihat katalog di bawah atau hubungi lewat WhatsApp.
                                    </p>
                                )}

                                <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
                                    {ratingText ? (
                                        <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                                            <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                                            {ratingText}
                                            <span className="font-normal text-muted">
                                                ({umkm.reviews_count} ulasan)
                                            </span>
                                        </span>
                                    ) : null}
                                    {umkm.address ? (
                                        <span className="inline-flex items-center gap-1.5">
                                            <MapPin className="h-3.5 w-3.5" />
                                            {umkm.address}
                                        </span>
                                    ) : null}
                                    {umkm.open_hours ? (
                                        <span className="inline-flex items-center gap-1.5">
                                            <Clock className="h-3.5 w-3.5" />
                                            {umkm.open_hours}
                                        </span>
                                    ) : null}
                                </div>

                                <div className="mt-6 flex flex-wrap gap-3">
                                    <a
                                        href={umkm.wa_link}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={() => onTrack?.('wa')}
                                        className="btn whitespace-nowrap text-white"
                                        style={{ backgroundColor: accent }}
                                    >
                                        <WhatsAppIcon className="h-4 w-4 shrink-0" />
                                        {primaryCtaLabel}
                                    </a>
                                    <a
                                        href={umkm.maps_route_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={() => onTrack?.('maps')}
                                        className="btn btn-outline whitespace-nowrap"
                                    >
                                        <Navigation className="h-4 w-4 shrink-0" />
                                        Rute ke lokasi
                                    </a>
                                </div>
                            </div>

                            <div className="relative">
                                <figure className="overflow-hidden rounded-2xl border border-line bg-canvas">
                                    <img
                                        src={coverImage}
                                        alt={`Produk andalan ${umkm.shop_name}`}
                                        fetchPriority="high"
                                        className="aspect-[4/3] w-full object-cover"
                                    />
                                </figure>
                                <div className="mt-3 flex items-center justify-between gap-4 rounded-xl border border-line px-4 py-3">
                                    <div className="min-w-0">
                                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                                            Dikelola langsung oleh
                                        </p>
                                        <p className="mt-0.5 truncate text-xs font-semibold">
                                            {umkm.owner_name}
                                        </p>
                                    </div>
                                    <span
                                        className="flex shrink-0 items-center gap-1.5 text-[11px] font-medium"
                                        style={{ color: accent }}
                                    >
                                        <ShieldCheck className="h-3.5 w-3.5" />
                                        Terverifikasi
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {promo ? (
                <div className="section mt-8">
                    <div
                        className="flex flex-col gap-4 rounded-2xl border px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                        style={{
                            borderColor: `${accent}33`,
                            background: `${accent}0F`,
                        }}
                    >
                        <div className="flex items-center gap-3.5">
                            <span
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white"
                                style={{ background: accent }}
                            >
                                <Tag className="h-4 w-4" />
                            </span>
                            <div>
                                <p
                                    className="text-[10px] font-semibold uppercase tracking-[0.14em]"
                                    style={{ color: accent }}
                                >
                                    Lagi promo hari ini
                                </p>
                                <p className="mt-0.5 text-sm font-semibold">
                                    {promo.name} -{' '}
                                    <span className="tabular-nums">
                                        {rupiah(promo.discount_price)}
                                    </span>
                                    <span className="ml-1 text-xs font-normal text-muted line-through tabular-nums">
                                        {rupiah(promo.price)}
                                    </span>
                                </p>
                            </div>
                        </div>
                        <a
                            href={promo.wa_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => onTrack?.('wa')}
                            className="btn btn-sm btn-dark shrink-0 whitespace-nowrap"
                        >
                            Pesan promo
                            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                        </a>
                    </div>
                </div>
            ) : null}

            {layout.sectionOrder
                .filter((key) => !layout.hiddenSections.has(key))
                .map((key) => renderSectionByKey(key))}

            <footer className="mt-16 border-t border-line">
                <div className="section flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <p className="font-display text-sm font-bold">{umkm.shop_name}</p>
                        <p className="mt-1 text-[11px] text-muted">
                            Etalase dikelola sendiri oleh pemilik usaha. Dibuat dengan SobatLokal.
                        </p>
                    </div>
                    <a
                        href={umkm.home_url}
                        className="btn btn-outline btn-sm whitespace-nowrap"
                    >
                        Jelajah UMKM lain
                    </a>
                </div>
            </footer>

            {cartCount > 0 ? (
                <button
                    type="button"
                    onClick={onOpenCart}
                    className="btn fixed bottom-6 right-6 z-40 hidden min-h-12 whitespace-nowrap text-white shadow-lift md:inline-flex"
                    style={{ backgroundColor: accent }}
                >
                    <ShoppingBag className="h-4 w-4 shrink-0" />
                    Keranjang ({cartCount})
                </button>
            ) : null}

            <div className="sticky-mobile">
                <div className="mx-auto flex max-w-lg items-center gap-2">
                    <a
                        href={umkm.maps_route_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onTrack?.('maps')}
                        className="btn btn-outline min-h-11 shrink-0 whitespace-nowrap !px-3.5"
                    >
                        <Navigation className="h-4 w-4 shrink-0" />
                        Rute
                    </a>
                    {cartCount > 0 ? (
                        <>
                            <button
                                type="button"
                                onClick={onOpenCart}
                                className="btn min-h-11 flex-1 whitespace-nowrap !px-4 text-white"
                                style={{ backgroundColor: accent }}
                            >
                                <ShoppingBag className="h-4 w-4 shrink-0" />
                                Keranjang ({cartCount})
                            </button>
                            <a
                                href={umkm.wa_link}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => onTrack?.('wa')}
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-white"
                                style={{ color: accent }}
                                aria-label="Pesan via WhatsApp"
                            >
                                <WhatsAppIcon className="h-4 w-4" />
                            </a>
                        </>
                    ) : (
                        <a
                            href={umkm.wa_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => onTrack?.('wa')}
                            className="btn flex-1 whitespace-nowrap text-white"
                            style={{ backgroundColor: accent }}
                        >
                            <WhatsAppIcon className="h-4 w-4 shrink-0" />
                            {primaryCtaLabel}
                        </a>
                    )}
                </div>
            </div>
        </div>
    );
}
