import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    CheckCircle2,
    Clock,
    ExternalLink,
    MapPin,
    PackageCheck,
    Phone,
    ShoppingBag,
    Store,
    Truck,
    XCircle,
} from 'lucide-react';
import DashboardLayout from '../../Components/DashboardLayout';
import { rupiah } from '../../lib/format';

const STATUS_TABS = [
    { key: 'semua', label: 'Semua' },
    { key: 'baru', label: 'Baru' },
    { key: 'diproses', label: 'Diproses' },
    { key: 'siap', label: 'Siap' },
    { key: 'selesai', label: 'Selesai' },
    { key: 'dibatalkan', label: 'Dibatalkan' },
];

const STATUS_META = {
    baru: {
        label: 'Baru',
        badgeClass: 'bg-brand-soft text-brand',
    },
    diproses: {
        label: 'Diproses',
        badgeClass: 'bg-promo-soft text-promo',
    },
    siap: {
        label: 'Siap',
        badgeClass: 'bg-ink text-white',
    },
    selesai: {
        label: 'Selesai',
        badgeClass: 'border border-line-strong bg-canvas text-ink-soft',
    },
    dibatalkan: {
        label: 'Dibatalkan',
        badgeClass: 'bg-red-50 text-red-700',
    },
};

function formatOrderTime(value) {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);

    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(date);
}

function getCountForTab(counts, key, fallbackTotal) {
    if (!counts || typeof counts !== 'object') {
        return key === 'semua' ? fallbackTotal : 0;
    }

    if (key === 'semua') {
        if (counts.semua !== undefined) return Number(counts.semua);
        if (counts.all !== undefined) return Number(counts.all);
        return ['baru', 'diproses', 'siap', 'selesai', 'dibatalkan'].reduce(
            (sum, statusKey) => sum + Number(counts[statusKey] ?? 0),
            0,
        );
    }

    return Number(counts[key] ?? 0);
}

