import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Bike, ExternalLink, Search, Store } from 'lucide-react';
import DeveloperLayout from '../../Components/DeveloperLayout';
import {
    DataField,
    DataFields,
    DataList,
    DataRow,
    DataTable,
    DataTableBody,
    DataTableHead,
} from '../../Components/DataList';
import { rupiah } from '../../lib/format';

const STATUS_META = {
    baru: {
        label: 'Baru',
        badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
    },
    diproses: {
        label: 'Diproses',
        badgeClass: 'border-line-strong bg-canvas text-ink',
    },
    siap: {
        label: 'Siap Diambil',
        badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    },
    selesai: {
        label: 'Selesai',
        badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    },
    dibatalkan: {
        label: 'Dibatalkan',
        badgeClass: 'border-brand/20 bg-brand-soft text-brand-dark',
    },
};

const DELIVERY_META = {
    takeaway: {
        label: 'Ambil Sendiri',
        icon: Store,
    },
    ojol: {
        label: 'Antar Ojol',
        icon: Bike,
    },
};

export default function DeveloperOrders({
    orders = { data: [], links: [], last_page: 1 },
    stats = {},
    statuses = ['baru', 'diproses', 'siap', 'selesai', 'dibatalkan'],
    deliveryTypes = ['takeaway', 'ojol'],
    filters = { search: '', status: '', delivery_type: '' },
}) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [deliveryType, setDeliveryType] = useState(filters.delivery_type ?? '');

    const orderList = Array.isArray(orders) ? orders : orders.data ?? [];
    const paginationLinks = Array.isArray(orders) ? [] : orders.links ?? [];
    const hasPages = !Array.isArray(orders) && (orders.last_page ?? 1) > 1;
    const hasActiveFilter = Boolean(
        filters.search || filters.status || filters.delivery_type
    );

    const formatCount = (value) => Number(value ?? 0).toLocaleString('id-ID');

    const handleFilterSubmit = (e) => {
        e.preventDefault();
        const params = {};
        if (search.trim()) params.q = search.trim();
        if (status) params.status = status;
        if (deliveryType) params.delivery_type = deliveryType;

        router.get('/developer/pesanan', params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const handleReset = () => {
        setSearch('');
        setStatus('');
        setDeliveryType('');
        router.get('/developer/pesanan', {}, { preserveState: true, replace: true });
    };

    const kpiCards = [
        { label: 'Total GMV Aktif', value: rupiah(stats.total_gmv ?? 0) },
        { label: 'Omzet Selesai', value: rupiah(stats.completed_revenue ?? 0) },
        { label: 'Total Pesanan', value: formatCount(stats.total_orders) },
        { label: 'Pesanan Selesai', value: formatCount(stats.completed_orders) },
        { label: 'Ambil Sendiri', value: formatCount(stats.takeaway_count) },
        { label: 'Antar Ojol', value: formatCount(stats.ojol_count) },
    ];

    return (
        <DeveloperLayout pageTitle="Pesanan">
            <Head title="Pesanan · Panel Developer" />

            <div>
                <div className="border-b border-line pb-6">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand">
                        Transaksi Platform
                    </p>
                    <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                        Pantauan Pesanan &amp; GMV
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm text-muted">
                        Ringkasan nilai transaksi lintas UMKM beserta filter status dan metode
                        pengambilan.
                    </p>
                </div>

                {/* KPI GMV & Pesanan */}
                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
                    {kpiCards.map((card) => (
                        <div
                            key={card.label}
                            className="rounded-2xl border border-line bg-white p-4"
                        >
                            <p className="text-xs font-medium text-muted">{card.label}</p>
                            <p className="mt-2 font-display text-xl font-bold text-ink sm:text-2xl">
                                {card.value}
                            </p>
                        </div>
                    ))}
                </div>

                {/* Filter & Pencarian */}
                <div className="mt-6 rounded-2xl border border-line bg-white p-4 sm:p-5">
                    <form
                        onSubmit={handleFilterSubmit}
                        className="grid gap-3 md:grid-cols-2 lg:grid-cols-[1fr_180px_180px_auto]"
                    >
                        <div className="relative md:col-span-2 lg:col-span-1">
                            <label htmlFor="order-search" className="sr-only">
                                Cari kode pesanan, pembeli, atau toko
                            </label>
                            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                            <input
                                id="order-search"
                                type="search"
                                name="q"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari kode pesanan, nama pembeli, atau toko..."
                                className="min-h-[44px] w-full rounded-xl border border-line-strong bg-canvas py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-muted focus:border-brand focus:bg-white focus:outline-none"
                            />
                        </div>

                        <div>
                            <label htmlFor="order-status" className="sr-only">
                                Filter status pesanan
                            </label>
                            <select
                                id="order-status"
                                name="status"
                                value={status}
                                onChange={(e) => setStatus(e.target.value)}
                                className="min-h-[44px] w-full rounded-xl border border-line-strong bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
                            >
                                <option value="">Semua Status</option>
                                {statuses.map((item) => (
                                    <option key={item} value={item}>
                                        {STATUS_META[item]?.label ?? item}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label htmlFor="order-delivery" className="sr-only">
                                Filter metode kirim
                            </label>
                            <select
                                id="order-delivery"
                                name="delivery_type"
                                value={deliveryType}
                                onChange={(e) => setDeliveryType(e.target.value)}
                                className="min-h-[44px] w-full rounded-xl border border-line-strong bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
                            >
                                <option value="">Semua Metode</option>
                                {deliveryTypes.map((type) => (
                                    <option key={type} value={type}>
                                        {DELIVERY_META[type]?.label ?? type}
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

                {/* Daftar Pesanan */}
                <div className="mt-6">
                    {orderList.length === 0 ? (
                        <div className="rounded-2xl border border-line bg-white p-8 text-center">
                            <p className="font-display text-base font-semibold text-ink">
                                Belum ada pesanan yang cocok
                            </p>
                            <p className="mt-1 text-sm text-muted">
                                Coba ubah filter status atau metode pengiriman.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Tampilan Mobile (daftar baris) */}
                            <DataList>
                                {orderList.map((order) => {
                                    const statusMeta = STATUS_META[order.status] ?? {
                                        label: order.status,
                                        badgeClass: 'border-line bg-canvas text-ink-soft',
                                    };
                                    const deliveryMeta = DELIVERY_META[order.delivery_type] ?? {
                                        label: order.delivery_type,
                                        icon: Store,
                                    };
                                    const DeliveryIcon = deliveryMeta.icon;

                                    return (
                                        <DataRow key={order.id}>
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <p className="font-display text-sm font-bold text-ink">
                                                        {order.order_code}
                                                    </p>
                                                    <p className="mt-0.5 text-xs text-muted">
                                                        {order.created_label}
                                                    </p>
                                                </div>
                                                <span
                                                    className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${statusMeta.badgeClass}`}
                                                >
                                                    {statusMeta.label}
                                                </span>
                                            </div>

                                            <DataFields>
                                                <DataField label="Pemesan">
                                                    <span className="font-medium text-ink">
                                                        {order.customer_name}
                                                    </span>
                                                    <span className="text-muted">
                                                        {' '}
                                                        · {order.customer_phone}
                                                    </span>
                                                </DataField>
                                                <DataField label="Metode">
                                                    <span className="inline-flex items-center gap-1.5">
                                                        <DeliveryIcon className="h-3.5 w-3.5 text-muted" />
                                                        {deliveryMeta.label} · {order.items_count} item
                                                    </span>
                                                </DataField>
                                                <DataField label="Toko">
                                                    {order.umkm ? (
                                                        <a
                                                            href={order.umkm.storefront_url}
                                                            className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-brand hover:underline"
                                                        >
                                                            {order.umkm.shop_name}
                                                            <ExternalLink className="h-3.5 w-3.5" />
                                                        </a>
                                                    ) : (
                                                        <span className="text-muted">—</span>
                                                    )}
                                                </DataField>
                                                <DataField label="Total">
                                                    <span className="font-display text-base font-bold text-ink">
                                                        {rupiah(order.total)}
                                                    </span>
                                                </DataField>
                                            </DataFields>
                                        </DataRow>
                                    );
                                })}
                            </DataList>

                            {/* Tampilan Desktop (Tabel) */}
                            <DataTable label="Daftar pesanan">
                                    <DataTableHead>
                                            <tr>
                                                <th className="px-5 py-3.5">Pesanan</th>
                                                <th className="px-5 py-3.5">Toko UMKM</th>
                                                <th className="px-5 py-3.5">Pemesan</th>
                                                <th className="px-5 py-3.5">Metode &amp; Item</th>
                                                <th className="px-5 py-3.5">Total</th>
                                                <th className="px-5 py-3.5">Status</th>
                                            </tr>
                                        </DataTableHead>
                                        <DataTableBody>
                                            {orderList.map((order) => {
                                                const statusMeta = STATUS_META[order.status] ?? {
                                                    label: order.status,
                                                    badgeClass: 'border-line bg-canvas text-ink-soft',
                                                };
                                                const deliveryMeta = DELIVERY_META[
                                                    order.delivery_type
                                                ] ?? {
                                                    label: order.delivery_type,
                                                    icon: Store,
                                                };
                                                const DeliveryIcon = deliveryMeta.icon;

                                                return (
                                                    <tr
                                                        key={order.id}
                                                        className="transition-colors hover:bg-canvas/60"
                                                    >
                                                        <td className="px-5 py-4">
                                                            <p className="font-display font-bold text-ink">
                                                                {order.order_code}
                                                            </p>
                                                            <p className="mt-0.5 text-xs text-muted">
                                                                {order.created_label}
                                                            </p>
                                                        </td>
                                                        <td className="px-5 py-4">
                                                            {order.umkm ? (
                                                                <a
                                                                    href={order.umkm.storefront_url}
                                                                    className="inline-flex items-center gap-1.5 font-medium text-ink hover:text-brand"
                                                                >
                                                                    <span>{order.umkm.shop_name}</span>
                                                                    <ExternalLink className="h-3.5 w-3.5 text-muted" />
                                                                </a>
                                                            ) : (
                                                                <span className="text-xs text-muted">
                                                                    —
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="px-5 py-4">
                                                            <p className="font-medium text-ink">
                                                                {order.customer_name}
                                                            </p>
                                                            <p className="text-xs text-muted">
                                                                {order.customer_phone}
                                                            </p>
                                                        </td>
                                                        <td className="px-5 py-4 text-xs text-ink-soft">
                                                            <p className="inline-flex items-center gap-1.5 font-medium text-ink">
                                                                <DeliveryIcon className="h-3.5 w-3.5 text-muted" />
                                                                <span>{deliveryMeta.label}</span>
                                                            </p>
                                                            <p className="mt-0.5 text-muted">
                                                                {order.items_count} item
                                                                {order.delivery_fee > 0
                                                                    ? ` · Ongkir ${rupiah(order.delivery_fee)}`
                                                                    : ''}
                                                            </p>
                                                        </td>
                                                        <td className="px-5 py-4 font-display font-bold text-ink">
                                                            {rupiah(order.total)}
                                                        </td>
                                                        <td className="px-5 py-4">
                                                            <span
                                                                className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${statusMeta.badgeClass}`}
                                                            >
                                                                {statusMeta.label}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </DataTableBody>
                            </DataTable>

                            {hasPages ? (
                                <nav
                                    aria-label="Navigasi halaman pesanan"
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
