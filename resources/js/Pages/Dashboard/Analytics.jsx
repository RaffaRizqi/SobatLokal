import { useEffect, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowRight,
    BarChart3,
    Calculator,
    CreditCard,
    Eye,
    MessageCircle,
    Navigation,
    ShoppingBag,
    Store,
    TrendingUp,
    Truck,
    Users,
    Wallet,
} from 'lucide-react';
import DashboardLayout from '../../Components/DashboardLayout';
import {
    DataEmpty,
    DataField,
    DataFields,
    DataList,
    DataRow,
    DataRowHead,
    DataTable,
    DataTableBody,
    DataTableHead,
} from '../../Components/DataList';
import {
    PAYMENT_CHART_COLORS,
    PaymentDoughnutChart,
    SalesBarChart,
} from '../../Components/SalesChart';
import { rupiah } from '../../lib/format';

const STATUS_ITEMS = [
    { key: 'baru', label: 'Baru masuk', barClass: 'bg-brand' },
    { key: 'diproses', label: 'Sedang diproses', barClass: 'bg-promo' },
    { key: 'siap', label: 'Siap diambil / kirim', barClass: 'bg-ink' },
    { key: 'selesai', label: 'Selesai', barClass: 'bg-ink-soft' },
    { key: 'dibatalkan', label: 'Dibatalkan', barClass: 'bg-line-strong' },
];

const PERIOD_OPTIONS = [7, 14, 30];

