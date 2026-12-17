import { useCallback, useEffect, useState } from 'react';
import { Head } from '@inertiajs/react';
import { Check, Copy, X } from 'lucide-react';
import FlashToast from '../../Components/FlashToast';
import HangatTheme from '../../Components/Storefront/HangatTheme';
import MinimalisTheme from '../../Components/Storefront/MinimalisTheme';
import ModernTheme from '../../Components/Storefront/ModernTheme';
import EditorialTheme from '../../Components/Storefront/EditorialTheme';
import OrderDrawer from '../../Components/Storefront/OrderDrawer';

const CAPTION_TABS = [
    { key: 'whatsapp', label: 'WhatsApp' },
    { key: 'instagram', label: 'Instagram' },
    { key: 'tiktok', label: 'TikTok' },
];

function PosterGallery({ posters }) {
    const [activePoster, setActivePoster] = useState(null);
    const [tab, setTab] = useState('whatsapp');
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!activePoster) return undefined;
        const onKeyDown = (event) => {
            if (event.key === 'Escape') {
                setActivePoster(null);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [activePoster]);

    if (!posters || posters.length === 0) {
        return null;
    }

    const openPoster = (poster) => {
        setActivePoster(poster);
        setTab('whatsapp');
        setCopied(false);
    };

    const handleCopyCaption = () => {
        const text = activePoster?.captions?.[tab] || activePoster?.caption || '';
        if (!text) return;
        navigator.clipboard?.writeText(text).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };

    return (
        <section id="poster" className="scroll-mt-24">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                        Galeri
                    </p>
                    <h2 className="mt-2 font-display text-2xl font-bold md:text-3xl">
                        Poster &amp; promo terbaru
                    </h2>
                </div>
                <p className="text-xs text-muted">
                    {posters.length} poster diterbitkan pemilik toko.
                </p>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {posters.map((poster) => (
                    <button
                        key={poster.id}
                        type="button"
                        onClick={() => openPoster(poster)}
                        className="group text-left"
                    >
                        <div className="overflow-hidden rounded-xl border border-line bg-white">
                            <img
                                src={poster.image_url}
                                alt={`Poster ${poster.title}`}
                                className="aspect-[4/5] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                                loading="lazy"
                            />
                        </div>
                        <p className="mt-2 line-clamp-2 text-xs font-semibold leading-snug group-hover:text-brand">
                            {poster.title}
                        </p>
                        {poster.short_date ? (
                            <p className="mt-0.5 text-[10px] text-muted">{poster.short_date}</p>
                        ) : null}
                    </button>
                ))}
            </div>

            {activePoster ? (
                <div
                    className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-6"
                    role="dialog"
                    aria-modal="true"
                    aria-label={activePoster.title}
                >
                    <div
                        className="absolute inset-0 bg-ink/60 backdrop-blur-sm"
                        onClick={() => setActivePoster(null)}
                    />
                    <div className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-lift sm:rounded-2xl md:grid md:grid-cols-[0.9fr_1.1fr]">
                        <div className="bg-canvas p-3 md:p-4">
                            <img
                                src={activePoster.image_url}
                                alt={activePoster.title}
                                className="mx-auto max-h-[38vh] w-full rounded-xl object-contain md:max-h-[70vh]"
                            />
                        </div>
                        <div className="flex min-h-0 flex-1 flex-col p-5">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                                        Poster dipublikasikan
                                    </p>
                                    <h3 className="mt-1 font-display text-lg font-bold leading-snug">
                                        {activePoster.title}
                                    </h3>
                                    {activePoster.date ? (
                                        <p className="mt-0.5 text-[11px] text-muted">
                                            {activePoster.date}
                                        </p>
                                    ) : null}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setActivePoster(null)}
                                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line text-muted hover:text-ink"
                                    aria-label="Tutup poster"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="mt-4 flex gap-1 rounded-lg bg-canvas p-1">
                                {CAPTION_TABS.map((item) => (
                                    <button
                                        key={item.key}
                                        type="button"
                                        onClick={() => {
                                            setTab(item.key);
                                            setCopied(false);
                                        }}
                                        className={`flex-1 rounded-md px-2 py-1.5 text-[11px] font-semibold transition ${
                                            tab === item.key
                                                ? 'bg-white text-ink shadow-sm'
                                                : 'text-muted hover:text-ink'
                                        }`}
                                    >
                                        {item.label}
                                    </button>
                                ))}
                            </div>

                            <div className="scroll-thin mt-3 min-h-0 flex-1 overflow-y-auto rounded-lg border border-line bg-canvas/60 p-3">
                                <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-ink-soft">
                                    {activePoster.captions?.[tab] || activePoster.caption}
                                </pre>
                            </div>

                            <button
                                type="button"
                                onClick={handleCopyCaption}
                                className="btn btn-dark mt-4 w-full"
                            >
                                {copied ? (
                                    <Check className="h-4 w-4" />
                                ) : (
                                    <Copy className="h-4 w-4" />
                                )}
                                <span>{copied ? 'Caption tersalin' : 'Salin caption'}</span>
                            </button>
                        </div>
                    </div>
                </div>
            ) : null}
        </section>
    );
}

