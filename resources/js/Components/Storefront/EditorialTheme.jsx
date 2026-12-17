import {
    ArrowLeft,
    ArrowRight,
    Clock,
    MapPin,
    Navigation,
    Plus,
    ShoppingBag,
    Tag,
    Star,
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

export default function EditorialTheme({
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
    const accent = umkm.accent_color || '#9F1239';
    const layout = resolveLayoutConfig(umkm);
    const primaryCtaLabel = layout.ctaLabel || 'Pesan via WhatsApp';
    const promo = products.find((product) => product.is_promo && product.discount_price) || null;
    const coverImage = umkm.cover_image || '/images/seed/hero-warung.jpg';
    const ratingText = umkm.rating ? Number(umkm.rating).toFixed(1).replace('.', ',') : null;

    const navItems = [
        { key: 'katalog', href: '#katalog', label: 'Koleksi' },
        ...(posters.length > 0 ? [{ key: 'poster', href: '#poster', label: 'Poster' }] : []),
        { key: 'ulasan', href: '#ulasan', label: 'Ulasan' },
        { key: 'lokasi', href: '#lokasi', label: 'Lokasi' },
    ];
    const orderedNavItems = layout.sectionOrder
        .filter((key) => !layout.hiddenSections.has(key))
        .map((key) => navItems.find((item) => item.key === key))
        .filter(Boolean);

    const renderCatalogSection = () => (
        <RevealSection as="section" id="katalog" key="katalog" className="section mt-16 scroll-mt-24">
            <div className="flex flex-col gap-3 border-b border-[#18181B]/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p
                        className="text-[11px] font-bold uppercase tracking-[0.22em]"
                        style={{ color: accent }}
                    >
                        Kurasi Pilihan
                    </p>
                    <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#18181B] md:text-4xl">
                        Katalog &amp; karya pilihan
                    </h2>
                </div>
                <p className="font-mono text-xs text-[#6B6257]">
                    {products.length} item tersedia · langsung dari pemilik
                </p>
            </div>

            {products.length === 0 ? (
                <div className="mt-8 rounded-2xl border border-dashed border-[#D6CCC0] bg-white/70 px-6 py-12 text-center">
                    <p className="font-serif text-xl font-bold">Koleksi sedang dikurasi</p>
                    <p className="mt-1.5 text-sm text-[#6B6257]">
                        Hubungi pemilik untuk menanyakan produk yang tersedia hari ini.
                    </p>
                    <a
                        href={umkm.wa_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onTrack?.('wa')}
                        className="btn mt-5 whitespace-nowrap text-white"
                        style={{ backgroundColor: accent }}
                    >
                        <WhatsAppIcon className="h-4 w-4 shrink-0" />
                        {primaryCtaLabel}
                    </a>
                </div>
            ) : layout.catalogLayout === 'list' ? (
                <div className="mt-8 space-y-3.5">
                    {products.map((product, index) => (
                        <RevealSection
                            as="article"
                            key={product.id}
                            delay={Math.min(index * 40, 200)}
                            className="group flex flex-col gap-4 rounded-2xl border border-[#E7DFD3] bg-white p-3.5 transition-colors hover:border-[#18181B]/30 sm:flex-row sm:items-center sm:p-4"
                        >
                            <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-xl bg-[#F3EDE4] sm:h-24 sm:w-24">
                                <img
                                    src={product.image_url || '/images/seed/hero-warung.jpg'}
                                    alt={product.name}
                                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                                    loading="lazy"
                                />
                                {product.is_promo && product.discount_price && product.price > 0 ? (
                                    <span
                                        className="absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white"
                                        style={{ backgroundColor: accent }}
                                    >
                                        -{Math.round((1 - product.discount_price / product.price) * 100)}%
                                    </span>
                                ) : null}
                            </div>

                            <div className="min-w-0 flex-1">
                                <h3 className="font-serif text-lg font-bold leading-snug text-[#18181B]">
                                    {product.name}
                                </h3>
                                {product.description ? (
                                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#6B6257]">
                                        {product.description}
                                    </p>
                                ) : null}
                                <div className="mt-2 flex items-baseline gap-2">
                                    <span
                                        className="font-display text-base font-extrabold tabular-nums"
                                        style={{ color: accent }}
                                    >
                                        {rupiah(product.final_price)}
                                    </span>
                                    {product.is_promo && product.discount_price ? (
                                        <span className="text-xs text-[#9C9184] line-through tabular-nums">
                                            {rupiah(product.price)}
                                        </span>
                                    ) : null}
                                </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => onAddToCart?.(product)}
                                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#18181B] px-4 py-2 text-xs font-semibold text-white transition hover:bg-black active:scale-95 sm:flex-initial"
                                >
                                    <Plus className="h-3.5 w-3.5 shrink-0" />
                                    Keranjang
                                </button>
                                <a
                                    href={product.wa_link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={() => onTrack?.('wa')}
                                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white transition hover:opacity-90"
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
                <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {products.map((product, index) => (
                        <RevealSection
                            as="article"
                            key={product.id}
                            delay={Math.min(index * 50, 250)}
                            className="card-lift group flex flex-col overflow-hidden rounded-2xl border border-[#E7DFD3] bg-white transition-colors hover:border-[#18181B]/30"
                        >
                            <div className="relative overflow-hidden bg-[#F3EDE4]">
                                <img
                                    src={product.image_url || '/images/seed/hero-warung.jpg'}
                                    alt={product.name}
                                    className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                                    loading="lazy"
                                />
                                {product.is_promo && product.discount_price && product.price > 0 ? (
                                    <span
                                        className="absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-white shadow-sm"
                                        style={{ backgroundColor: accent }}
                                    >
                                        Hemat{' '}
                                        {Math.round(
                                            (1 - product.discount_price / product.price) * 100,
                                        )}
                                        %
                                    </span>
                                ) : null}
                            </div>

                            <div className="flex flex-1 flex-col p-5">
                                <h3 className="font-serif text-lg font-bold leading-snug text-[#18181B]">
                                    {product.name}
                                </h3>
                                {product.description ? (
                                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#6B6257]">
                                        {product.description}
                                    </p>
                                ) : null}
                                <div className="mt-auto flex items-end justify-between gap-2 pt-5">
                                    <div className="min-w-0">
                                        <p
                                            className="font-display text-lg font-extrabold tabular-nums"
                                            style={{ color: accent }}
                                        >
                                            {rupiah(product.final_price)}
                                        </p>
                                        {product.is_promo && product.discount_price ? (
                                            <p className="text-[11px] text-[#9C9184] line-through tabular-nums">
                                                {rupiah(product.price)}
                                            </p>
                                        ) : null}
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => onAddToCart?.(product)}
                                            className="inline-flex min-h-11 items-center gap-1 whitespace-nowrap rounded-full bg-[#18181B] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-black active:scale-95"
                                        >
                                            <Plus className="h-3.5 w-3.5 shrink-0" />
                                            Keranjang
                                        </button>
                                        <a
                                            href={product.wa_link}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            onClick={() => onTrack?.('wa')}
                                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white transition-transform group-hover:scale-105"
                                            style={{ backgroundColor: accent }}
                                            title={`Pesan ${product.name} lewat WhatsApp`}
                                            aria-label={`Pesan ${product.name} lewat WhatsApp`}
                                        >
                                            <WhatsAppIcon className="h-4 w-4 shrink-0" />
                                        </a>
                                    </div>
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
                        variant="editorial"
                    />
                </RevealSection>
            );
        }
        if (key === 'lokasi') {
            return (
                <RevealSection key="lokasi">
                    <LocationCard umkm={umkm} variant="editorial" onTrack={onTrack} />
                </RevealSection>
            );
        }
        return null;
    };

    return (
        <div
            className="min-h-screen bg-[#FAF7F2] text-[#18181B] pb-24 md:pb-0"
            style={{ '--accent': accent }}
        >
            <ScrollProgressBar />

            <header className="sticky top-0 z-40 border-b border-[#E7DFD3] bg-[#FAF7F2]/95 backdrop-blur">
                <div className="section flex h-[68px] items-center justify-between gap-4">
                    <a href={umkm.home_url} className="flex items-center gap-2.5">
                        <BrandLogo iconClassName="h-8 w-8 shrink-0" wordmarkClassName="text-lg" />
                    </a>

                    <nav className="hidden items-center gap-1 md:flex">
                        {orderedNavItems.map((item) => (
                            <a
                                key={item.key}
                                href={item.href}
                                className="rounded-lg px-3 py-2 text-xs font-semibold tracking-wide text-[#5E564C] transition hover:bg-white hover:text-[#18181B]"
                            >
                                {item.label}
                            </a>
                        ))}
                    </nav>

                    <div className="flex items-center gap-2">
                        <span
                            className={`hidden badge sm:inline-flex ${
                                umkm.is_open
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-red-100 text-red-700'
                            }`}
                        >
                            {umkm.is_open ? 'Sedang buka' : 'Tutup sementara'}
                        </span>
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
                        <a
                            href={umkm.wa_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => onTrack?.('wa')}
                            className="btn btn-sm hidden min-h-11 whitespace-nowrap bg-[#18181B] text-white hover:bg-black md:inline-flex"
                        >
                            <WhatsAppIcon className="h-3.5 w-3.5 shrink-0" />
                            Pesan
                        </a>
                    </div>
                </div>
            </header>

            {layout.heroLayout === 'banner' ? (
                <section className="relative overflow-hidden bg-[#18181B] text-white">
                    <img
                        src={coverImage}
                        alt={`Etalase ${umkm.shop_name}`}
                        fetchPriority="high"
                        className="absolute inset-0 h-full w-full object-cover opacity-45"
                    />
                    <div
                        className="absolute inset-0 bg-gradient-to-t from-[#18181B] via-[#18181B]/70 to-[#18181B]/40"
                        aria-hidden="true"
                    />
                    <div className="section relative py-12 md:py-20">
                        <a
                            href={`${umkm.home_url}#direktori`}
                            className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/70 hover:text-white"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Direktori SobatLokal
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
                                        Edisi Baru
                                    </span>
                                ) : null}
                            </div>

                            {layout.tagline ? (
                                <p className="mt-4 font-serif text-base italic text-white/85 md:text-lg">
                                    &ldquo;{layout.tagline}&rdquo;
                                </p>
                            ) : null}

                            {umkm.logo_url ? (
                                <img
                                    src={umkm.logo_url}
                                    alt={`Logo ${umkm.shop_name}`}
                                    className="mt-5 h-16 w-16 rounded-2xl border border-white/25 object-cover shadow-lg"
                                />
                            ) : null}

                            <h1 className="mt-3 font-serif text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
                                {umkm.shop_name}
                            </h1>

                            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/80 md:text-base">
                                {umkm.description ||
                                    'Karya lokal terpilih yang dikerjakan penuh ketelitian dan dikirim langsung dari pengrajinnya.'}
                            </p>

                            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/75">
                                {ratingText ? (
                                    <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                                        {ratingText} · {umkm.reviews_count} ulasan
                                    </span>
                                ) : null}
                                {umkm.open_hours ? (
                                    <span className="inline-flex items-center gap-1.5">
                                        <Clock className="h-3.5 w-3.5" />
                                        {umkm.open_hours}
                                    </span>
                                ) : null}
                                {umkm.address ? (
                                    <span className="inline-flex items-center gap-1.5">
                                        <MapPin className="h-3.5 w-3.5" />
                                        {umkm.address}
                                    </span>
                                ) : null}
                            </div>

                            <div className="mt-7 flex flex-wrap gap-3">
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
                                    Rute lokasi
                                </a>
                            </div>
                        </div>
                    </div>
                </section>
            ) : layout.heroLayout === 'centered' ? (
                <section className="section pt-6">
                    <a
                        href={`${umkm.home_url}#direktori`}
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6B6257] hover:text-[#18181B]"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Kembali ke direktori
                    </a>

                    <div className="animate-rise mx-auto mt-6 max-w-3xl text-center">
                        <div className="flex flex-wrap items-center justify-center gap-2">
                            <span
                                className="badge text-white"
                                style={{ backgroundColor: accent }}
                            >
                                {umkm.category_label}
                            </span>
                            {umkm.is_new ? (
                                <span className="badge bg-[#18181B] text-white">Baru buka</span>
                            ) : null}
                        </div>

                        {layout.tagline ? (
                            <p
                                className="mt-4 font-serif text-base italic md:text-lg"
                                style={{ color: accent }}
                            >
                                &ldquo;{layout.tagline}&rdquo;
                            </p>
                        ) : null}

                        <h1 className="mt-3 font-serif text-4xl font-bold leading-[1.06] tracking-tight text-[#18181B] sm:text-5xl lg:text-[3.5rem]">
                            {umkm.shop_name}
                        </h1>

                        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#5E564C] md:text-base">
                            {umkm.description ||
                                'Karya lokal terpilih yang dikerjakan penuh ketelitian dan dikirim langsung dari pengrajinnya.'}
                        </p>

                        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-[#6B6257]">
                            {ratingText ? (
                                <span className="inline-flex items-center gap-1.5 font-semibold text-[#18181B]">
                                    <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                                    {ratingText} · {umkm.reviews_count} ulasan
                                </span>
                            ) : null}
                            <span className="inline-flex items-center gap-1.5">
                                <Clock className="h-3.5 w-3.5" />
                                {umkm.open_hours || 'Jam fleksibel'}
                            </span>
                            {umkm.address ? (
                                <span className="inline-flex items-center gap-1.5">
                                    <MapPin className="h-3.5 w-3.5" />
                                    {umkm.address}
                                </span>
                            ) : null}
                        </div>

                        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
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
                                className="btn btn-outline whitespace-nowrap !border-[#D6CCC0] !bg-white"
                            >
                                <Navigation className="h-4 w-4 shrink-0" />
                                Lihat rute
                            </a>
                        </div>
                    </div>

                    <div className="mx-auto mt-9 max-w-4xl">
                        <figure className="overflow-hidden rounded-3xl border border-[#E7DFD3] bg-white p-2 shadow-soft">
                            <img
                                src={coverImage}
                                alt={`Etalase ${umkm.shop_name}`}
                                fetchPriority="high"
                                className="aspect-[16/9] w-full rounded-2xl object-cover"
                            />
                        </figure>
                    </div>
                </section>
            ) : (
                <section className="section pt-6">
                    <a
                        href={`${umkm.home_url}#direktori`}
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6B6257] hover:text-[#18181B]"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Kembali ke direktori
                    </a>

                    <div className="animate-rise mt-5 grid gap-8 border-y border-[#18181B]/15 py-8 md:grid-cols-[1.05fr_0.95fr] md:items-center lg:gap-12">
                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                <span
                                    className="badge text-white"
                                    style={{ backgroundColor: accent }}
                                >
                                    {umkm.category_label}
                                </span>
                                {umkm.is_new ? (
                                    <span className="badge bg-[#18181B] text-white">Baru buka</span>
                                ) : null}
                            </div>

                            {layout.tagline ? (
                                <p
                                    className="mt-4 font-serif text-base italic md:text-lg"
                                    style={{ color: accent }}
                                >
                                    &ldquo;{layout.tagline}&rdquo;
                                </p>
                            ) : null}

                            <h1 className="mt-3 font-serif text-3xl font-bold leading-[1.06] tracking-tight text-[#18181B] sm:text-4xl lg:text-5xl">
                                {umkm.shop_name}
                            </h1>

                            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#5E564C] md:text-base">
                                {umkm.description ||
                                    'Karya lokal terpilih yang dikerjakan penuh ketelitian dan dikirim langsung dari pengrajinnya.'}
                            </p>

                            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#6B6257]">
                                {ratingText ? (
                                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#18181B]">
                                        <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                                        {ratingText} · {umkm.reviews_count} ulasan
                                    </span>
                                ) : null}
                                <span className="inline-flex items-center gap-1.5">
                                    <Clock className="h-3.5 w-3.5" />
                                    {umkm.open_hours || 'Jam fleksibel'}
                                </span>
                            </div>

                            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                                <a
                                    href={umkm.wa_link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={() => onTrack?.('wa')}
                                    className="btn flex-1 whitespace-nowrap !min-h-12 text-white"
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
                                    className="btn btn-outline flex-1 whitespace-nowrap !min-h-12 !border-[#D6CCC0] !bg-white"
                                >
                                    <Navigation className="h-4 w-4 shrink-0" />
                                    Lihat rute
                                </a>
                            </div>

                            {umkm.address ? (
                                <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-[#6B6257]">
                                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                    {umkm.address}
                                </p>
                            ) : null}
                        </div>

                        <div className="relative">
                            <figure className="overflow-hidden rounded-3xl border border-[#E7DFD3] bg-white p-2 shadow-soft">
                                <img
                                    src={coverImage}
                                    alt={`Etalase ${umkm.shop_name}`}
                                    fetchPriority="high"
                                    className="aspect-[4/3] w-full rounded-2xl object-cover"
                                />
                            </figure>
                            <div className="mt-3 flex items-center justify-between border-t border-[#E7DFD3] pt-3 text-xs text-[#6B6257]">
                                <span>Dikelola oleh {umkm.owner_name}</span>
                                <span className="font-mono text-[11px] uppercase tracking-wider">
                                    SobatLokal Editorial
                                </span>
                            </div>
                        </div>
                    </div>
                </section>
            )}

            {promo ? (
                <div className="section mt-8">
                    <div
                        className="flex flex-col gap-4 rounded-2xl border bg-white px-5 py-4 shadow-soft sm:flex-row sm:items-center sm:justify-between md:px-6"
                        style={{ borderColor: `${accent}33` }}
                    >
                        <div className="flex items-center gap-4">
                            <span
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white"
                                style={{ backgroundColor: accent }}
                            >
                                <Tag className="h-5 w-5" />
                            </span>
                            <div>
                                <p
                                    className="text-[10px] font-bold uppercase tracking-[0.18em]"
                                    style={{ color: accent }}
                                >
                                    Sorotan edisi ini
                                </p>
                                <p className="mt-0.5 font-serif text-base font-bold text-[#18181B]">
                                    {promo.name} ·{' '}
                                    <span className="tabular-nums">
                                        {rupiah(promo.discount_price)}
                                    </span>
                                    <span className="ml-2 text-xs font-normal text-[#9C9184] line-through tabular-nums">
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
                            className="btn btn-sm shrink-0 whitespace-nowrap bg-[#18181B] text-white hover:bg-black"
                        >
                            Ambil penawaran
                            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                        </a>
                    </div>
                </div>
            ) : null}

            {layout.sectionOrder
                .filter((key) => !layout.hiddenSections.has(key))
                .map((key) => renderSectionByKey(key))}

            <footer className="mt-16 border-t border-[#E7DFD3] bg-white">
                <div className="section flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <p className="font-serif text-base font-bold">{umkm.shop_name}</p>
                        <p className="mt-1 text-[11px] text-[#6B6257]">
                            Dikelola langsung oleh {umkm.owner_name}. Etalase Editorial Nusantara di
                            SobatLokal.
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <a
                            href={umkm.wa_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => onTrack?.('wa')}
                            className="btn btn-sm whitespace-nowrap text-white"
                            style={{ backgroundColor: accent }}
                        >
                            WhatsApp
                        </a>
                        <a
                            href={umkm.home_url}
                            className="btn btn-outline btn-sm whitespace-nowrap !border-[#D6CCC0]"
                        >
                            UMKM lain
                        </a>
                    </div>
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

            <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E7DFD3] bg-[#FAF7F2]/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur md:hidden">
                <div className="mx-auto flex max-w-lg items-center gap-2">
                    <a
                        href={umkm.maps_route_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onTrack?.('maps')}
                        className="btn btn-outline min-h-11 shrink-0 whitespace-nowrap !border-[#D6CCC0] !bg-white !px-3.5"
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
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#D6CCC0] bg-white"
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
