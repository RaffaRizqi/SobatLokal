const GPS_CACHE_KEY = 'sobatlokal:gps';
const GPS_CACHE_TTL_MS = 30 * 60 * 1000; // 30 menit

function toRadians(degrees) {
    return (degrees * Math.PI) / 180;
}

/**
 * Menghitung jarak dua titik koordinat dalam kilometer menggunakan rumus Haversine.
 */
export function distanceKm(lat1, lng1, lat2, lng2) {
    const aLat = Number(lat1);
    const aLng = Number(lng1);
    const bLat = Number(lat2);
    const bLng = Number(lng2);

    if (
        lat1 === null ||
        lat1 === undefined ||
        lat1 === '' ||
        lng1 === null ||
        lng1 === undefined ||
        lng1 === '' ||
        lat2 === null ||
        lat2 === undefined ||
        lat2 === '' ||
        lng2 === null ||
        lng2 === undefined ||
        lng2 === '' ||
        Number.isNaN(aLat) ||
        Number.isNaN(aLng) ||
        Number.isNaN(bLat) ||
        Number.isNaN(bLng)
    ) {
        return null;
    }

    const earthRadiusKm = 6371;
    const dLat = toRadians(bLat - aLat);
    const dLng = toRadians(bLng - aLng);

    const h =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRadians(aLat)) *
            Math.cos(toRadians(bLat)) *
            Math.sin(dLng / 2) *
            Math.sin(dLng / 2);

    const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));

    return earthRadiusKm * c;
}

/**
 * Format jarak ke format ringkas Indonesia: "450 m" atau "1,2 km".
 */
export function formatDistance(km) {
    if (km === null || km === undefined || km === '' || Number.isNaN(Number(km))) {
        return null;
    }

    const value = Number(km);

    if (value < 1) {
        const meters = Math.max(10, Math.round(value * 1000));
        return `${meters} m`;
    }

    return `${value.toFixed(1).replace('.', ',')} km`;
}

/**
 * Membaca koordinat GPS tersimpan jika masih dalam masa berlaku.
 */
export function getCachedGps() {
    if (typeof window === 'undefined') {
        return null;
    }

    try {
        const raw = window.localStorage.getItem(GPS_CACHE_KEY);
        if (!raw) {
            return null;
        }

        const parsed = JSON.parse(raw);
        if (
            !parsed ||
            typeof parsed.lat !== 'number' ||
            typeof parsed.lng !== 'number' ||
            typeof parsed.updatedAt !== 'number'
        ) {
            window.localStorage.removeItem(GPS_CACHE_KEY);
            return null;
        }

        if (Date.now() - parsed.updatedAt > GPS_CACHE_TTL_MS) {
            window.localStorage.removeItem(GPS_CACHE_KEY);
            return null;
        }

        return { lat: parsed.lat, lng: parsed.lng, updatedAt: parsed.updatedAt };
    } catch {
        return null;
    }
}

/**
 * Menyimpan koordinat GPS pengguna ke localStorage.
 */
export function saveCachedGps(coords) {
    if (typeof window === 'undefined' || !coords) {
        return;
    }

    const lat = Number(coords.lat);
    const lng = Number(coords.lng);

    if (Number.isNaN(lat) || Number.isNaN(lng)) {
        return;
    }

    try {
        window.localStorage.setItem(
            GPS_CACHE_KEY,
            JSON.stringify({
                lat,
                lng,
                updatedAt: Date.now(),
            }),
        );
    } catch {
        // Abaikan jika penyimpanan browser penuh atau diblokir.
    }
}

/**
 * Menghapus cache GPS pengguna.
 */
export function clearCachedGps() {
    if (typeof window === 'undefined') {
        return;
    }

    try {
        window.localStorage.removeItem(GPS_CACHE_KEY);
    } catch {
        // Abaikan error storage.
    }
}

/**
 * Memeriksa status izin geolocation browser jika Permissions API tersedia.
 */
export async function checkGpsPermission() {
    if (typeof navigator === 'undefined' || !navigator.permissions?.query) {
        return 'unknown';
    }

    try {
        const result = await navigator.permissions.query({ name: 'geolocation' });
        return result.state; // 'granted' | 'prompt' | 'denied'
    } catch {
        return 'unknown';
    }
}

/**
 * Meminta lokasi GPS pengguna dengan penanganan izin & pesan error yang jelas.
 */
export async function requestUserGps(options = {}) {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
        return {
            ok: false,
            status: 'unsupported',
            message: 'Browser ini tidak mendukung fitur lokasi GPS.',
        };
    }

    const permission = await checkGpsPermission();
    if (permission === 'denied') {
        return {
            ok: false,
            status: 'denied',
            message:
                'Izin lokasi diblokir browser. Aktifkan izin Lokasi di ikon gembok/pengaturan browser, lalu klik Coba Lagi.',
        };
    }

    return new Promise((resolve) => {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const coords = {
                    lat: Number(position.coords.latitude.toFixed(6)),
                    lng: Number(position.coords.longitude.toFixed(6)),
                };
                saveCachedGps(coords);
                resolve({ ok: true, status: 'granted', coords });
            },
            (error) => {
                if (error?.code === 1) {
                    resolve({
                        ok: false,
                        status: 'denied',
                        message:
                            'Izin lokasi diblokir browser. Aktifkan izin Lokasi di ikon gembok/pengaturan browser, lalu klik Coba Lagi.',
                    });
                    return;
                }

                if (error?.code === 3) {
                    resolve({
                        ok: false,
                        status: 'timeout',
                        message: 'Waktu pencarian lokasi habis. Pastikan GPS perangkat aktif lalu coba lagi.',
                    });
                    return;
                }

                resolve({
                    ok: false,
                    status: 'unavailable',
                    message: 'Lokasi belum bisa dideteksi saat ini. Pastikan GPS aktif lalu coba lagi.',
                });
            },
            {
                enableHighAccuracy: false,
                timeout: 10000,
                maximumAge: 60000,
                ...options,
            },
        );
    });
}