function getAreaLabel(umkm) {
    if (umkm.city) return umkm.city;
    if (umkm.address) {
        const parts = umkm.address.split(',').map((part) => part.trim()).filter(Boolean);
        if (parts.length > 0) return parts[parts.length - 1];
    }
    return 'Indonesia';
}

function truncateText(text, limit) {
    if (!text) return '';
    return text.length > limit ? `${text.slice(0, limit - 3)}...` : text;
}

export default function Show({
    umkm,
    products = [],
    posters = [],
    reviews = [],
    trackUrls = {},
    reviewStoreUrl,
}) {
    const [cartItems, setCartItems] = useState([]);
    const [cartOpen, setCartOpen] = useState(false);

    const handleAddToCart = useCallback((product) => {
        setCartItems((prev) => {
            const existing = prev.find((item) => item.product.id === product.id);
            if (existing) {
                return prev.map((item) =>
                    item.product.id === product.id
                        ? { ...item, quantity: Math.min(item.quantity + 1, 50) }
                        : item,
                );
            }
            return [...prev, { product, quantity: 1 }];
        });
    }, []);

    const handleUpdateQuantity = useCallback((productId, nextQty) => {
        if (nextQty <= 0) {
            setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
            return;
        }
        setCartItems((prev) =>
            prev.map((item) =>
                item.product.id === productId
                    ? { ...item, quantity: Math.min(nextQty, 50) }
                    : item,
            ),
        );
    }, []);

    const handleRemoveItem = useCallback((productId) => {
        setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
    }, []);

    const handleClearCart = useCallback(() => {
        setCartItems([]);
    }, []);

    const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

    const handleTrack = useCallback(
        (type) => {
            const url = trackUrls?.[type];
            if (!url) return;
            const csrfToken =
                document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
            fetch(url, {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': csrfToken,
                    Accept: 'application/json',
                },
                keepalive: true,
            }).catch(() => {});
        },
        [trackUrls],
    );

    const areaLabel = getAreaLabel(umkm);
    const metaDescription = truncateText(
        umkm.description ||
            `${umkm.shop_name} di ${umkm.address || 'Indonesia'}. Lihat katalog, promo, dan pesan langsung lewat WhatsApp.`,
        155,
    );
    const ogDescription = truncateText(
        umkm.description || `Lihat katalog dan promo ${umkm.shop_name}.`,
        150,
    );

    const schema = {
        '@context': 'https://schema.org',
        '@type': 'LocalBusiness',
        name: umkm.shop_name,
        ...(umkm.description ? { description: umkm.description } : {}),
        ...(umkm.cover_image ? { image: umkm.cover_image } : {}),
        url: umkm.storefront_url,
        ...(umkm.wa_number_clean ? { telephone: `+${umkm.wa_number_clean}` } : {}),
        ...(umkm.address
            ? {
                  address: {
                      '@type': 'PostalAddress',
                      streetAddress: umkm.address,
                      addressCountry: 'ID',
                  },
              }
            : {}),
        ...(umkm.lat && umkm.lng
            ? {
                  geo: {
                      '@type': 'GeoCoordinates',
                      latitude: umkm.lat,
                      longitude: umkm.lng,
                  },
              }
            : {}),
        ...(umkm.rating
            ? {
                  aggregateRating: {
                      '@type': 'AggregateRating',
                      ratingValue: Number(umkm.rating),
                      reviewCount: umkm.reviews_count || reviews.length,
                  },
              }
            : {}),
    };

    const ThemeComponent =
        umkm.theme_preset === 'hangat'
            ? HangatTheme
            : umkm.theme_preset === 'modern'
              ? ModernTheme
              : umkm.theme_preset === 'editorial'
                ? EditorialTheme
                : MinimalisTheme;

    return (
        <>
            <Head title={`${umkm.shop_name} - ${umkm.category_label} di ${areaLabel}`}>
                <meta name="description" content={metaDescription} />
                <meta name="theme-color" content={umkm.accent_color} />
                <link rel="canonical" href={umkm.storefront_url} />
                <meta property="og:type" content="business.business" />
                <meta property="og:title" content={`${umkm.shop_name} - SobatLokal`} />
                <meta property="og:description" content={ogDescription} />
                <meta property="og:url" content={umkm.storefront_url} />
                {umkm.cover_image ? (
                    <meta property="og:image" content={umkm.cover_image} />
                ) : null}
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
                />
            </Head>

            <div key={umkm.slug} className="animate-page-enter">
                <ThemeComponent
                    umkm={umkm}
                    products={products}
                    posters={posters}
                    reviews={reviews}
                    reviewStoreUrl={reviewStoreUrl}
                    onTrack={handleTrack}
                    onAddToCart={handleAddToCart}
                    cartCount={cartCount}
                    onOpenCart={() => setCartOpen(true)}
                    posterSection={posters.length > 0 ? <PosterGallery posters={posters} /> : null}
                />
            </div>

            <OrderDrawer
                open={cartOpen}
                onClose={() => setCartOpen(false)}
                umkm={umkm}
                items={cartItems}
                onUpdateQuantity={handleUpdateQuantity}
                onRemoveItem={handleRemoveItem}
                onClearCart={handleClearCart}
            />

            <FlashToast />
        </>
    );
}
