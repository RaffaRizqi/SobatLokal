import { useState } from 'react';
import { ExternalLink, MapPin, Navigation } from 'lucide-react';

/**
 * Menyusun URL embed Google Maps tanpa API key.
 * Prioritas: URL embed milik toko → koordinat → alamat/nama toko.
 */
export function buildMapsEmbedSrc({ embedUrl, lat, lng, query }) {
    if (embedUrl) {
        return embedUrl;
    }

    const hasCoords = lat !== null && lat !== undefined && lat !== '' &&
        lng !== null && lng !== undefined && lng !== '';

    if (hasCoords) {
        return `https://www.google.com/maps?q=${lat},${lng}&z=16&output=embed`;
    }

    return `https://www.google.com/maps?q=${encodeURIComponent(query || 'Indonesia')}&z=15&output=embed`;
}

export function buildMapsRouteUrl({ lat, lng, query, userCoords = null }) {
    const hasCoords = lat !== null && lat !== undefined && lat !== '' &&
        lng !== null && lng !== undefined && lng !== '';
    const hasOrigin = userCoords &&
        userCoords.lat !== null && userCoords.lat !== undefined && userCoords.lat !== '' &&
        userCoords.lng !== null && userCoords.lng !== undefined && userCoords.lng !== '';
    const originParam = hasOrigin ? `&origin=${userCoords.lat},${userCoords.lng}` : '';

    if (hasCoords) {
        return `https://www.google.com/maps/dir/?api=1${originParam}&destination=${lat},${lng}`;
    }

    if (hasOrigin && query) {
        return `https://www.google.com/maps/dir/?api=1${originParam}&destination=${encodeURIComponent(query)}`;
    }

    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query || 'Indonesia')}`;
}

/**
 * Peta Google berbasis iframe embed.
 *
 * - `mode="clickToLoad"` (default) menunda iframe sampai pengguna minta, jadi first paint tetap ringan.
 * - `mode="eager"` langsung memuat peta (dipakai di halaman etalase & pratinjau pengaturan).
 * - Rasio aspek dikunci agar tidak ada layout shift (CLS).
 */
export default function MapEmbed({
    embedUrl,
    lat,
    lng,
    query,
    title,
    routeUrl,
    userCoords = null,
    shopName,
    area,
    mode = 'clickToLoad',
    aspectClassName = 'aspect-[16/10] md:aspect-[16/9]',
    className = '',
    linkLabel,
    compact = false,
}) {
    const hasUserOrigin = Boolean(
        userCoords &&
            userCoords.lat !== null &&
            userCoords.lat !== undefined &&
            userCoords.lng !== null &&
            userCoords.lng !== undefined,
    );
    const effectiveRouteUrl = hasUserOrigin
        ? buildMapsRouteUrl({ lat, lng, query, userCoords })
        : routeUrl || buildMapsRouteUrl({ lat, lng, query });
    const resolvedLinkLabel =
        linkLabel || (hasUserOrigin ? 'Rute dari lokasimu' : 'Buka di Google Maps');
    const src = buildMapsEmbedSrc({ embedUrl, lat, lng, query });
    const [loaded, setLoaded] = useState(mode === 'eager');

    const hasCoords = lat !== null && lat !== undefined && lat !== '' &&
        lng !== null && lng !== undefined && lng !== '';

    return (
        <div
            className={`relative w-full overflow-hidden border border-line bg-white ${aspectClassName} ${className}`}
        >
            {loaded ? (
                <>
                    <iframe
                        src={src}
                        title={title || `Peta lokasi ${shopName || 'UMKM'}`}
                        className="h-full w-full"
                        style={{ border: 0, colorScheme: 'light' }}
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        allowFullScreen
                    />
                    <a
                        href={effectiveRouteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="absolute bottom-2 right-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-line bg-white/95 px-3 text-xs font-semibold text-ink shadow-sm backdrop-blur transition-colors hover:text-brand"
                    >
                        <Navigation className="h-3.5 w-3.5" />
                        {compact ? 'Rute' : resolvedLinkLabel}
                    </a>
                </>
            ) : (
                <div
                    className="flex h-full w-full flex-col items-center justify-center gap-1 bg-canvas px-5 py-6 text-center"
                    style={{
                        backgroundImage:
                            'linear-gradient(to right, rgba(24,24,27,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(24,24,27,0.05) 1px, transparent 1px)',
                        backgroundSize: '26px 26px',
                    }}
                >
                    <span className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white text-brand shadow-sm">
                        <MapPin className="h-5 w-5" />
                    </span>
                    {shopName ? (
                        <p className="mt-1.5 line-clamp-1 font-display text-sm font-bold text-ink">
                            {shopName}
                        </p>
                    ) : null}
                    <p className="line-clamp-2 max-w-xs text-xs leading-relaxed text-muted">
                        {area || (hasCoords ? 'Lokasi toko tersedia di peta' : 'Alamat belum diisi')}
                    </p>
                    {hasCoords ? (
                        <p className="font-mono text-[10px] text-muted">
                            {Number(lat).toFixed(4)}, {Number(lng).toFixed(4)}
                        </p>
                    ) : null}

                    <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                        <button
                            type="button"
                            onClick={() => setLoaded(true)}
                            className="btn btn-outline btn-sm min-h-11 whitespace-nowrap !bg-white"
                        >
                            <MapPin className="h-3.5 w-3.5" />
                            Lihat peta interaktif
                        </button>
                        <a
                            href={effectiveRouteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-brand hover:underline"
                        >
                            <ExternalLink className="h-3.5 w-3.5" />
                            {resolvedLinkLabel}
                        </a>
                    </div>
                </div>
            )}
        </div>
    );
}
