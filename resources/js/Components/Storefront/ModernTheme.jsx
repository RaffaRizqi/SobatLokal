import { ArrowLeft, ArrowRight, Navigation, Plus, ShoppingBag, Tag } from 'lucide-react';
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

export default function ModernTheme({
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
    const accent = umkm.accent_color || '#D92332';
    const layout = resolveLayoutConfig(umkm);
    const primaryCtaLabel = layout.ctaLabel || 'Pesan via WhatsApp';
    const promo = products.find((product) => product.is_promo && product.discount_price) || null;
    const coverImage = umkm.cover_image || '/images/seed/hero-warung.jpg';
    const ratingText = umkm.rating ? Number(umkm.rating).toFixed(1).replace('.', ',') : '-';

    const navItems = [
        { key: 'katalog', href: '#katalog', label: 'Katalog' },
        ...(posters.length > 0 ? [{ key: 'poster', href: '#poster', label: 'Poster' }] : []),
        { key: 'ulasan', href: '#ulasan', label: 'Ulasan' },
        { key: 'lokasi', href: '#lokasi', label: 'Lokasi' },
    ];
    const orderedNavItems = layout.sectionOrder
        .filter((key) => !layout.hiddenSections.has(key))
        .map((key) => navItems.find((item) => item.key === key))
        .filter(Boolean);

    const renderCatalogSection = () => (
        <RevealSection as="section" id="katalog" key="katalog" className="section mt-14 scroll-mt-24">
            <div className="flex flex-col gap-3 border-b border-[#DDE1E7] pb-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p
                        className="text-[10px] font-bold uppercase tracking-[0.2em]"
                        style={{ color: accent }}
                    >
                        Katalog
                    </p>
                    <h2 className="mt-2 font-display text-2xl font-extrabold tracking-[-0.03em] md:text-3xl">
                        Pilih, lalu pesan langsung.
                    </h2>
                </div>
                <p className="text-xs text-[#64748B]">
                    {products.length} produk · bisa pesan langsung di web atau WhatsApp.
                </p>
            </div>

            {products.length === 0 ? (
                <div className="mt-6 border border-dashed border-[#CBD5E1] bg-white px-6 py-12 text-center">
                    <p className="font-display text-base font-bold">Katalog belum diisi</p>
                    <p className="mt-1 text-sm text-[#64748B]">
                        Hubungi pemilik untuk menanyakan stok terbaru.
                    </p>
                    <a
                        href={umkm.wa_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onTrack?.('wa')}
                        className="btn mt-4 whitespace-nowrap text-white"
                        style={{ backgroundColor: accent }}
                    >
                        Tanya stok
                    </a>
                </div>
            ) : layout.catalogLayout === 'list' ? (
                <div className="mt-7 space-y-3">
                    {products.map((product, index) => (
                        <RevealSection
                            as="article"
                            key={product.id}
                            delay={Math.min(index * 40, 200)}
                            className="group flex flex-col gap-4 border border-[#E2E8F0] bg-white p-3.5 transition-colors hover:bg-[#FBFCFD] sm:flex-row sm:items-center sm:p-4"
                        >
                            <div className="relative h-28 w-full shrink-0 overflow-hidden bg-[#0F172A]/5 sm:h-24 sm:w-24">
                                <img
                                    src={product.image_url || '/images/seed/hero-warung.jpg'}
                                    alt={product.name}
                                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                                    loading="lazy"
                                />
                                {product.is_promo && product.discount_price && product.price > 0 ? (
                                    <span className="absolute left-0 top-0 bg-[#FACC15] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[#0F172A]">
                                        -{Math.round((1 - product.discount_price / product.price) * 100)}%
                                    </span>
                                ) : null}
                            </div>

                            <div className="min-w-0 flex-1">
                                <h3 className="font-display text-base font-bold leading-snug">
                                    {product.name}
                                </h3>
                                {product.description ? (
                                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#64748B]">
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
                                        <span className="text-[10px] text-[#94A3B8] line-through tabular-nums">
                                            {rupiah(product.price)}
                                        </span>
                                    ) : null}
                                </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => onAddToCart?.(product)}
                                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-1 whitespace-nowrap bg-[#0F172A] px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.06em] text-white transition-colors hover:bg-black active:scale-95 sm:flex-initial"
                                >
                                    <Plus className="h-3.5 w-3.5 shrink-0" />
                                    Keranjang
                                </button>
                                <a
                                    href={product.wa_link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={() => onTrack?.('wa')}
                                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-[#0F172A] text-[#0F172A] transition-colors hover:bg-[#0F172A] hover:text-white"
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
                <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {products.map((product, index) => (
                        <RevealSection
                            as="article"
                            key={product.id}
                            delay={Math.min(index * 50, 250)}
                            className="card-lift group flex flex-col bg-white transition-colors hover:bg-[#FBFCFD]"
                        >
                            <div className="relative overflow-hidden border border-[#E2E8F0]">
                                <img
                                    src={product.image_url || '/images/seed/hero-warung.jpg'}
                                    alt={product.name}
                                    className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                                    loading="lazy"
                                />
                                {product.is_promo && product.discount_price && product.price > 0 ? (
                                    <span className="absolute left-0 top-0 bg-[#FACC15] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#0F172A]">
                                        -
                                        {Math.round(
                                            (1 - product.discount_price / product.price) * 100,
                                        )}
                                        %
                                    </span>
                                ) : null}
                            </div>
                            <div className="flex flex-1 flex-col border-x border-b border-[#E2E8F0] p-4">
                                <h3 className="font-display text-base font-bold leading-snug">
                                    {product.name}
                                </h3>
                                {product.description ? (
                                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#64748B]">
                                        {product.description}
                                    </p>
                                ) : null}
                                <div className="mt-auto flex items-end justify-between gap-2 pt-4">
                                    <div className="min-w-0">
                                        <p
                                            className="font-display text-base font-extrabold tabular-nums"
                                            style={{ color: accent }}
                                        >
                                            {rupiah(product.final_price)}
                                        </p>
                                        {product.is_promo && product.discount_price ? (
                                            <p className="text-[10px] text-[#94A3B8] line-through tabular-nums">
                                                {rupiah(product.price)}
                                            </p>
                                        ) : null}
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => onAddToCart?.(product)}
                                            className="inline-flex min-h-11 items-center gap-1 whitespace-nowrap bg-[#0F172A] px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.06em] text-white transition-colors hover:bg-black active:scale-95"
                                        >
                                            <Plus className="h-3.5 w-3.5 shrink-0" />
                                            Keranjang
                                        </button>
                                        <a
                                            href={product.wa_link}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            onClick={() => onTrack?.('wa')}
                                            className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-[#0F172A] text-[#0F172A] transition-colors hover:bg-[#0F172A] hover:text-white"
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
                        variant="modern"
                    />
                </RevealSection>
            );
        }
        if (key === 'lokasi') {
            return (
                <RevealSection key="lokasi">
                    <LocationCard umkm={umkm} variant="modern" onTrack={onTrack} />
                </RevealSection>
            );
        }
        return null;
    };

    return (
        <div
            className="min-h-screen bg-[#F4F5F7] text-[#0F172A] pb-24 md:pb-0"
            style={{ '--accent': accent }}
        >
            <ScrollProgressBar />
            <header className="sticky top-0 z-40 bg-[#0F172A]">
                <div className="section flex h-16 items-center justify-between gap-4">
                    <a href={umkm.home_url} className="flex items-center gap-2.5">
                        <BrandLogo
                            iconClassName="h-8 w-8 shrink-0"
                            wordmarkClassName="text-base text-white"
                            accent="text-rose-300"
                        />
                    </a>

                    <nav className="hidden items-center gap-6 md:flex">
                        {orderedNavItems.map((item) => (
                            <a
                                key={item.key}
                                href={item.href}
                                className="text-xs font-medium text-white/60 transition-colors hover:text-white"
                            >
                                {item.label}
                            </a>
                        ))}
                    </nav>

                    <div className="flex items-center gap-2.5">
                        <span
                            className={`hidden items-center gap-1.5 text-[11px] font-semibold sm:flex ${
                                umkm.is_open ? 'text-emerald-300' : 'text-red-300'
                            }`}
                        >
                            {umkm.is_open ? 'Buka' : 'Tutup sementara'}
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
                            className="btn btn-sm hidden min-h-11 whitespace-nowrap text-white md:inline-flex"
                            style={{ backgroundColor: accent }}
                        >
                            <WhatsAppIcon className="h-3.5 w-3.5 shrink-0" />
                            Pesan
                        </a>
                    </div>
                </div>
            </header>

            {layout.heroLayout === 'banner' ? (
                <section className="relative overflow-hidden bg-[#0F172A] text-white">
                    <img
                        src={coverImage}
                        alt={`Produk ${umkm.shop_name}`}
                        fetchPriority="high"
                        className="absolute inset-0 h-full w-full object-cover opacity-35"
                    />
                    <div
                        className="absolute inset-0 bg-gradient-to-t from-[#0F172A] via-[#0F172A]/75 to-[#0F172A]/40"
                        aria-hidden="true"
                    />
                    <div className="section relative pb-12 pt-10 md:pb-16 md:pt-14">
                        <a
                            href={`${umkm.home_url}#direktori`}
                            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/65 hover:text-white"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Direktori UMKM
                        </a>

                        <div className="animate-rise mt-6 max-w-3xl">
                            <div className="flex flex-wrap items-center gap-2">
                                <span
                                    className="rounded-sm px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white"
                                    style={{ backgroundColor: accent }}
                                >
                                    {umkm.category_label}
                                </span>
                                {umkm.is_new ? (
                                    <span className="rounded-sm border border-[#FACC15]/50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#FACC15]">
                                        Baru
                                    </span>
                                ) : null}
                            </div>

                            {layout.tagline ? (
                                <p className="mt-4 text-sm font-bold uppercase tracking-[0.1em] text-[#FACC15]">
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

                            <h1 className="mt-3 font-display text-3xl font-extrabold leading-[1.02] tracking-[-0.04em] sm:text-5xl lg:text-6xl">
                                {umkm.shop_name}
                            </h1>

                            <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/75 md:text-base">
                                {umkm.description ||
                                    'Produk lokal dengan karakter sendiri. Dikelola langsung oleh pemiliknya, tanpa perantara.'}
                            </p>

                            <dl className="mt-7 grid max-w-lg grid-cols-3 divide-x divide-white/15 border-y border-white/15 py-4">
                                <div className="pr-4">
                                    <dt className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/55">
                                        Produk
                                    </dt>
                                    <dd className="mt-1 font-display text-xl font-bold tabular-nums">
                                        {products.length}
                                    </dd>
                                </div>
                                <div className="px-4">
                                    <dt className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/55">
                                        Rating
                                    </dt>
                                    <dd className="mt-1 font-display text-xl font-bold tabular-nums">
                                        {ratingText}
                                    </dd>
                                </div>
                                <div className="pl-4">
                                    <dt className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/55">
                                        Jam buka
                                    </dt>
                                    <dd className="mt-1 truncate text-xs font-semibold">
                                        {umkm.open_hours || 'Fleksibel'}
                                    </dd>
                                </div>
                            </dl>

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
            ) : (
                <section className="relative overflow-hidden bg-[#0F172A] text-white">
                    <div className="absolute inset-x-0 bottom-0 h-px bg-white/10" />
                    <div className="section relative pb-12 pt-8 md:pb-16 md:pt-10">
                        <a
                            href={`${umkm.home_url}#direktori`}
                            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-300 hover:text-white"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Direktori UMKM
                        </a>

                        {layout.heroLayout === 'centered' ? (
                            <div className="animate-rise mt-7">
                                <div className="mx-auto max-w-2xl text-center">
                                    <div className="flex flex-wrap items-center justify-center gap-2">
                                        <span
                                            className="rounded-sm px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white"
                                            style={{ backgroundColor: accent }}
                                        >
                                            {umkm.category_label}
                                        </span>
                                        {umkm.is_new ? (
                                            <span className="rounded-sm border border-[#FACC15]/50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#FACC15]">
                                                Baru
                                            </span>
                                        ) : null}
                                        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-300">
                                            {umkm.is_open ? 'Sedang buka' : 'Tutup sementara'}
                                        </span>
                                    </div>

                                    {layout.tagline ? (
                                        <p className="mt-4 text-xs font-bold uppercase tracking-[0.12em] text-[#FACC15]">
                                            {layout.tagline}
                                        </p>
                                    ) : null}

                                    <h1 className="mt-4 font-display text-3xl font-extrabold leading-[1.02] tracking-[-0.04em] sm:text-4xl lg:text-6xl">
                                        {umkm.shop_name}
                                    </h1>

                                    <p className="mx-auto mt-5 max-w-lg text-sm leading-relaxed text-white/60 md:text-base">
                                        {umkm.description ||
                                            'Produk lokal dengan karakter sendiri. Dikelola langsung oleh pemiliknya, tanpa perantara.'}
                                    </p>

                                    <dl className="mx-auto mt-7 grid max-w-lg grid-cols-3 divide-x divide-white/10 border-y border-white/10 py-4">
                                        <div className="pr-4">
                                            <dt className="text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-300">
                                                Produk
                                            </dt>
                                            <dd className="mt-1 font-display text-xl font-bold tabular-nums">
                                                {products.length}
                                            </dd>
                                        </div>
                                        <div className="px-4">
                                            <dt className="text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-300">
                                                Rating
                                            </dt>
                                            <dd className="mt-1 font-display text-xl font-bold tabular-nums">
                                                {ratingText}
                                            </dd>
                                        </div>
                                        <div className="pl-4">
                                            <dt className="text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-300">
                                                Jam buka
                                            </dt>
                                            <dd className="mt-1 truncate text-xs font-semibold">
                                                {umkm.open_hours || 'Fleksibel'}
                                            </dd>
                                        </div>
                                    </dl>

                                    <div className="mt-7 flex flex-wrap justify-center gap-3">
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
                                            className="btn whitespace-nowrap border border-white/20 text-white hover:bg-white/5"
                                        >
                                            <Navigation className="h-4 w-4 shrink-0" />
                                            Rute lokasi
                                        </a>
                                    </div>
                                </div>

                                <div className="mx-auto mt-9 max-w-3xl">
                                    <figure className="relative overflow-hidden border border-white/10 bg-[#111827] p-2">
                                        <img
                                            src={coverImage}
                                            alt={`Produk ${umkm.shop_name}`}
                                            fetchPriority="high"
                                            className="aspect-[16/9] w-full object-cover"
                                        />
                                    </figure>
                                </div>
                            </div>
                        ) : (
                            <div className="animate-rise mt-7 grid gap-8 md:grid-cols-[1.1fr_0.9fr] md:items-center lg:gap-14">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span
                                            className="rounded-sm px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white"
                                            style={{ backgroundColor: accent }}
                                        >
                                            {umkm.category_label}
                                        </span>
                                        {umkm.is_new ? (
                                            <span className="rounded-sm border border-[#FACC15]/50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#FACC15]">
                                                Baru
                                            </span>
                                        ) : null}
                                        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-300">
                                            {umkm.is_open ? 'Sedang buka' : 'Tutup sementara'}
                                        </span>
                                    </div>

                                    {layout.tagline ? (
                                        <p className="mt-4 text-xs font-bold uppercase tracking-[0.12em] text-[#FACC15]">
                                            {layout.tagline}
                                        </p>
                                    ) : null}

                                    <h1 className="mt-4 font-display text-3xl font-extrabold leading-[1.02] tracking-[-0.04em] sm:text-4xl lg:text-6xl">
                                        {umkm.shop_name}
                                    </h1>

                                    <p className="mt-5 max-w-lg text-sm leading-relaxed text-white/60 md:text-base">
                                        {umkm.description ||
                                            'Produk lokal dengan karakter sendiri. Dikelola langsung oleh pemiliknya, tanpa perantara.'}
                                    </p>

                                    <dl className="mt-7 grid max-w-lg grid-cols-3 divide-x divide-white/10 border-y border-white/10 py-4">
                                        <div className="pr-4">
                                            <dt className="text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-300">
                                                Produk
                                            </dt>
                                            <dd className="mt-1 font-display text-xl font-bold tabular-nums">
                                                {products.length}
                                            </dd>
                                        </div>
                                        <div className="px-4">
                                            <dt className="text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-300">
                                                Rating
                                            </dt>
                                            <dd className="mt-1 font-display text-xl font-bold tabular-nums">
                                                {ratingText}
                                            </dd>
                                        </div>
                                        <div className="pl-4">
                                            <dt className="text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-300">
                                                Jam buka
                                            </dt>
                                            <dd className="mt-1 truncate text-xs font-semibold">
                                                {umkm.open_hours || 'Fleksibel'}
                                            </dd>
                                        </div>
                                    </dl>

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
                                            className="btn whitespace-nowrap border border-white/20 text-white hover:bg-white/5"
                                        >
                                            <Navigation className="h-4 w-4 shrink-0" />
                                            Rute lokasi
                                        </a>
                                    </div>
                                </div>

                                <div className="relative">
                                    <div
                                        className="absolute -right-3 -top-3 hidden h-full w-full border border-[#FACC15]/40 sm:block"
                                        aria-hidden="true"
                                    />
                                    <figure className="relative overflow-hidden border border-white/10 bg-[#111827] p-2">
                                        <img
                                            src={coverImage}
                                            alt={`Produk ${umkm.shop_name}`}
                                            fetchPriority="high"
                                            className="aspect-[4/5] w-full object-cover sm:aspect-[4/3]"
                                        />
                                    </figure>
                                    {promo ? (
                                        <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3 bg-[#FACC15] px-4 py-2.5 text-[#0F172A]">
                                            <div>
                                                <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-black/55">
                                                    Promo aktif
                                                </p>
                                                <p className="text-xs font-bold">{promo.name}</p>
                                            </div>
                                            <span className="font-display text-sm font-extrabold tabular-nums">
                                                {rupiah(promo.discount_price)}
                                            </span>
                                        </div>
                                    ) : null}
                                </div>
                            </div>
                        )}
                    </div>
                </section>
            )}

            {promo ? (
                <div className="section mt-8">
                    <div
                        className="flex flex-col gap-4 border bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                        style={{ borderColor: `${accent}55` }}
                    >
                        <div className="flex items-center gap-4">
                            <span className="flex h-10 w-10 items-center justify-center rounded-sm bg-[#FACC15] text-[#0F172A]">
                                <Tag className="h-4 w-4" />
                            </span>
                            <div>
                                <p
                                    className="text-[9px] font-bold uppercase tracking-[0.16em]"
                                    style={{ color: accent }}
                                >
                                    Penawaran minggu ini
                                </p>
                                <p className="mt-0.5 text-sm font-bold">
                                    {promo.name} ·{' '}
                                    <span className="tabular-nums">
                                        {rupiah(promo.discount_price)}
                                    </span>
                                </p>
                            </div>
                        </div>
                        <a
                            href={promo.wa_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => onTrack?.('wa')}
                            className="btn btn-sm whitespace-nowrap bg-[#0F172A] text-white hover:bg-black"
                        >
                            Klaim promo
                            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                        </a>
                    </div>
                </div>
            ) : null}

            {layout.sectionOrder
                .filter((key) => !layout.hiddenSections.has(key))
                .map((key) => renderSectionByKey(key))}

            <footer className="mt-16 border-t border-[#DDE1E7] bg-white">
                <div className="section flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <p className="font-display text-sm font-bold">{umkm.shop_name}</p>
                        <p className="mt-1 text-[11px] text-[#64748B]">
                            Dikelola mandiri oleh {umkm.owner_name} · dibuat dengan SobatLokal.
                        </p>
                    </div>
                    <a
                        href={umkm.home_url}
                        className="btn btn-sm whitespace-nowrap border border-[#CBD5E1] text-[#0F172A] hover:bg-[#F1F5F9]"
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

            <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0F172A] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur md:hidden">
                <div className="mx-auto flex max-w-lg items-center gap-2">
                    <a
                        href={umkm.maps_route_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onTrack?.('maps')}
                        className="btn min-h-11 shrink-0 whitespace-nowrap border border-white/20 !px-3.5 text-white hover:bg-white/5"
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
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/20 text-white hover:bg-white/5"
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
                            className="btn flex-[1.5] whitespace-nowrap text-white"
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
