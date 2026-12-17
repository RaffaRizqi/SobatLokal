import { AlertCircle, LocateFixed, MapPinOff, Navigation, RefreshCw, X } from 'lucide-react';

/**
 * Banner status & ajakan aktivasi GPS untuk menemukan UMKM terdekat.
 * Menggunakan palet kanvas/merah brand (tanpa hijau).
 */
export default function GpsBanner({
    coords = null,
    status = 'idle',
    busy = false,
    message = '',
    onActivate,
    onRefresh,
    onDisable,
    className = '',
}) {
    if (coords) {
        return (
            <div
                role="status"
                className={`flex flex-col gap-2.5 rounded-2xl border border-brand/25 bg-brand-soft/75 px-3.5 py-3 text-ink sm:flex-row sm:items-center sm:justify-between sm:px-4 ${className}`}
            >
                <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
                        <LocateFixed className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                        <p className="text-xs font-semibold text-ink sm:text-[13px]">
                            GPS aktif · Menampilkan UMKM terdekat dari lokasimu
                        </p>
                        <p className="mt-0.5 font-mono text-[10px] text-muted">
                            {Number(coords.lat).toFixed(4)}, {Number(coords.lng).toFixed(4)}
                        </p>
                    </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={onRefresh || onActivate}
                        disabled={busy}
                        className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-3.5 text-xs font-semibold text-ink transition-colors hover:border-brand/40 hover:text-brand active:scale-[0.98] disabled:opacity-60"
                    >
                        <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
                        {busy ? 'Memperbarui…' : 'Perbarui'}
                    </button>
                    {onDisable ? (
                        <button
                            type="button"
                            onClick={onDisable}
                            disabled={busy}
                            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-3.5 text-xs font-semibold text-muted transition-colors hover:border-brand/40 hover:text-brand active:scale-[0.98] disabled:opacity-60"
                        >
                            <X className="h-3.5 w-3.5" />
                            Nonaktifkan
                        </button>
                    ) : null}
                </div>
            </div>
        );
    }

    if (status === 'denied') {
        return (
            <div
                role="alert"
                className={`flex flex-col gap-2.5 rounded-2xl border border-amber-300 bg-amber-50/80 px-3.5 py-3 text-ink sm:flex-row sm:items-center sm:justify-between sm:px-4 ${className}`}
            >
                <div className="flex min-w-0 items-start gap-2.5 sm:items-center">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                        <MapPinOff className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                        <p className="text-xs font-semibold text-ink sm:text-[13px]">
                            Izin lokasi diblokir browser. Aktifkan izin Lokasi di ikon gembok/pengaturan browser, lalu klik Coba Lagi.
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={onActivate}
                    disabled={busy}
                    className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-dark active:scale-[0.98] disabled:opacity-60"
                >
                    <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
                    {busy ? 'Mengecek…' : 'Coba Lagi'}
                </button>
            </div>
        );
    }

    if (status === 'timeout' || status === 'unavailable' || status === 'unsupported') {
        return (
            <div
                role="status"
                className={`flex flex-col gap-2.5 rounded-2xl border border-line bg-white px-3.5 py-3 text-ink shadow-soft sm:flex-row sm:items-center sm:justify-between sm:px-4 ${className}`}
            >
                <div className="flex min-w-0 items-start gap-2.5 sm:items-center">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                        <AlertCircle className="h-4 w-4" />
                    </span>
                    <p className="min-w-0 text-xs font-medium text-ink sm:text-[13px]">
                        {message || 'Lokasi belum bisa dideteksi saat ini.'}
                    </p>
                </div>

                {status !== 'unsupported' ? (
                    <button
                        type="button"
                        onClick={onActivate}
                        disabled={busy}
                        className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-dark active:scale-[0.98] disabled:opacity-60"
                    >
                        <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
                        {busy ? 'Mencari…' : 'Coba Lagi'}
                    </button>
                ) : null}
            </div>
        );
    }

    return (
        <div
            className={`flex flex-col gap-2.5 rounded-2xl border border-line bg-white px-3.5 py-3 text-ink shadow-soft sm:flex-row sm:items-center sm:justify-between sm:px-4 ${className}`}
        >
            <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                    <Navigation className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink sm:text-[13px]">
                        Aktifkan GPS untuk menemukan UMKM terdekat di sekitarmu
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted">
                        Jarak dihitung otomatis dan rute Google Maps langsung dari posisimu.
                    </p>
                </div>
            </div>

            <button
                type="button"
                onClick={onActivate}
                disabled={busy}
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-dark active:scale-[0.98] disabled:opacity-60"
            >
                <Navigation className="h-3.5 w-3.5" />
                {busy ? 'Mencari lokasi…' : 'Aktifkan GPS'}
            </button>
        </div>
    );
}
