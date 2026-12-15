import { useEffect, useState } from 'react';
import { router } from '@inertiajs/react';

/**
 * True selama kunjungan Inertia (filter, pencarian, pagination) berjalan.
 * Dipakai untuk menampilkan skeleton, bukan menahan UI sebelumnya.
 */
export function useInertiaPending() {
    const [pending, setPending] = useState(false);

    useEffect(() => {
        let alive = true;

        const offStart = router.on('start', () => {
            if (alive) setPending(true);
        });
        const offFinish = router.on('finish', () => {
            if (alive) setPending(false);
        });

        return () => {
            alive = false;
            if (typeof offStart === 'function') offStart();
            if (typeof offFinish === 'function') offFinish();
        };
    }, []);

    return pending;
}