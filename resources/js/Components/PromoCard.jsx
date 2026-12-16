import { ArrowRight, Heart, MapPin } from 'lucide-react';
import { rupiah } from '../lib/format';

/**
 * Kartu produk promo. Dipakai di beranda dan halaman promo.
 * `promo.umkm` berupa objek toko (halaman promo) atau field datar (beranda).
 */
export default function PromoCard({ promo, isFavorite = false, onToggleFavorite, className = '' }) {
    const shop = promo.umkm ?? {
        slug: promo.shop_slug,
        shop_name: promo.shop_name,
        url: promo.shop_url,
        city: promo.city,
        area: promo.area,
        category_label: promo.category_label,
        is_open: promo.is_open,
        rating: promo.rating,
    };

    const shopUrl = shop?.url || shop;
    const discount =
        promo.discount ??
        (promo.price > 0 && promo.discount_price
            ? Math.round((1 - promo.discount_price / promo.price) * 100)
            : null);

    return (
        <article
            className={`card-lift group relative flex min-w-0 overflow-hidden rounded-2xl border border-line bg-white sm:flex-col ${className}`}
        >
            <a
                href={shopUrl}
                className="relative block w-[104px] shrink-0 self-stretch overflow-hidden bg-canvas sm:h-44 sm:w-full sm:self-auto"
                tabIndex={-1}
                aria-label={`Lihat ${promo.name} di ${shop?.shop_name ?? 'etalase'}`}
            >
                <img
                    src={promo.image_url}
                    alt={promo.name}
                    loading="lazy"
                    decoding="async"
                    className="h-full min-h-[104px] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05] sm:min-h-0"
                />
                {discount ? (
                    <span className="absolute left-2 top-2 rounded-md bg-promo px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white shadow-sm">
                        -{discount}%
                    </span>
                ) : null}
            </a>

            <div className="flex min-w-0 flex-1 flex-col p-3 sm:p-4">
                <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                        <h3 className="truncate font-display text-[15px] font-bold leading-snug text-ink sm:text-base">
                            {promo.name}
                        </h3>
                        {shop ? (
                            <a
                                href={shopUrl}
                                className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[11px] text-muted transition-colors hover:text-brand"
                            >
                                <MapPin className="h-3 w-3 shrink-0 text-brand" />
                                <span className="truncate">
                                    {shop.shop_name}
                                    {shop.city ? ` · ${shop.city}` : ''}
                                </span>
                            </a>
                        ) : null}
                    </div>
                    {onToggleFavorite && shop ? (
                        <button
                            type="button"
                            onClick={() => onToggleFavorite(shop.slug)}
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

                <div className="mt-auto flex items-end justify-between gap-2 pt-2.5">
                    <div className="min-w-0">
                        {promo.price > promo.discount_price ? (
                            <span className="block text-[10px] tabular-nums text-muted line-through">
                                {rupiah(promo.price)}
                            </span>
                        ) : null}
                        <span className="font-display text-[15px] font-extrabold tabular-nums text-brand sm:text-base">
                            {rupiah(promo.discount_price ?? promo.final_price ?? promo.price)}
                        </span>
                    </div>
                    <a
                        href={shopUrl}
                        className="inline-flex h-10 shrink-0 items-center gap-1 rounded-lg bg-ink px-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-brand sm:h-8"
                    >
                        Lihat
                        <ArrowRight className="h-3 w-3" />
                    </a>
                </div>
            </div>
        </article>
    );
}
