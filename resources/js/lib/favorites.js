import { useCallback, useEffect, useState } from 'react';
import { usePage } from '@inertiajs/react';

const STORAGE_KEY = 'sobatlokal:favorit';
const SYNC_EVENT = 'sobatlokal:favorit-changed';

function readStoredFavorites() {
    try {
        const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        if (!Array.isArray(parsed)) return [];
        return parsed.filter((slug) => typeof slug === 'string' && slug.length > 0);
    } catch {
        return [];
    }
}

function writeStoredFavorites(items) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
        // Penyimpanan browser penuh atau diblokir
    }
    window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: items }));
}

export function useFavorites() {
    const { auth } = usePage().props;
    const isAuthenticated = Boolean(auth?.user);
    const [items, setItems] = useState(() => readStoredFavorites());

    useEffect(() => {
        const onSync = (event) => {
            if (Array.isArray(event.detail)) {
                setItems(event.detail);
            } else {
                setItems(readStoredFavorites());
            }
        };

        const onStorage = (event) => {
            if (event.key === STORAGE_KEY) {
                setItems(readStoredFavorites());
            }
        };

        window.addEventListener(SYNC_EVENT, onSync);
        window.addEventListener('storage', onStorage);

        return () => {
            window.removeEventListener(SYNC_EVENT, onSync);
            window.removeEventListener('storage', onStorage);
        };
    }, []);

    const has = useCallback((slug) => items.includes(slug), [items]);

    const toggle = useCallback(
        (slug) => {
            if (!slug) return;
            const current = readStoredFavorites();
            const next = current.includes(slug)
                ? current.filter((item) => item !== slug)
                : [...current, slug];

            setItems(next);
            writeStoredFavorites(next);

            if (!isAuthenticated) return;

            const token = document.querySelector('meta[name="csrf-token"]')?.content ?? '';
            fetch('/favorit/toggle/' + encodeURIComponent(slug), {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': token,
                    Accept: 'application/json',
                },
            })
                .then((res) => (res.ok ? res.json() : null))
                .then((data) => {
                    if (data && Array.isArray(data.slugs)) {
                        const synced = data.slugs.filter(
                            (item) => typeof item === 'string' && item.length > 0,
                        );
                        setItems(synced);
                        writeStoredFavorites(synced);
                    }
                })
                .catch(() => {
                    // Fallback tetap menggunakan localStorage
                });
        },
        [isAuthenticated],
    );

    const remove = useCallback((slug) => {
        const next = readStoredFavorites().filter((item) => item !== slug);
        setItems(next);
        writeStoredFavorites(next);
    }, []);

    const clear = useCallback(() => {
        setItems([]);
        writeStoredFavorites([]);
    }, []);

    return {
        items,
        count: items.length,
        has,
        toggle,
        remove,
        clear,
    };
}