export default function Orders({
    profile = null,
    orders = [],
    counts = {},
    selectedStatus = 'semua',
}) {
    const [updatingOrderId, setUpdatingOrderId] = useState(null);

    const items = Array.isArray(orders) ? orders : (orders?.data ?? []);
    const links = Array.isArray(orders) ? [] : (orders?.links ?? []);
    const activeStatus =
        !selectedStatus || selectedStatus === 'all' ? 'semua' : String(selectedStatus);

    const handleStatusChange = (orderId, nextStatus) => {
        setUpdatingOrderId(orderId);
        router.patch(
            `/dashboard/pesanan/${orderId}/status`,
            { status: nextStatus },
            {
                preserveScroll: true,
                onFinish: () => setUpdatingOrderId(null),
            },
        );
    };

    return (
        <DashboardLayout pageTitle="Pesanan" profile={profile}>
            <Head title="Pesanan masuk" />

            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="eyebrow">Pesanan web</p>
                    <h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.035em]">
                        Pesanan masuk
                    </h1>
                    <p className="mt-2 max-w-xl text-sm text-muted">
                        Pantau pesanan langsung dari etalase toko, cek opsi ambil sendiri atau antar
                        ojol, lalu perbarui statusnya dalam satu klik.
                    </p>
                </div>
                <div className="flex shrink-0 gap-3">
                    <div className="rounded-xl border border-line bg-white px-4 py-3">
                        <p className="whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                            Pesanan baru
                        </p>
                        <p className="mt-1 font-display text-xl font-bold tabular-nums text-brand">
                            {getCountForTab(counts, 'baru', 0)}
                        </p>
                    </div>
                    <div className="rounded-xl border border-line bg-white px-4 py-3">
                        <p className="whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                            Sedang diproses
                        </p>
                        <p className="mt-1 font-display text-xl font-bold tabular-nums">
                            {getCountForTab(counts, 'diproses', 0) +
                                getCountForTab(counts, 'siap', 0)}
                        </p>
                    </div>
                </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-2" role="navigation" aria-label="Filter status pesanan">
                {STATUS_TABS.map((tab) => {
                    const isActive = activeStatus === tab.key;
                    const count = getCountForTab(counts, tab.key, items.length);
                    const href =
                        tab.key === 'semua'
                            ? '/dashboard/pesanan'
                            : `/dashboard/pesanan?status=${tab.key}`;

                    return (
                        <Link
                            key={tab.key}
                            href={href}
                            preserveScroll
                            preserveState
                            className={`pill min-h-11 whitespace-nowrap ${
                                isActive ? 'pill-active' : ''
                            }`}
                        >
                            <span>{tab.label}</span>
                            <span
                                className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                                    isActive
                                        ? 'bg-white/20 text-white'
                                        : 'bg-canvas text-ink-soft'
                                }`}
                            >
                                {count}
                            </span>
                        </Link>
                    );
                })}
            </div>

            {items.length === 0 ? (
                <div className="mt-7 rounded-2xl border border-dashed border-line-strong bg-white px-6 py-16 text-center">
                    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-canvas text-muted">
                        <ShoppingBag className="h-5 w-5" />
                    </span>
                    <h2 className="mt-4 font-display text-lg font-bold">
                        {activeStatus === 'semua'
                            ? 'Belum ada pesanan masuk'
                            : `Tidak ada pesanan dengan status ${STATUS_META[activeStatus]?.label ?? activeStatus}`}
                    </h2>
                    <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-muted">
                        Pembeli bisa memesan langsung lewat keranjang di halaman etalase toko Anda.
                    </p>
                    {profile?.slug ? (
                        <a
                            href={`/toko/${profile.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-outline mt-5"
                        >
                            Lihat etalase toko
                            <ExternalLink className="h-4 w-4" />
                        </a>
                    ) : null}
                </div>
            ) : (
                <>
                    <div className="mt-7 space-y-4">
                        {items.map((order) => {
                            const statusInfo = STATUS_META[order.status] ?? {
                                label: order.status || 'Baru',
                                badgeClass: 'bg-canvas text-ink-soft',
                            };
                            const isOjol = order.delivery_type === 'ojol';
                            const hasCoords =
                                order.delivery_lat !== null &&
                                order.delivery_lat !== undefined &&
                                order.delivery_lat !== '' &&
                                order.delivery_lng !== null &&
                                order.delivery_lng !== undefined &&
                                order.delivery_lng !== '';
                            const mapsUrl = hasCoords
                                ? `https://www.google.com/maps?q=${order.delivery_lat},${order.delivery_lng}`
                                : null;
                            const isUpdating = updatingOrderId === order.id;

                            return (
                                <article key={order.id} className="card p-5">
                                    <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-start sm:justify-between">
                                        <div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="font-display text-base font-bold tracking-tight text-ink">
                                                    {order.order_code}
                                                </span>
                                                <span className={`badge ${statusInfo.badgeClass}`}>
                                                    {statusInfo.label}
                                                </span>
                                                <span
                                                    className={`badge ${
                                                        isOjol
                                                            ? 'bg-promo-soft text-promo'
                                                            : 'border border-line-strong bg-canvas text-ink-soft'
                                                    }`}
                                                >
                                                    {isOjol ? (
                                                        <>
                                                            <Truck className="h-3 w-3" />
                                                            Antar Ojol
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Store className="h-3 w-3" />
                                                            Take Away
                                                        </>
                                                    )}
                                                </span>
                                            </div>
                                            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted">
                                                <Clock className="h-3.5 w-3.5 shrink-0" />
                                                {formatOrderTime(order.created_at)}
                                            </p>
                                        </div>

                                        <div className="text-left sm:text-right">
                                            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                                                Total bayar
                                            </p>
                                            <p className="mt-0.5 font-display text-xl font-extrabold tabular-nums text-ink">
                                                {rupiah(order.total)}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1.2fr]">
                                        <div className="space-y-3">
                                            <div>
                                                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                                                    Pembeli
                                                </p>
                                                <p className="mt-1 text-sm font-semibold text-ink">
                                                    {order.customer_name}
                                                </p>
                                                {order.customer_phone ? (
                                                    <a
                                                        href={`tel:${order.customer_phone}`}
                                                        className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-brand hover:underline"
                                                    >
                                                        <Phone className="h-3.5 w-3.5" />
                                                        {order.customer_phone}
                                                    </a>
                                                ) : null}
                                            </div>

                                            {isOjol ? (
                                                <div className="border-t border-line pt-3">
                                                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                                                        Alamat pengantaran
                                                    </p>
                                                    <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                                                        {order.delivery_address || 'Alamat belum diisi'}
                                                    </p>
                                                    {mapsUrl ? (
                                                        <a
                                                            href={mapsUrl}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-line-strong bg-white px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-ink/40"
                                                        >
                                                            <MapPin className="h-3.5 w-3.5 text-brand" />
                                                            Lihat titik di Google Maps
                                                            <ExternalLink className="h-3 w-3 text-muted" />
                                                        </a>
                                                    ) : null}
                                                </div>
                                            ) : (
                                                <div className="border-t border-line pt-3">
                                                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                                                        Pengambilan
                                                    </p>
                                                    <p className="mt-1 text-xs text-ink-soft">
                                                        Pembeli akan mengambil pesanan langsung di toko.
                                                    </p>
                                                </div>
                                            )}

                                            {order.notes ? (
                                                <div className="border-t border-line pt-3">
                                                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                                                        Catatan pembeli
                                                    </p>
                                                    <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                                                        {order.notes}
                                                    </p>
                                                </div>
                                            ) : null}
                                        </div>

                                        <div className="flex flex-col justify-between border-t border-line pt-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                                            <div>
                                                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                                                    Rincian item
                                                </p>
                                                <ul className="mt-2.5 divide-y divide-line text-sm">
                                                    {(order.items ?? []).map((item, idx) => (
                                                        <li
                                                            key={item.id ?? `${order.id}-${idx}`}
                                                            className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
                                                        >
                                                            <span className="text-ink-soft">
                                                                <span className="font-semibold text-ink">
                                                                    {item.quantity}x
                                                                </span>{' '}
                                                                {item.product_name}
                                                            </span>
                                                            <span className="shrink-0 font-medium tabular-nums text-ink">
                                                                {rupiah(item.line_total)}
                                                            </span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>

                                            <div className="mt-4 space-y-1.5 border-t border-line pt-3 text-xs">
                                                <div className="flex items-center justify-between text-muted">
                                                    <span>Subtotal produk</span>
                                                    <span className="tabular-nums text-ink-soft">
                                                        {rupiah(order.subtotal)}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between text-muted">
                                                    <span>Ongkos kirim</span>
                                                    <span className="tabular-nums text-ink-soft">
                                                        {rupiah(order.delivery_fee)}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between pt-1 text-sm font-bold text-ink">
                                                    <span>Total</span>
                                                    <span className="tabular-nums">
                                                        {rupiah(order.total)}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {order.status !== 'selesai' &&
                                    order.status !== 'dibatalkan' ? (
                                        <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
                                            {order.status === 'baru' ? (
                                                <button
                                                    type="button"
                                                    disabled={isUpdating}
                                                    onClick={() =>
                                                        handleStatusChange(order.id, 'diproses')
                                                    }
                                                    className="btn btn-primary btn-sm min-h-11 whitespace-nowrap"
                                                >
                                                    <Clock className="h-4 w-4" />
                                                    Proses pesanan
                                                </button>
                                            ) : null}

                                            {order.status === 'diproses' ? (
                                                <button
                                                    type="button"
                                                    disabled={isUpdating}
                                                    onClick={() =>
                                                        handleStatusChange(order.id, 'siap')
                                                    }
                                                    className="btn btn-dark btn-sm min-h-11 whitespace-nowrap"
                                                >
                                                    <PackageCheck className="h-4 w-4" />
                                                    Tandai siap
                                                </button>
                                            ) : null}

                                            {order.status === 'siap' ? (
                                                <button
                                                    type="button"
                                                    disabled={isUpdating}
                                                    onClick={() =>
                                                        handleStatusChange(order.id, 'selesai')
                                                    }
                                                    className="btn btn-primary btn-sm min-h-11 whitespace-nowrap"
                                                >
                                                    <CheckCircle2 className="h-4 w-4" />
                                                    Selesaikan pesanan
                                                </button>
                                            ) : null}

                                            <button
                                                type="button"
                                                disabled={isUpdating}
                                                onClick={() =>
                                                    handleStatusChange(order.id, 'dibatalkan')
                                                }
                                                className="btn btn-outline btn-sm min-h-11 whitespace-nowrap text-red-700 hover:border-red-300"
                                            >
                                                <XCircle className="h-4 w-4" />
                                                Batalkan
                                            </button>
                                        </div>
                                    ) : null}
                                </article>
                            );
                        })}
                    </div>

                    {links.length > 3 ? (
                        <nav
                            className="mt-7 flex flex-wrap items-center justify-center gap-1.5"
                            aria-label="Navigasi halaman pesanan"
                        >
                            {links.map((link, idx) =>
                                link.url ? (
                                    <Link
                                        key={`${idx}-${link.label}`}
                                        href={link.url}
                                        preserveScroll
                                        className={`inline-flex min-h-11 items-center rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                                            link.active
                                                ? 'border-ink bg-ink text-white'
                                                : 'border-line bg-white text-ink-soft hover:border-ink/30'
                                        }`}
                                    >
                                        <span
                                            dangerouslySetInnerHTML={{
                                                __html: link.label,
                                            }}
                                        />
                                    </Link>
                                ) : (
                                    <span
                                        key={`${idx}-${link.label}`}
                                        className="inline-flex min-h-11 items-center rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs text-muted opacity-60"
                                        dangerouslySetInnerHTML={{
                                            __html: link.label,
                                        }}
                                    />
                                ),
                            )}
                        </nav>
                    ) : null}
                </>
            )}
        </DashboardLayout>
    );
}