export default function Analytics({
    profile = null,
    metrics = {},
    statusBreakdown = {},
    deliveryBreakdown = {},
    topProducts = [],
    days = 14,
    salesChart = [],
    paymentBreakdown = [],
    kasirMonitoring = [],
    recentKasirSales = [],
}) {
    const activeDays = PERIOD_OPTIONS.includes(Number(days)) ? Number(days) : 14;
    const defaultSelectedDate =
        [...salesChart].reverse().find((d) => Number(d.revenue) > 0)?.date ??
        salesChart[salesChart.length - 1]?.date ??
        null;
    const [selectedDate, setSelectedDate] = useState(defaultSelectedDate);

    useEffect(() => {
        const nextDefault =
            [...salesChart].reverse().find((d) => Number(d.revenue) > 0)?.date ??
            salesChart[salesChart.length - 1]?.date ??
            null;
        setSelectedDate(nextDefault);
    }, [days, salesChart.length]);

    const handlePeriodChange = (nextDays) => {
        if (nextDays === activeDays) return;
        router.get(
            '/dashboard/analitik',
            { days: nextDays },
            { preserveScroll: true, preserveState: true },
        );
    };

    const totalChartRevenue = salesChart.reduce((sum, item) => sum + Number(item.revenue ?? 0), 0);
    const totalChartTransactions = salesChart.reduce(
        (sum, item) => sum + Number(item.transactions ?? 0),
        0,
    );
    const selectedDay =
        salesChart.find((item) => item.date === selectedDate) ??
        salesChart[salesChart.length - 1] ??
        null;

    const totalPaymentCount = paymentBreakdown.reduce(
        (sum, item) => sum + Number(item.count ?? 0),
        0,
    );
    const totalPaymentRevenue = paymentBreakdown.reduce(
        (sum, item) => sum + Number(item.total ?? 0),
        0,
    );

    const viewsCount = Number(metrics.views_count ?? 0);
    const waClicks = Number(metrics.wa_clicks ?? 0);
    const mapsClicks = Number(metrics.maps_clicks ?? 0);
    const totalOrders = Number(metrics.total_orders ?? 0);
    const completedRevenue = Number(metrics.completed_revenue ?? 0);

    const waRate = viewsCount > 0 ? Math.round((waClicks / viewsCount) * 100) : 0;

    const takeawayCount = Number(deliveryBreakdown.takeaway ?? 0);
    const ojolCount = Number(deliveryBreakdown.ojol ?? 0);
    const deliveryTotal = takeawayCount + ojolCount;
    const takeawayPct = deliveryTotal > 0 ? Math.round((takeawayCount / deliveryTotal) * 100) : 0;
    const ojolPct = deliveryTotal > 0 ? Math.round((ojolCount / deliveryTotal) * 100) : 0;

    const maxStatusCount = Math.max(
        1,
        ...STATUS_ITEMS.map((item) => Number(statusBreakdown[item.key] ?? 0)),
    );

    return (
        <DashboardLayout pageTitle="Analitik toko" profile={profile}>
            <Head title="Analitik toko" />

            <div className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="eyebrow">Analitik toko</p>
                    <h1 className="mt-1.5 font-display text-2xl font-extrabold tracking-[-0.035em] text-ink sm:text-3xl">
                        Performa etalase &amp; kasir
                    </h1>
                    <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted">
                        Pantau kunjungan etalase, interaksi WhatsApp, omzet pesanan web, dan
                        ringkasan transaksi kasir dalam satu layar.
                    </p>
                </div>

                <Link
                    href="/dashboard/pesanan"
                    className="btn btn-outline min-h-[44px] shrink-0 self-start sm:self-auto"
                >
                    Kelola pesanan
                    <ArrowRight className="h-4 w-4" />
                </Link>
            </div>

            {/* KPI ringkas */}
            <div className="mt-5 grid grid-cols-2 gap-3 sm:mt-6 sm:grid-cols-2 sm:gap-3.5 xl:grid-cols-5">
                <div className="col-span-2 rounded-xl border border-line bg-white p-4 sm:col-span-2 sm:p-5 xl:col-span-1">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                            Omzet selesai
                        </span>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                            <Wallet className="h-4 w-4" />
                        </span>
                    </div>
                    <p className="mt-3 font-display text-2xl font-extrabold tracking-tight tabular-nums text-ink">
                        {rupiah(completedRevenue)}
                    </p>
                    <p className="mt-1 text-xs text-muted">Pesanan web berstatus selesai</p>
                </div>

                <div className="rounded-xl border border-line bg-white p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                            Pesanan web
                        </span>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-canvas text-ink-soft">
                            <ShoppingBag className="h-4 w-4" />
                        </span>
                    </div>
                    <p className="mt-3 font-display text-2xl font-extrabold tracking-tight tabular-nums text-ink">
                        {totalOrders.toLocaleString('id-ID')}
                    </p>
                    <p className="mt-1 text-xs text-muted">Total pesanan masuk</p>
                </div>

                <div className="rounded-xl border border-line bg-white p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                            Etalase dilihat
                        </span>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-canvas text-ink-soft">
                            <Eye className="h-4 w-4" />
                        </span>
                    </div>
                    <p className="mt-3 font-display text-2xl font-extrabold tracking-tight tabular-nums text-ink">
                        {viewsCount.toLocaleString('id-ID')}
                    </p>
                    <p className="mt-1 text-xs text-muted">Kunjungan halaman toko</p>
                </div>

                <div className="rounded-xl border border-line bg-white p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                            Klik WhatsApp
                        </span>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-canvas text-ink-soft">
                            <MessageCircle className="h-4 w-4" />
                        </span>
                    </div>
                    <p className="mt-3 font-display text-2xl font-extrabold tracking-tight tabular-nums text-ink">
                        {waClicks.toLocaleString('id-ID')}
                    </p>
                    <p className="mt-1 text-xs text-muted tabular-nums">
                        {viewsCount > 0 ? `${waRate}% dari pengunjung` : 'Belum ada kunjungan'}
                    </p>
                </div>

                <div className="rounded-xl border border-line bg-white p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                            Klik rute Maps
                        </span>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-canvas text-ink-soft">
                            <Navigation className="h-4 w-4" />
                        </span>
                    </div>
                    <p className="mt-3 font-display text-2xl font-extrabold tracking-tight tabular-nums text-ink">
                        {mapsClicks.toLocaleString('id-ID')}
                    </p>
                    <p className="mt-1 text-xs text-muted">Pembeli mencari lokasi</p>
                </div>
            </div>

            {/* Grafik Penjualan POS */}
            <section
                className="mt-6 rounded-xl border border-line bg-white p-5 sm:p-6"
                aria-label="Grafik Penjualan POS"
            >
                <div className="flex flex-col gap-4 border-b border-line pb-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <BarChart3 className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                            <h2 className="font-display text-base font-bold text-ink sm:text-lg">
                                Grafik Penjualan POS
                            </h2>
                        </div>
                        <p className="mt-1 text-xs text-muted">
                            Total {activeDays} hari terakhir:{' '}
                            <span className="font-semibold tabular-nums text-ink">
                                {rupiah(totalChartRevenue)}
                            </span>{' '}
                            dari{' '}
                            <span className="font-semibold tabular-nums text-ink">
                                {totalChartTransactions.toLocaleString('id-ID')} transaksi
                            </span>
                            .
                        </p>
                    </div>

                    <div
                        className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg border border-line bg-canvas p-1 sm:self-auto"
                        role="group"
                        aria-label="Rentang hari grafik POS"
                    >
                        {PERIOD_OPTIONS.map((period) => {
                            const isActive = period === activeDays;
                            return (
                                <button
                                    key={period}
                                    type="button"
                                    onClick={() => handlePeriodChange(period)}
                                    aria-pressed={isActive}
                                    className={`min-h-[44px] whitespace-nowrap rounded-md px-3.5 text-xs font-semibold transition-colors active:scale-[0.98] ${
                                        isActive
                                            ? 'bg-ink text-white'
                                            : 'text-ink-soft hover:bg-white hover:text-ink'
                                    }`}
                                >
                                    {period} Hari
                                </button>
                            );
                        })}
                    </div>
                </div>

                {salesChart.length === 0 ? (
                    <div className="mt-5 rounded-lg border border-dashed border-line-strong bg-canvas/50 px-5 py-10 text-center">
                        <p className="font-display text-sm font-bold text-ink">
                            Belum ada data penjualan POS
                        </p>
                        <p className="mt-1 text-xs text-muted">
                            Mulai catat transaksi di Kasir untuk melihat tren penjualan harian.
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="mt-5 w-full">
                            <SalesBarChart
                                data={salesChart}
                                days={activeDays}
                                selectedDate={selectedDate}
                                onSelectDate={setSelectedDate}
                            />
                        </div>

                        {selectedDay ? (
                            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                                        Detail tanggal terpilih
                                    </p>
                                    <p className="mt-0.5 font-display text-sm font-bold text-ink">
                                        {selectedDay.label} ({selectedDay.date})
                                    </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-6">
                                    <div>
                                        <p className="text-[11px] text-muted">Transaksi</p>
                                        <p className="font-display text-base font-bold tabular-nums text-ink">
                                            {Number(selectedDay.transactions ?? 0).toLocaleString(
                                                'id-ID',
                                            )}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[11px] text-muted">Pendapatan POS</p>
                                        <p className="font-display text-base font-bold tabular-nums text-brand">
                                            {rupiah(selectedDay.revenue ?? 0)}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ) : null}
                    </>
                )}
            </section>

            {/* Metode Bayar POS & Produk Terlaris POS */}
            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
                <section className="rounded-xl border border-line bg-white p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-3 border-b border-line pb-4">
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <CreditCard
                                    className="h-4 w-4 shrink-0 text-brand"
                                    aria-hidden="true"
                                />
                                <h2 className="font-display text-base font-bold text-ink sm:text-lg">
                                    Metode Bayar
                                </h2>
                            </div>
                            <p className="mt-1 text-xs text-muted">
                                Sebaran pembayaran kasir dalam {activeDays} hari terakhir.
                            </p>
                        </div>
                        <span className="shrink-0 whitespace-nowrap rounded-md border border-line bg-canvas px-2.5 py-1 text-xs font-semibold tabular-nums text-ink-soft">
                            {totalPaymentCount.toLocaleString('id-ID')} transaksi
                        </span>
                    </div>

                    {paymentBreakdown.length === 0 || totalPaymentCount === 0 ? (
                        <div className="mt-5 rounded-lg border border-dashed border-line-strong bg-canvas/50 px-5 py-8 text-center">
                            <p className="font-display text-sm font-bold text-ink">
                                Belum ada transaksi POS
                            </p>
                            <p className="mt-1 text-xs text-muted">
                                Rincian tunai, QRIS, transfer, dan e-wallet akan muncul di sini.
                            </p>
                        </div>
                    ) : (
                        <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row sm:items-center">
                            <PaymentDoughnutChart data={paymentBreakdown} />

                            <div className="w-full min-w-0 flex-1 divide-y divide-line">
                                {paymentBreakdown.map((item, idx) => {
                                    const total = Number(item.total ?? 0);
                                    const count = Number(item.count ?? 0);
                                    const pct =
                                        totalPaymentRevenue > 0
                                            ? Math.round((total / totalPaymentRevenue) * 100)
                                            : 0;
                                    const swatchColor =
                                        PAYMENT_CHART_COLORS[idx % PAYMENT_CHART_COLORS.length];

                                    return (
                                        <div
                                            key={item.method}
                                            className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                                        >
                                            <div className="flex min-w-0 items-center gap-2.5">
                                                <span
                                                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                                                    style={{ backgroundColor: swatchColor }}
                                                    aria-hidden="true"
                                                />
                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-semibold text-ink">
                                                        {item.label}
                                                    </p>
                                                    <p className="text-xs text-muted tabular-nums">
                                                        {count.toLocaleString('id-ID')}x · {pct}%
                                                    </p>
                                                </div>
                                            </div>
                                            <span className="shrink-0 font-display text-sm font-bold tabular-nums text-ink">
                                                {rupiah(total)}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </section>

                <section className="rounded-xl border border-line bg-white p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <TrendingUp
                                    className="h-4 w-4 shrink-0 text-brand"
                                    aria-hidden="true"
                                />
                                <h2 className="font-display text-base font-bold text-ink sm:text-lg">
                                    Produk Terlaris POS
                                </h2>
                            </div>
                            <p className="mt-1 text-xs text-muted">
                                Produk dengan penjualan kasir terbanyak ({activeDays} hari terakhir).
                            </p>
                        </div>
                        <Link
                            href="/dashboard/produk"
                            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-dark"
                        >
                            Lihat katalog
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>

                    {topProducts.length === 0 ? (
                        <div className="mt-5 rounded-lg border border-dashed border-line-strong bg-canvas/50 px-5 py-8 text-center">
                            <p className="font-display text-sm font-bold text-ink">
                                Belum ada data produk terjual
                            </p>
                            <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted">
                                Begitu ada transaksi di Kasir, produk terlaris akan tampil di sini.
                            </p>
                        </div>
                    ) : (
                        <div className="mt-4 divide-y divide-line">
                            {topProducts.map((item, idx) => (
                                <div
                                    key={`${item.product_id ?? 'deleted'}-${item.product_name}-${idx}`}
                                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <span
                                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-bold tabular-nums ${
                                                idx === 0
                                                    ? 'bg-brand-soft text-brand'
                                                    : 'bg-canvas text-ink-soft'
                                            }`}
                                        >
                                            {idx + 1}
                                        </span>
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold text-ink">
                                                {item.product_name}
                                            </p>
                                            <p className="text-xs text-muted tabular-nums">
                                                Terjual{' '}
                                                {Number(item.total_qty ?? 0).toLocaleString('id-ID')}{' '}
                                                pcs
                                            </p>
                                        </div>
                                    </div>
                                    <div className="shrink-0 text-right">
                                        <p className="font-display text-sm font-bold tabular-nums text-ink">
                                            {rupiah(item.total_revenue ?? 0)}
                                        </p>
                                        <p className="text-[11px] text-muted">Total nilai</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>

            {/* Monitoring Kasir */}
            <section className="mt-6" aria-label="Monitoring Kasir">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <Users className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                            <h2 className="font-display text-base font-bold text-ink sm:text-lg">
                                Monitoring Kasir
                            </h2>
                        </div>
                        <p className="mt-0.5 text-xs text-muted">
                            Ringkasan transaksi POS per akun pemilik &amp; kasir dalam {activeDays}{' '}
                            hari terakhir.
                        </p>
                    </div>
                    <Link
                        href="/dashboard/pengaturan#akun-kasir"
                        className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-dark"
                    >
                        Kelola akun kasir
                        <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                </div>

                {kasirMonitoring.length === 0 ? (
                    <DataEmpty>Belum ada data kasir untuk periode ini.</DataEmpty>
                ) : (
                    <>
                        <DataList>
                            {kasirMonitoring.map((person) => (
                                <DataRow key={person.id}>
                                    <DataRowHead>
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold text-ink">
                                                {person.name}
                                            </p>
                                            <p className="truncate text-xs text-muted">
                                                {person.email}
                                            </p>
                                        </div>
                                        <span
                                            className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                                                person.role === 'umkm'
                                                    ? 'bg-brand-soft text-brand'
                                                    : 'bg-canvas text-ink-soft'
                                            }`}
                                        >
                                            {person.role === 'umkm' ? 'Pemilik' : 'Kasir'}
                                        </span>
                                    </DataRowHead>
                                    <DataFields>
                                        <DataField label="Transaksi">
                                            <span className="font-semibold tabular-nums text-ink">
                                                {Number(
                                                    person.transactions_count ?? 0,
                                                ).toLocaleString('id-ID')}
                                            </span>
                                        </DataField>
                                        <DataField label="Total Omzet">
                                            <span className="font-semibold tabular-nums text-ink">
                                                {rupiah(person.total_revenue ?? 0)}
                                            </span>
                                        </DataField>
                                        <DataField label="Terakhir Aktif">
                                            {person.last_sale_label ?? 'Belum ada transaksi'}
                                        </DataField>
                                    </DataFields>
                                </DataRow>
                            ))}
                        </DataList>

                        <DataTable label="Monitoring Kasir">
                            <DataTableHead>
                                <tr>
                                    <th className="px-4 py-3">Akun</th>
                                    <th className="px-4 py-3">Peran</th>
                                    <th className="px-4 py-3 text-right">Transaksi</th>
                                    <th className="px-4 py-3 text-right">Total Omzet</th>
                                    <th className="px-4 py-3">Terakhir Aktif</th>
                                </tr>
                            </DataTableHead>
                            <DataTableBody>
                                {kasirMonitoring.map((person) => (
                                    <tr key={person.id}>
                                        <td className="px-4 py-3.5">
                                            <p className="font-semibold text-ink">{person.name}</p>
                                            <p className="text-xs text-muted">{person.email}</p>
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <span
                                                className={`inline-flex rounded-md px-2.5 py-0.5 text-xs font-semibold ${
                                                    person.role === 'umkm'
                                                        ? 'bg-brand-soft text-brand'
                                                        : 'bg-canvas text-ink-soft'
                                                }`}
                                            >
                                                {person.role === 'umkm' ? 'Pemilik' : 'Kasir'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-ink">
                                            {Number(person.transactions_count ?? 0).toLocaleString(
                                                'id-ID',
                                            )}
                                        </td>
                                        <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-ink">
                                            {rupiah(person.total_revenue ?? 0)}
                                        </td>
                                        <td className="px-4 py-3.5 text-xs text-muted">
                                            {person.last_sale_label ?? 'Belum ada transaksi'}
                                        </td>
                                    </tr>
                                ))}
                            </DataTableBody>
                        </DataTable>
                    </>
                )}
            </section>

            {recentKasirSales.length > 0 ? (
                <section className="mt-6" aria-label="Transaksi Kasir Terbaru">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <Calculator
                                    className="h-4 w-4 shrink-0 text-brand"
                                    aria-hidden="true"
                                />
                                <h2 className="font-display text-base font-bold text-ink sm:text-lg">
                                    Transaksi Kasir Terbaru
                                </h2>
                            </div>
                            <p className="mt-0.5 text-xs text-muted">
                                10 transaksi POS terakhir beserta petugas kasirnya.
                            </p>
                        </div>
                        <Link
                            href="/kasir"
                            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-dark"
                        >
                            Buka kasir
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>

                    <DataList>
                        {recentKasirSales.map((sale) => (
                            <DataRow key={sale.id}>
                                <DataRowHead>
                                    <div className="min-w-0">
                                        <p className="truncate font-display text-sm font-bold text-ink">
                                            {sale.sale_code}
                                        </p>
                                        <p className="truncate text-xs text-muted">
                                            {sale.cashier_name} · {sale.sold_at_label}
                                        </p>
                                    </div>
                                    <span className="shrink-0 font-display text-sm font-bold tabular-nums text-ink">
                                        {rupiah(sale.total ?? 0)}
                                    </span>
                                </DataRowHead>
                                <DataFields>
                                    <DataField label="Metode">{sale.payment_label}</DataField>
                                    <DataField label="Item">
                                        <span className="tabular-nums">
                                            {Number(sale.items_count ?? 0)} item
                                        </span>
                                    </DataField>
                                </DataFields>
                            </DataRow>
                        ))}
                    </DataList>

                    <DataTable label="Transaksi Kasir Terbaru">
                        <DataTableHead>
                            <tr>
                                <th className="px-4 py-3">Kode</th>
                                <th className="px-4 py-3">Kasir</th>
                                <th className="px-4 py-3">Metode</th>
                                <th className="px-4 py-3 text-right">Item</th>
                                <th className="px-4 py-3 text-right">Total</th>
                                <th className="px-4 py-3">Waktu</th>
                            </tr>
                        </DataTableHead>
                        <DataTableBody>
                            {recentKasirSales.map((sale) => (
                                <tr key={sale.id}>
                                    <td className="px-4 py-3 font-display font-bold text-ink">
                                        {sale.sale_code}
                                    </td>
                                    <td className="px-4 py-3 text-ink-soft">
                                        {sale.cashier_name}
                                    </td>
                                    <td className="px-4 py-3 text-ink-soft">
                                        {sale.payment_label}
                                    </td>
                                    <td className="px-4 py-3 text-right tabular-nums text-ink-soft">
                                        {Number(sale.items_count ?? 0)}
                                    </td>
                                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-ink">
                                        {rupiah(sale.total ?? 0)}
                                    </td>
                                    <td className="px-4 py-3 text-xs text-muted">
                                        {sale.sold_at_label}
                                    </td>
                                </tr>
                            ))}
                        </DataTableBody>
                    </DataTable>
                </section>
            ) : null}

            {/* Breakdown status & metode pengiriman */}
            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
                <section className="rounded-xl border border-line bg-white p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-3 border-b border-line pb-4">
                        <div className="min-w-0">
                            <h2 className="font-display text-base font-bold text-ink sm:text-lg">
                                Status pesanan
                            </h2>
                            <p className="mt-1 text-xs text-muted">
                                Sebaran pesanan web berdasarkan tahap prosesnya.
                            </p>
                        </div>
                        <span className="shrink-0 whitespace-nowrap rounded-md border border-line bg-canvas px-2.5 py-1 text-xs font-semibold tabular-nums text-ink-soft">
                            {totalOrders.toLocaleString('id-ID')} total
                        </span>
                    </div>

                    <div className="mt-5 space-y-4">
                        {STATUS_ITEMS.map((item) => {
                            const count = Number(statusBreakdown[item.key] ?? 0);
                            const widthPct =
                                totalOrders > 0 ? Math.round((count / maxStatusCount) * 100) : 0;

                            return (
                                <div key={item.key}>
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="font-medium text-ink-soft">
                                            {item.label}
                                        </span>
                                        <span className="font-display font-bold tabular-nums text-ink">
                                            {count.toLocaleString('id-ID')}
                                        </span>
                                    </div>
                                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-canvas">
                                        <div
                                            className={`h-full rounded-full transition-all ${item.barClass}`}
                                            style={{ width: `${widthPct}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>

                <section className="flex flex-col justify-between rounded-xl border border-line bg-white p-5 sm:p-6">
                    <div>
                        <div className="border-b border-line pb-4">
                            <h2 className="font-display text-base font-bold text-ink sm:text-lg">
                                Metode pengambilan
                            </h2>
                            <p className="mt-1 text-xs text-muted">
                                Perbandingan pembeli yang ambil langsung atau pesan antar ojol.
                            </p>
                        </div>

                        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="rounded-lg border border-line bg-canvas/50 p-4">
                                <div className="flex items-center gap-2 text-xs font-semibold text-ink-soft">
                                    <Store className="h-4 w-4 text-brand" />
                                    Ambil sendiri
                                </div>
                                <p className="mt-3 font-display text-2xl font-extrabold tabular-nums text-ink">
                                    {takeawayCount.toLocaleString('id-ID')}
                                </p>
                                <p className="mt-0.5 text-xs text-muted tabular-nums">
                                    {takeawayPct}% dari total pesanan
                                </p>
                            </div>

                            <div className="rounded-lg border border-line bg-canvas/50 p-4">
                                <div className="flex items-center gap-2 text-xs font-semibold text-ink-soft">
                                    <Truck className="h-4 w-4 text-promo" />
                                    Antar ojol
                                </div>
                                <p className="mt-3 font-display text-2xl font-extrabold tabular-nums text-ink">
                                    {ojolCount.toLocaleString('id-ID')}
                                </p>
                                <p className="mt-0.5 text-xs text-muted tabular-nums">
                                    {ojolPct}% dari total pesanan
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="mt-5">
                        <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-canvas">
                            {deliveryTotal > 0 ? (
                                <>
                                    <div
                                        className="h-full bg-brand transition-all"
                                        style={{ width: `${takeawayPct}%` }}
                                        title={`Ambil sendiri ${takeawayPct}%`}
                                    />
                                    <div
                                        className="h-full bg-promo transition-all"
                                        style={{ width: `${ojolPct}%` }}
                                        title={`Antar ojol ${ojolPct}%`}
                                    />
                                </>
                            ) : null}
                        </div>
                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted tabular-nums">
                            <span className="flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-full bg-brand" />
                                Ambil sendiri ({takeawayPct}%)
                            </span>
                            <span className="flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-full bg-promo" />
                                Antar ojol ({ojolPct}%)
                            </span>
                        </div>
                    </div>
                </section>
            </div>
        </DashboardLayout>
    );
}
