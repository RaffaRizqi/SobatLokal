import { ArrowRight, Heart, MapPin, Navigation, Star } from 'lucide-react';
import { rupiah } from '../lib/format';
import { formatDistance } from '../lib/geolocation';
import { useLiveOpenStatus } from '../lib/openHours';

function ratingLabel(rating) {
    if (!rating) {
        return null;
    }

    return Number(rating).toFixed(1).replace('.', ',');
}

/**
 * Kartu UMKM yang dipakai bersama di beranda, jelajah, dan favorit.
 * Di ponsel tampil sebagai baris ringkas (foto kiri, informasi kanan);
 * mulai tablet menjadi kartu grid dengan foto di atas.
 */
export default function ShopCard({
    shop,
    distanceKm = null,
    isFavorite = false,
    onToggleFavorite,
    className = '',
    showDescription = false,
    priority = false,
}) {
    const rating = ratingLabel(shop.rating);
    const promo = shop.promo;
    const location = shop.city || shop.area;
    const openNow = useLiveOpenStatus(shop.open_hours, Boolean(shop.is_open));
    const resolvedDistanceKm = distanceKm ?? shop.distance_km;
    const distanceLabel = formatDistance(resolvedDistanceKm);

    return (
        <article
            className={`card-lift group relative flex min-w-0 overflow-hidden rounded-2xl border border-line bg-white sm:flex-col ${className}`}
        >
            <a
                href={shop.url}
                className="relative block w-[104px] shrink-0 self-stretch overflow-hidden bg-canvas sm:h-44 sm:w-full sm:self-auto"
                aria-label={`Buka etalase ${shop.shop_name}`}
                tabIndex={-1}
            >
                <img
                    src={shop.cover_image}
                    alt={`Foto usaha ${shop.shop_name}`}
                    loading={priority ? 'eager' : 'lazy'}
                    decoding="async"
                    className="h-full min-h-[104px] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05] sm:h-full sm:min-h-0"
                />
                <div className="absolute inset-x-0 bottom-0 hidden items-center gap-1 bg-gradient-to-t from-black/65 to-transparent px-2.5 pb-2 pt-5 sm:flex">
                    <span className="truncate rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-ink">
                        {shop.category_label}
                    </span>
                    {shop.is_new ? (
                        <span className="shrink-0 rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-white">
                            Baru
                        </span>
                    ) : null}
                </div>
                {shop.logo_url ? (
                    <img
                        src={shop.logo_url}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        className="absolute left-2 top-2 h-8 w-8 rounded-lg border border-white/70 bg-white object-cover shadow-sm"
                    />
                ) : null}
            </a>

            <div className="flex min-w-0 flex-1 flex-col p-3 sm:p-4">
                <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-brand sm:hidden">
                            {shop.category_label}
                        </p>
                        <a
                            href={shop.url}
                            className="mt-0.5 block truncate font-display text-[15px] font-bold leading-snug text-ink transition-colors group-hover:text-brand sm:mt-0 sm:text-base"
                        >
                            {shop.shop_name}
                        </a>
                        <p className="mt-1 flex items-center gap-1.5 text-[11px] text-muted">
                            {rating ? (
                                <span className="inline-flex items-center gap-1 font-semibold text-ink">
                                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                    {rating}
                                    {shop.reviews_count > 0 ? (
                                        <span className="font-normal text-muted">
                                            ({shop.reviews_count})
                                        </span>
                                    ) : null}
                                </span>
                            ) : (
                                <span className="font-medium text-muted">Belum ada ulasan</span>
                            )}
                            {location ? (
                                <>
                                    <span aria-hidden="true" className="text-line-strong">
                                        ·
                                    </span>
                                    <span className="inline-flex min-w-0 items-center gap-1">
                                        <MapPin className="h-3 w-3 shrink-0 text-brand" />
                                        <span className="truncate">{location}</span>
                                    </span>
                                </>
                            ) : null}
                            {distanceLabel ? (
                                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-semibold tabular-nums text-brand">
                                    <Navigation className="h-2.5 w-2.5" />
                                    {distanceLabel}
                                </span>
                            ) : null}
                        </p>
                    </div>

                    {onToggleFavorite ? (
                        <button
                            type="button"
                            onClick={(event) => {
                                event.preventDefault();
                                event.stopPropagation();
                                onToggleFavorite(shop.slug);
                            }}
                            aria-pressed={isFavorite}
                            aria-label={
                                isFavorite
                                    ? `Hapus ${shop.shop_name} dari favorit`
                                    : `Simpan ${shop.shop_name} ke favorit`
                            }
                            className={`favorit-btn h-8 w-8 shrink-0 ${
                                isFavorite ? 'favorit-btn-active' : ''
                            }`}
                        >
                            <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
                        </button>
                    ) : null}
                </div>

                {showDescription && shop.description ? (
                    <p className="mt-2 hidden line-clamp-2 text-xs leading-relaxed text-muted sm:block">
                        {shop.description}
                    </p>
                ) : null}

                <div className="mt-auto pt-2.5">
                    {promo ? (
                        <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="inline-flex min-w-0 items-center gap-1.5 rounded-md bg-brand-soft px-2 py-1 font-semibold text-brand-dark">
                                <span className="truncate">{promo.name}</span>
                            </span>
                            <span className="shrink-0 font-display text-[13px] font-extrabold tabular-nums text-brand">
                                {rupiah(promo.discount_price ?? promo.final_price)}
                            </span>
                        </div>
                    ) : (
                        <div className="flex items-center justify-between gap-2 text-[11px] text-muted">
                            <span className="inline-flex min-w-0 items-center gap-1.5">
                                <span
                                    className={`inline-flex shrink-0 items-center rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                                        openNow
                                            ? 'bg-emerald-50 text-emerald-700'
                                            : 'bg-canvas text-muted'
                                    }`}
                                >
                                    {openNow ? 'Buka' : 'Tutup'}
                                </span>
                                <span className="truncate">
                                    {shop.open_hours || 'Jam fleksibel'}
                                </span>
                            </span>
                            <span className="hidden items-center gap-1 font-semibold text-ink-soft transition-colors group-hover:text-brand sm:inline-flex">
                                Lihat etalase
                                <ArrowRight className="h-3 w-3" />
                            </span>
                        </div>
                    )}
                </div>
            </div>
        </article>
    );
}
