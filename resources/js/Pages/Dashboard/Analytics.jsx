import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    Eye,
    MessageCircle,
    Navigation,
    ShoppingBag,
    Store,
    TrendingUp,
    Truck,
    Wallet,
} from 'lucide-react';
import DashboardLayout from '../../Components/DashboardLayout';
import { rupiah } from '../../lib/format';

const STATUS_ITEMS = [
    { key: 'baru', label: 'Baru masuk', barClass: 'bg-brand' },
    { key: 'diproses', label: 'Sedang diproses', barClass: 'bg-promo' },
    { key: 'siap', label: 'Siap diambil / kirim', barClass: 'bg-ink' },
    { key: 'selesai', label: 'Selesai', barClass: 'bg-ink-soft' },
    { key: 'dibatalkan', label: 'Dibatalkan', barClass: 'bg-line-strong' },
];

export default function Analytics({
    profile = null,
    metrics = {},
    statusBreakdown = {},
    deliveryBreakdown = {},
    topProducts = [],
}) {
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

            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="eyebrow">Analitik toko</p>
                    <h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.035em]">
                        Performa etalase
                    </h1>
                    <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
                        Pantau seberapa sering pembeli melihat etalase, menghubungi WhatsApp, dan
                        menyelesaikan pesanan web.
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
            <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
                <div className="rounded-2xl border border-line bg-white p-5 sm:col-span-2 xl:col-span-1">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                            Omzet selesai
                        </span>
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
                            <Wallet className="h-4 w-4" />
                        </span>
                    </div>
                    <p className="mt-3 font-display text-2xl font-extrabold tracking-tight tabular-nums text-ink">
                        {rupiah(completedRevenue)}
                    </p>
                    <p className="mt-1 text-xs text-muted">Dari pesanan berstatus selesai</p>
                </div>

                <div className="rounded-2xl border border-line bg-white p-5">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                            Pesanan web
                        </span>
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-canvas text-ink-soft">
                            <ShoppingBag className="h-4 w-4" />
                        </span>
                    </div>
                    <p className="mt-3 font-display text-2xl font-extrabold tabular-nums text-ink">
                        {totalOrders.toLocaleString('id-ID')}
                    </p>
                    <p className="mt-1 text-xs text-muted">Total pesanan masuk</p>
                </div>

                <div className="rounded-2xl border border-line bg-white p-5">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                            Etalase dilihat
                        </span>
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-canvas text-ink-soft">
                            <Eye className="h-4 w-4" />
                        </span>
                    </div>
                    <p className="mt-3 font-display text-2xl font-extrabold tabular-nums text-ink">
                        {viewsCount.toLocaleString('id-ID')}
                    </p>
                    <p className="mt-1 text-xs text-muted">Kunjungan halaman toko</p>
                </div>

                <div className="rounded-2xl border border-line bg-white p-5">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                            Klik WhatsApp
                        </span>
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-canvas text-ink-soft">
                            <MessageCircle className="h-4 w-4" />
                        </span>
                    </div>
                    <p className="mt-3 font-display text-2xl font-extrabold tabular-nums text-ink">
                        {waClicks.toLocaleString('id-ID')}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                        {viewsCount > 0 ? `${waRate}% dari pengunjung` : 'Belum ada kunjungan'}
                    </p>
                </div>

                <div className="rounded-2xl border border-line bg-white p-5">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                            Klik rute Maps
                        </span>
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-canvas text-ink-soft">
                            <Navigation className="h-4 w-4" />
                        </span>
                    </div>
                    <p className="mt-3 font-display text-2xl font-extrabold tabular-nums text-ink">
                        {mapsClicks.toLocaleString('id-ID')}
                    </p>
                    <p className="mt-1 text-xs text-muted">Pembeli mencari lokasi</p>
                </div>
            </div>

            {/* Breakdown status & metode pengiriman */}
            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
                <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <h2 className="font-display text-lg font-bold">Status pesanan</h2>
                            <p className="mt-0.5 text-xs text-muted">
                                Sebaran pesanan web berdasarkan tahap prosesnya.
                            </p>
                        </div>
                        <span className="rounded-full bg-canvas px-3 py-1 text-xs font-semibold tabular-nums text-ink-soft">
                            {totalOrders} total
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
                                            {count}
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

                <section className="flex flex-col justify-between rounded-2xl border border-line bg-white p-5 sm:p-6">
                    <div>
                        <h2 className="font-display text-lg font-bold">Metode pengambilan</h2>
                        <p className="mt-0.5 text-xs text-muted">
                            Perbandingan pembeli yang ambil langsung atau pesan antar ojol.
                        </p>

                        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="rounded-xl border border-line bg-canvas/60 p-4">
                                <div className="flex items-center gap-2 text-xs font-semibold text-ink-soft">
                                    <Store className="h-4 w-4 text-brand" />
                                    Ambil sendiri
                                </div>
                                <p className="mt-3 font-display text-2xl font-extrabold tabular-nums text-ink">
                                    {takeawayCount}
                                </p>
                                <p className="mt-0.5 text-xs text-muted">
                                    {takeawayPct}% dari total pesanan
                                </p>
                            </div>

                            <div className="rounded-xl border border-line bg-canvas/60 p-4">
                                <div className="flex items-center gap-2 text-xs font-semibold text-ink-soft">
                                    <Truck className="h-4 w-4 text-promo" />
                                    Antar ojol
                                </div>
                                <p className="mt-3 font-display text-2xl font-extrabold tabular-nums text-ink">
                                    {ojolCount}
                                </p>
                                <p className="mt-0.5 text-xs text-muted">
                                    {ojolPct}% dari total pesanan
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="mt-5">
                        <div className="flex h-3 w-full overflow-hidden rounded-full bg-canvas">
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
                        <div className="mt-2.5 flex items-center justify-between text-xs text-muted">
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

            {/* Produk terlaris */}
            <section className="mt-6 rounded-2xl border border-line bg-white p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="font-display text-lg font-bold">Produk paling laris</h2>
                        <p className="mt-0.5 text-xs text-muted">
                            Produk dengan jumlah pembelian terbanyak di etalase web (tidak termasuk
                            pesanan dibatalkan).
                        </p>
                    </div>
                    <Link
                        href="/dashboard/produk"
                        className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-dark"
                    >
                        Lihat katalog produk
                        <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                </div>

                {topProducts.length === 0 ? (
                    <div className="mt-5 rounded-xl border border-dashed border-line-strong bg-canvas/50 px-5 py-10 text-center">
                        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white text-muted">
                            <TrendingUp className="h-5 w-5" />
                        </span>
                        <p className="mt-3 font-display text-sm font-bold text-ink">
                            Belum ada data penjualan produk
                        </p>
                        <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted">
                            Begitu ada pesanan masuk dari etalase, produk terlaris akan muncul
                            otomatis di sini.
                        </p>
                    </div>
                ) : (
                    <div className="mt-5 divide-y divide-line">
                        {topProducts.map((item, idx) => (
                            <div
                                key={`${item.product_id ?? 'deleted'}-${item.product_name}-${idx}`}
                                className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                            >
                                <div className="flex min-w-0 items-center gap-3.5">
                                    <span
                                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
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
                                        <p className="text-xs text-muted">
                                            Terjual {Number(item.total_qty).toLocaleString('id-ID')}{' '}
                                            pcs
                                        </p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="font-display text-sm font-bold tabular-nums text-ink">
                                        {rupiah(item.total_revenue)}
                                    </p>
                                    <p className="text-[11px] text-muted">Total nilai</p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </DashboardLayout>
    );
}
