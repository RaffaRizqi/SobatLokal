import { useEffect, useRef, useState } from 'react';
import { usePage } from '@inertiajs/react';

export function prefersReducedMotion() {
    if (typeof window === 'undefined' || !window.matchMedia) {
        return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Animates a numeric value from 0 to `target` using requestAnimationFrame.
 */
export function useCountUp(target, duration = 850) {
    const numericTarget = Number(target) || 0;
    const [value, setValue] = useState(() =>
        prefersReducedMotion() || duration <= 0 ? numericTarget : 0,
    );

    useEffect(() => {
        if (prefersReducedMotion() || duration <= 0 || numericTarget === 0) {
            setValue(numericTarget);
            return undefined;
        }

        let frameId = null;
        let startTime = null;
        const isInteger = Number.isInteger(numericTarget);

        const step = (timestamp) => {
            if (startTime === null) {
                startTime = timestamp;
            }
            const elapsed = timestamp - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const next = numericTarget * eased;

            setValue(isInteger ? Math.round(next) : Number(next.toFixed(1)));

            if (progress < 1) {
                frameId = window.requestAnimationFrame(step);
            } else {
                setValue(numericTarget);
            }
        };

        frameId = window.requestAnimationFrame(step);

        return () => {
            if (frameId !== null) {
                window.cancelAnimationFrame(frameId);
            }
        };
    }, [numericTarget, duration]);

    return value;
}

/**
 * Elemen dengan atribut `data-reveal` akan memudar + naik saat masuk viewport.
 *
 * Keselamatan:
 * - Tanpa JS, tanpa IntersectionObserver, atau saat reduced-motion, konten tetap terlihat
 *   (CSS hanya menyembunyikan elemen setelah `<html>` diberi class `js`).
 * - Elemen yang sudah terlihat saat halaman dimuat langsung ditandai `is-visible`
 *   sebelum class `js` dipasang, jadi tidak ada kedipan.
 */
export function useReveal() {
    const { url } = usePage();

    useEffect(() => {
        if (typeof window === 'undefined') {
            return undefined;
        }

        if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
            return undefined;
        }

        const nodes = Array.from(document.querySelectorAll('[data-reveal]'));
        if (nodes.length === 0) {
            return undefined;
        }

        const viewportHeight = window.innerHeight || 800;
        const pending = [];

        for (const node of nodes) {
            const rect = node.getBoundingClientRect();
            if (rect.top < viewportHeight * 0.92) {
                node.classList.add('is-visible');
            } else {
                pending.push(node);
            }
        }

        document.documentElement.classList.add('js');

        if (pending.length === 0) {
            return undefined;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (!entry.isIntersecting) {
                        continue;
                    }
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                }
            },
            {
                threshold: 0.01,
                rootMargin: '0px 0px -6% 0px',
            },
        );

        pending.forEach((node) => observer.observe(node));

        return () => observer.disconnect();
    }, [url]);
}

/**
 * Pembungkus deklaratif untuk `useReveal`.
 * Default-nya tetap terlihat; animasi hanya aktif setelah hook memasang class `js`.
 */
export function Reveal({
    children,
    className = '',
    delay = 0,
    as: Tag = 'div',
    style,
    ...rest
}) {
    return (
        <Tag
            data-reveal=""
            className={`reveal ${className}`.trim()}
            style={{ '--reveal-delay': `${delay}ms`, ...style }}
            {...rest}
        >
            {children}
        </Tag>
    );
}

/**
 * Kompatibilitas lama: section dengan reveal per elemen (dipakai tema etalase & Tentang).
 * Default terlihat; elemen baru disembunyikan setelah dipastikan di bawah viewport.
 */
export function RevealSection({
    children,
    className = '',
    delay = 0,
    as: Tag = 'div',
    style,
    ...rest
}) {
    const ref = useRef(null);

    useEffect(() => {
        const el = ref.current;

        if (!el || typeof window === 'undefined') {
            return undefined;
        }

        if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
            return undefined;
        }

        const rect = el.getBoundingClientRect();
        if (rect.top < (window.innerHeight || 800) * 0.92) {
            return undefined;
        }

        el.classList.add('reveal-pending');

        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (!entry.isIntersecting) {
                        continue;
                    }
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                }
            },
            { threshold: 0.01, rootMargin: '0px 0px -6% 0px' },
        );

        observer.observe(el);

        return () => observer.disconnect();
    }, []);

    return (
        <Tag
            ref={ref}
            className={`reveal ${className}`.trim()}
            style={{ '--reveal-delay': `${delay}ms`, ...style }}
            {...rest}
        >
            {children}
        </Tag>
    );
}

/**
 * Fixed top 3px crimson progress bar tracking vertical scroll progress.
 */
export function ScrollProgressBar() {
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        if (typeof window === 'undefined') {
            return undefined;
        }

        let rafId = null;

        const update = () => {
            rafId = null;
            const doc = document.documentElement;
            const maxScroll = doc.scrollHeight - window.innerHeight;
            if (maxScroll <= 0) {
                setProgress(0);
                return;
            }
            const ratio = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
            setProgress(ratio);
        };

        const onScroll = () => {
            if (rafId === null) {
                rafId = window.requestAnimationFrame(update);
            }
        };

        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll, { passive: true });

        return () => {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
            if (rafId !== null) {
                window.cancelAnimationFrame(rafId);
            }
        };
    }, []);

    return (
        <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px] bg-transparent"
        >
            <div
                className="h-full origin-left bg-brand transition-transform duration-75 ease-out will-change-transform"
                style={{ transform: `scaleX(${progress})` }}
            />
        </div>
    );
}