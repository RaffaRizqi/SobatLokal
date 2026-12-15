import { useEffect, useState } from 'react';

/**
 * Menghitung status buka/tutup dari string jam operasional + jam perangkat.
 * Mengembalikan `null` bila format jam tidak bisa dibaca (pakai nilai server).
 */
export function isOpenAt(openHours, now = new Date()) {
    if (!openHours || typeof openHours !== 'string') return null;

    const matches = openHours.match(/(\d{1,2})[.:](\d{2})/g);

    if (!matches || matches.length < 2) return null;

    const toMinutes = (value) => {
        const [hours, minutes] = value.split(/[.:]/).map(Number);

        if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;

        return hours * 60 + minutes;
    };

    const start = toMinutes(matches[0]);
    const end = toMinutes(matches[1]);

    if (start === null || end === null) return null;

    const current = now.getHours() * 60 + now.getMinutes();
    const active = start <= end
        ? current >= start && current < end
        : current >= start || current < end;

    return active;
}

/**
 * Status buka yang ikut berubah tanpa reload. Dihitung ulang tiap 60 detik.
 */
export function useLiveOpenStatus(openHours, fallback = false) {
    const [isOpen, setIsOpen] = useState(() => isOpenAt(openHours) ?? fallback);

    useEffect(() => {
        const update = () => setIsOpen(isOpenAt(openHours) ?? fallback);

        update();
        const timer = window.setInterval(update, 60000);

        return () => window.clearInterval(timer);
    }, [openHours, fallback]);

    return isOpen;
}
