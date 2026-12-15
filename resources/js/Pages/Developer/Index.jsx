import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import DeveloperLayout from '../../Components/DeveloperLayout';

export default function DeveloperIndex({
    stats = {},
    provinceBreakdown = [],
    cityBreakdown = [],
    provinces = [],
    shops = { data: [], links: [], last_page: 1 },
    filters = { search: '', status: '', selectedProvince: '' },
}) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [selectedProvince, setSelectedProvince] = useState(filters.selectedProvince ?? '');
    const [togglingId, setTogglingId] = useState(null);

    const shopList = Array.isArray(shops) ? shops : shops.data ?? [];
    const paginationLinks = Array.isArray(shops) ? [] : shops.links ?? [];
    const hasPages = !Array.isArray(shops) && (shops.last_page ?? 1) > 1;
    const hasActiveFilter = Boolean(
        filters.search || filters.status || filters.selectedProvince
    );

    const handleFilterSubmit = (e) => {
        e.preventDefault();
        const params = {};
        if (search.trim()) params.q = search.trim();
        if (status) params.status = status;
        if (selectedProvince) params.provinsi = selectedProvince;

        router.get('/developer', params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const handleReset = () => {
        setSearch('');
        setStatus('');
        setSelectedProvince('');
        router.get('/developer', {}, { preserveState: true, replace: true });
    };

    const handleToggle = (shop) => {
        setTogglingId(shop.id);
        router.patch(
            shop.toggle_url,
            {},
            {
                preserveScroll: true,
                onFinish: () => setTogglingId(null),
            }
        );
    };

    const formatCount = (value) => Number(value ?? 0).toLocaleString('id-ID');

    const hasTotalOrders = stats.total_orders !== undefined && stats.total_orders !== null;

    const kpiCards = [
        { label: 'Total UMKM', value: stats.total_umkm },
        { label: 'Sedang Buka', value: stats.total_open },
        { label: 'Total Produk', value: stats.total_products },
        { label: 'Total Ulasan', value: stats.total_reviews },
        { label: 'Total Poster', value: stats.total_posters },
        ...(hasTotalOrders ? [{ label: 'Total Pesanan', value: stats.total_orders }] : []),
    ];

    return (
        <DeveloperLayout pageTitle="Ringkasan Platform">
            <Head title="Panel Developer" />

            <div>
                <div className="border-b border-line pb-6">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand">
                        Panel Developer
                    </p>
                    <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                        Ringkasan Platform &amp; Moderasi UMKM
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm text-muted">
                        Pantau pertumbuhan etalase di berbagai kota dan kelola status buka/tutup
                        toko yang terdaftar.
                    </p>
                </div>

                {/* Statistik Platform */}
                <div
                    className={`mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 ${
                        hasTotalOrders ? 'xl:grid-cols-6' : 'xl:grid-cols-5'
                    }`}
                >
                    {kpiCards.map((card, index) => {
                        const isOddLast =
                            kpiCards.length % 2 === 1 && index === kpiCards.length - 1;
                        return (
                            <div
                                key={card.label}
                                className={`rounded-2xl border border-line bg-white p-4 ${
                                    isOddLast ? 'col-span-2 sm:col-span-1' : ''
                                }`}
                            >
                                <p className="text-xs font-medium text-muted">{card.label}</p>
                                <p className="mt-2 font-display text-2xl font-bold text-ink">
                                    {formatCount(card.value)}
                                </p>
                            </div>
                        );
                    })}
                </div>

                {/* Sebaran Provinsi & Kota */}
                <div className="mt-6 grid gap-4 lg:grid-cols-2">
                    <div className="rounded-2xl border border-line bg-white p-5">
                        <h2 className="font-display text-base font-bold text-ink">
                            Sebaran per Provinsi
                        </h2>
                        {provinceBreakdown.length === 0 ? (
                            <p className="mt-3 text-sm text-muted">Belum ada data provinsi.</p>
                        ) : (
                            <div className="mt-4 flex flex-wrap gap-2">
                                {provinceBreakdown.map((item) => (
                                    <span
                                        key={item.label}
                                        className="inline-flex items-center gap-2 rounded-full border border-line bg-canvas px-3.5 py-1.5 text-xs font-medium text-ink"
                                    >
                                        <span>{item.label}</span>
                                        <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-bold text-brand">
                                            {item.total}
                                        </span>
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="rounded-2xl border border-line bg-white p-5">
                        <h2 className="font-display text-base font-bold text-ink">
                            Sebaran per Kota/Kabupaten
                        </h2>
                        {cityBreakdown.length === 0 ? (
                            <p className="mt-3 text-sm text-muted">Belum ada data kota.</p>
                        ) : (
                            <div className="mt-4 flex flex-wrap gap-2">
                                {cityBreakdown.map((item) => (
                                    <span
                                        key={item.label}
                                        className="inline-flex items-center gap-2 rounded-full border border-line bg-canvas px-3.5 py-1.5 text-xs font-medium text-ink"
                                    >
                                        <span>{item.label}</span>
                                        <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-bold text-brand">
                                            {item.total}
                                        </span>
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Filter & Pencarian */}
                <div className="mt-8 rounded-2xl border border-line bg-white p-4 sm:p-5">
                    <form
                        onSubmit={handleFilterSubmit}
                        className="grid gap-3 md:grid-cols-2 lg:grid-cols-[1fr_180px_200px_auto]"
                    >
                        <div className="md:col-span-2 lg:col-span-1">
                            <label htmlFor="dev-search" className="sr-only">
                                Cari UMKM atau pemilik
                            </label>
                            <input
                                id="dev-search"
                                type="search"
                                name="q"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nama toko, pemilik, email, atau kota..."
                                className="min-h-[44px] w-full rounded-xl border border-line-strong bg-canvas px-4 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:bg-white focus:outline-none"
                            />
                        </div>

                        <div>
                            <label htmlFor="dev-status" className="sr-only">
                                Filter status
                            </label>
                            <select
                                id="dev-status"
                                name="status"
                                value={status}
                                onChange={(e) => setStatus(e.target.value)}
                                className="min-h-[44px] w-full rounded-xl border border-line-strong bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
                            >
                                <option value="">Semua Status</option>
                                <option value="buka">Sedang Buka</option>
                                <option value="tutup">Tutup</option>
                            </select>
                        </div>

                        <div>
                            <label htmlFor="dev-province" className="sr-only">
                                Filter provinsi
                            </label>
                            <select
                                id="dev-province"
                                name="provinsi"
                                value={selectedProvince}
                                onChange={(e) => setSelectedProvince(e.target.value)}
                                className="min-h-[44px] w-full rounded-xl border border-line-strong bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
                            >
                                <option value="">Semua Provinsi</option>
                                {provinces.map((prov) => (
                                    <option key={prov} value={prov}>
                                        {prov}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                type="submit"
                                className="btn btn-primary min-h-[44px] flex-1 md:flex-none"
                            >
                                Terapkan
                            </button>
                            {hasActiveFilter ? (
                                <button
                                    type="button"
                                    onClick={handleReset}
                                    className="btn btn-outline min-h-[44px]"
                                >
                                    Reset
                                </button>
                            ) : null}
                        </div>
                    </form>
                </div>

                {/* Daftar UMKM */}
                <div className="mt-6">
                    {shopList.length === 0 ? (
                        <div className="rounded-2xl border border-line bg-white p-8 text-center">
                            <p className="font-display text-base font-semibold text-ink">
                                Tidak ada UMKM yang cocok
                            </p>
                            <p className="mt-1 text-sm text-muted">
                                Coba ubah kata kunci atau reset filter pencarian.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Tampilan Mobile (Kartu) */}
                            <div className="grid gap-3 lg:hidden">
                                {shopList.map((shop) => (
                                    <article
                                        key={shop.id}
                                        className="rounded-2xl border border-line bg-white p-4"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <a
                                                    href={shop.storefront_url}
                                                    className="font-display text-base font-bold text-ink hover:text-brand"
                                                >
                                                    {shop.shop_name}
                                                </a>
                                                <p className="mt-0.5 text-xs text-muted">
                                                    {shop.category_label} · {shop.city}
                                                    {shop.province ? `, ${shop.province}` : ''}
                                                </p>
                                            </div>
                                            {shop.is_open ? (
                                                <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                                                    Buka
                                                </span>
                                            ) : (
                                                <span className="shrink-0 rounded-full border border-brand/20 bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand-dark">
                                                    Tutup
                                                </span>
                                            )}
                                        </div>

                                        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
                                            <span>
                                                Pemilik:{' '}
                                                <strong className="font-medium text-ink">
                                                    {shop.owner_name}
                                                </strong>
                                            </span>
                                            <span>Produk: {shop.products_count}</span>
                                            <span>Ulasan: {shop.reviews_count}</span>
                                            <span>Dilihat: {formatCount(shop.views_count)}</span>
                                        </div>

                                        <div className="mt-4 flex items-center gap-2">
                                            <a
                                                href={shop.storefront_url}
                                                className="btn btn-outline min-h-[44px] flex-1"
                                            >
                                                Lihat Toko
                                            </a>
                                            <button
                                                type="button"
                                                onClick={() => handleToggle(shop)}
                                                disabled={togglingId === shop.id}
                                                className="btn btn-dark min-h-[44px] flex-1 disabled:opacity-60"
                                            >
                                                {shop.is_open ? 'Tutup Toko' : 'Buka Toko'}
                                            </button>
                                        </div>
                                    </article>
                                ))}
                            </div>

                            {/* Tampilan Desktop (Tabel) */}
                            <div className="hidden overflow-hidden rounded-2xl border border-line bg-white lg:block">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead className="border-b border-line bg-canvas text-xs font-semibold uppercase tracking-wider text-muted">
                                            <tr>
                                                <th className="px-5 py-3.5">Toko &amp; Pemilik</th>
                                                <th className="px-5 py-3.5">Lokasi</th>
                                                <th className="px-5 py-3.5">Statistik</th>
                                                <th className="px-5 py-3.5">Status</th>
                                                <th className="px-5 py-3.5 text-right">Moderasi</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-line">
                                            {shopList.map((shop) => (
                                                <tr
                                                    key={shop.id}
                                                    className="transition-colors hover:bg-canvas/60"
                                                >
                                                    <td className="px-5 py-4">
                                                        <a
                                                            href={shop.storefront_url}
                                                            className="font-display font-bold text-ink hover:text-brand"
                                                        >
                                                            {shop.shop_name}
                                                        </a>
                                                        <p className="mt-0.5 text-xs text-muted">
                                                            {shop.category_label} ·{' '}
                                                            {shop.owner_name} ({shop.owner_email})
                                                        </p>
                                                    </td>
                                                    <td className="px-5 py-4 text-ink-soft">
                                                        <p className="font-medium text-ink">
                                                            {shop.city}
                                                        </p>
                                                        {shop.province ? (
                                                            <p className="text-xs text-muted">
                                                                {shop.province}
                                                            </p>
                                                        ) : null}
                                                    </td>
                                                    <td className="px-5 py-4 text-xs text-ink-soft">
                                                        {shop.products_count} produk ·{' '}
                                                        {shop.reviews_count} ulasan ·{' '}
                                                        {formatCount(shop.views_count)} dilihat
                                                    </td>
                                                    <td className="px-5 py-4">
                                                        {shop.is_open ? (
                                                            <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                                                                Buka
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex rounded-full border border-brand/20 bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand-dark">
                                                                Tutup
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-5 py-4">
                                                        <div className="flex items-center justify-end gap-2">
                                                            <a
                                                                href={shop.storefront_url}
                                                                className="btn btn-outline min-h-[44px]"
                                                            >
                                                                Etalase
                                                            </a>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleToggle(shop)}
                                                                disabled={togglingId === shop.id}
                                                                className="btn btn-dark min-h-[44px] disabled:opacity-60"
                                                            >
                                                                {shop.is_open
                                                                    ? 'Tutup Toko'
                                                                    : 'Buka Toko'}
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {hasPages ? (
                                <nav
                                    aria-label="Navigasi halaman"
                                    className="mt-6 flex flex-wrap items-center justify-center gap-1.5"
                                >
                                    {paginationLinks.map((link, index) => {
                                        const label = link.label
                                            .replace(/&laquo;/g, '«')
                                            .replace(/&raquo;/g, '»')
                                            .replace(/<[^>]*>/g, '');
                                        if (!link.url) {
                                            return (
                                                <span
                                                    key={`${label}-${index}`}
                                                    className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-line bg-white px-3 text-xs text-muted opacity-60"
                                                >
                                                    {label}
                                                </span>
                                            );
                                        }
                                        return (
                                            <Link
                                                key={`${label}-${index}`}
                                                href={link.url}
                                                preserveState
                                                className={`inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border px-3 text-xs font-medium transition-colors ${
                                                    link.active
                                                        ? 'border-brand bg-brand text-white'
                                                        : 'border-line bg-white text-ink hover:border-line-strong'
                                                }`}
                                            >
                                                {label}
                                            </Link>
                                        );
                                    })}
                                </nav>
                            ) : null}
                        </>
                    )}
                </div>
            </div>
        </DeveloperLayout>
    );
}
