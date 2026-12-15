import Alpine from 'alpinejs';
import { initPosterStudio } from './poster-studio';
import { initQrCard } from './qr-card';

window.Alpine = Alpine;

document.addEventListener('alpine:init', () => {
    Alpine.data('toast', () => ({
        visible: true,
        init() {
            setTimeout(() => (this.visible = false), 5200);
        },
        close() {
            this.visible = false;
        },
    }));

    Alpine.data('locationFilter', () => ({
        busy: false,
        message: '',
        locate(url) {
            if (!navigator.geolocation) {
                this.message = 'Perangkat ini belum mendukung lokasi.';
                return;
            }
            this.busy = true;
            this.message = 'Mencari lokasi…';
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const target = new URL(url, window.location.origin);
                    target.searchParams.set('lat', position.coords.latitude.toFixed(6));
                    target.searchParams.set('lng', position.coords.longitude.toFixed(6));
                    window.location.href = target.toString() + '#direktori';
                },
                () => {
                    this.busy = false;
                    this.message = 'Lokasi tidak bisa dibaca. Cek izin lokasi di browser.';
                },
                { enableHighAccuracy: false, timeout: 8000 },
            );
        },
    }));

    Alpine.data('copyText', () => ({
        copied: false,
        async copy(text) {
            try {
                await navigator.clipboard.writeText(text);
            } catch {
                const area = document.createElement('textarea');
                area.value = text;
                area.style.position = 'fixed';
                area.style.opacity = '0';
                document.body.appendChild(area);
                area.select();
                document.execCommand('copy');
                area.remove();
            }
            this.copied = true;
            setTimeout(() => (this.copied = false), 2000);
        },
    }));

    Alpine.data('reviewGuard', (slug) => ({
        alreadyReviewed: false,
        init() {
            this.alreadyReviewed = localStorage.getItem('sl_review_' + slug) !== null;
        },
        markReviewed() {
            localStorage.setItem('sl_review_' + slug, String(Date.now()));
            this.alreadyReviewed = true;
        },
    }));

    Alpine.data('imagePreview', (initial = null) => ({
        preview: initial,
        onChange(event) {
            const file = event.target.files?.[0];
            if (!file) return;
            if (this.preview && this.preview.startsWith('blob:')) URL.revokeObjectURL(this.preview);
            this.preview = URL.createObjectURL(file);
        },
    }));

    Alpine.store('favorit', {
        items: [],
        init() {
            try {
                const stored = JSON.parse(localStorage.getItem('sobatlokal:favorit') || '[]');
                this.items = Array.isArray(stored)
                    ? stored.filter((slug) => typeof slug === 'string' && slug.length > 0)
                    : [];
            } catch {
                this.items = [];
            }
        },
        has(slug) {
            return this.items.includes(slug);
        },
        toggle(slug) {
            if (!slug) return;
            this.items = this.has(slug)
                ? this.items.filter((item) => item !== slug)
                : [...this.items, slug];
            this.persist();
        },
        remove(slug) {
            this.items = this.items.filter((item) => item !== slug);
            this.persist();
        },
        clear() {
            this.items = [];
            this.persist();
        },
        persist() {
            try {
                localStorage.setItem('sobatlokal:favorit', JSON.stringify(this.items));
            } catch {
                /* penyimpanan browser penuh atau diblokir */
            }
        },
    });

    Alpine.data('favoritPage', (shops = []) => ({
        shops,
        query: '',
        get saved() {
            const favorite = Alpine.store('favorit');
            const list = this.shops.filter((shop) => favorite.has(shop.slug));
            const keyword = this.query.trim().toLowerCase();
            if (!keyword) return list;

            return list.filter((shop) =>
                [shop.name, shop.category, shop.area].join(' ').toLowerCase().includes(keyword),
            );
        },
        get total() {
            return this.shops.filter((shop) => Alpine.store('favorit').has(shop.slug)).length;
        },
        clearAll() {
            Alpine.store('favorit').clear();
        },
    }));

    Alpine.data('themePicker', (initial) => ({
        selected: initial,
        choose(value) {
            this.selected = value;
        },
    }));

    Alpine.data('posterLightbox', () => ({
        open: false,
        poster: null,
        tab: 'whatsapp',
        copied: false,
        show(poster) {
            this.poster = poster;
            this.tab = 'whatsapp';
            this.open = true;
        },
        async copy() {
            const text = this.poster?.captions?.[this.tab] || this.poster?.caption || '';
            try {
                await navigator.clipboard.writeText(text);
            } catch {
                const area = document.createElement('textarea');
                area.value = text;
                document.body.appendChild(area);
                area.select();
                document.execCommand('copy');
                area.remove();
            }
            this.copied = true;
            setTimeout(() => (this.copied = false), 2000);
        },
    }));
});

Alpine.start();

document.addEventListener('DOMContentLoaded', () => {
    const studio = document.querySelector('[data-poster-studio]');
    if (studio) initPosterStudio(studio);

    const qr = document.querySelector('[data-qr-card]');
    if (qr) initQrCard(qr);

    const revealItems = Array.from(document.querySelectorAll('[data-reveal]'));
    if (revealItems.length) {
        if (!('IntersectionObserver' in window)) {
            revealItems.forEach((item) => item.classList.add('is-visible'));
        } else {
            const observer = new IntersectionObserver(
                (entries) => {
                    entries.forEach((entry) => {
                        if (!entry.isIntersecting) return;
                        entry.target.classList.add('is-visible');
                        observer.unobserve(entry.target);
                    });
                },
                { rootMargin: '0px 0px -6% 0px', threshold: 0.06 },
            );
            revealItems.forEach((item) => observer.observe(item));
        }
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    document.querySelectorAll('[data-countup]').forEach((el) => {
        const target = Number(el.dataset.countup);
        if (!Number.isFinite(target) || target <= 0 || reducedMotion) return;
        const duration = 900;
        const start = performance.now();
        const render = (now) => {
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            el.textContent = String(Math.round(target * eased));
            if (progress < 1) requestAnimationFrame(render);
            else el.textContent = String(target);
        };
        el.textContent = '0';
        requestAnimationFrame(render);
    });

    document.querySelectorAll('[data-track]').forEach((link) => {
        link.addEventListener('click', () => {
            const url = link.getAttribute('data-track');
            if (!url) return;
            const token = document.querySelector('meta[name="csrf-token"]')?.content;
            fetch(url, {
                method: 'POST',
                keepalive: true,
                headers: { 'X-CSRF-TOKEN': token ?? '', Accept: 'application/json' },
            }).catch(() => {});
        });
    });
});
