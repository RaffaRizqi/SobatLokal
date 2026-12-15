import { useState } from 'react';
import { Check, Clock, Copy, MapPin, Navigation } from 'lucide-react';
import MapEmbed from '../MapEmbed';

function WhatsAppIcon({ className = 'h-4 w-4' }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
        </svg>
    );
}

export default function LocationCard({ umkm, variant = 'minimalis', onTrack }) {
    const [copiedAddress, setCopiedAddress] = useState(false);

    const locationArea = [umkm.district, umkm.city, umkm.province].filter(Boolean).join(', ');
    const displayAddress =
        umkm.address || umkm.street_address || 'Alamat belum diisi. Hubungi pemilik lewat WhatsApp.';

    const handleCopyAddress = () => {
        if (!umkm.address) return;
        navigator.clipboard?.writeText(umkm.address).then(() => {
            setCopiedAddress(true);
            setTimeout(() => setCopiedAddress(false), 2000);
        });
    };

    const isHangat = variant === 'hangat';
    const isModern = variant === 'modern';

    const cardRadius = isHangat ? 'rounded-[1.6rem]' : isModern ? '' : 'rounded-2xl';
    const mapRadius = isHangat ? 'rounded-2xl' : isModern ? '' : 'rounded-xl';
    const gridCols = isHangat
        ? 'md:grid-cols-[1fr_0.9fr] lg:gap-8'
        : isModern
          ? 'md:grid-cols-[0.9fr_1.1fr] lg:gap-8'
          : 'md:grid-cols-[1.1fr_0.9fr] lg:gap-10';

    const eyebrowText = isHangat ? 'Mampir yuk' : isModern ? 'Lokasi' : 'Mampir langsung';
    const eyebrowClass = isHangat
        ? 'text-[11px] font-bold uppercase tracking-[0.18em] text-[#B45309]'
        : isModern
          ? 'text-[10px] font-bold uppercase tracking-[0.2em] text-[#D92332]'
          : 'text-[11px] font-semibold uppercase tracking-[0.16em] text-muted';

    const iconColor = isHangat ? 'text-[#B45309]' : isModern ? 'text-[#D92332]' : 'text-muted';

    const mapPreview = (
        <MapEmbed
            embedUrl={umkm.maps_embed_src}
            lat={umkm.lat}
            lng={umkm.lng}
            query={[umkm.shop_name, umkm.address].filter(Boolean).join(' ')}
            routeUrl={umkm.maps_route_url}
            title={`Peta lokasi ${umkm.shop_name}`}
            shopName={umkm.shop_name}
            area={locationArea || umkm.address}
            aspectClassName="h-[260px] md:h-[300px]"
            className={mapRadius}
        />
    );

    const infoBlock = (
        <div className={variant === 'minimalis' ? 'flex flex-col justify-center' : ''}>
            <p className={eyebrowClass}>{eyebrowText}</p>
            <h2
                className={`mt-2 font-display font-extrabold ${
                    variant === 'minimalis' ? 'text-xl font-bold md:text-2xl' : 'text-2xl tracking-[-0.03em]'
                }`}
            >
                Lokasi &amp; jam buka
            </h2>

            <div className={`mt-4 space-y-3 text-sm ${isHangat ? 'text-[#5C5245]' : 'text-ink-soft'}`}>
                <div className="flex items-start gap-2.5">
                    <MapPin className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
                    <div>
                        <p>{displayAddress}</p>
                        {locationArea ? <p className="mt-0.5 text-xs text-muted">{locationArea}</p> : null}
                    </div>
                </div>
                <p className="flex items-start gap-2.5">
                    <Clock className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
                    <span>
                        {umkm.open_hours || 'Jam fleksibel'} ·{' '}
                        {umkm.is_open ? 'Sedang buka' : 'Tutup sementara'}
                    </span>
                </p>
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5">
                <a
                    href={umkm.maps_route_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onTrack?.('maps')}
                    className={`btn whitespace-nowrap ${
                        isHangat
                            ? 'btn-dark w-full sm:w-auto'
                            : isModern
                              ? 'btn-sm bg-[#0F172A] text-white hover:bg-black'
                              : 'btn-dark btn-sm'
                    }`}
                >
                    <Navigation className="h-3.5 w-3.5 shrink-0" />
                    Buka di Google Maps
                </a>

                {variant === 'minimalis' ? (
                    <a
                        href={umkm.wa_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onTrack?.('wa')}
                        className="btn btn-outline btn-sm whitespace-nowrap"
                    >
                        <WhatsAppIcon className="h-3.5 w-3.5 shrink-0" />
                        Tanya dulu
                    </a>
                ) : null}

                {isModern && umkm.address ? (
                    <button
                        type="button"
                        onClick={handleCopyAddress}
                        className="btn btn-outline btn-sm whitespace-nowrap"
                    >
                        {copiedAddress ? (
                            <Check className="h-3.5 w-3.5 shrink-0 text-brand" />
                        ) : (
                            <Copy className="h-3.5 w-3.5 shrink-0" />
                        )}
                        {copiedAddress ? 'Tersalin' : 'Salin alamat'}
                    </button>
                ) : null}
            </div>
        </div>
    );

    return (
        <section id="lokasi" className="section mt-16 scroll-mt-24">
            <div className={`overflow-hidden border border-line bg-canvas p-5 md:p-7 ${cardRadius}`}>
                <div className={`grid gap-6 md:items-center ${gridCols}`}>
                    {variant === 'minimalis' ? (
                        <>
                            {mapPreview}
                            {infoBlock}
                        </>
                    ) : (
                        <>
                            {infoBlock}
                            {mapPreview}
                        </>
                    )}
                </div>
            </div>
        </section>
    );
}
