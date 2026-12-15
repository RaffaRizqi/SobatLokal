import { Head } from '@inertiajs/react';
import { CheckCircle2, ExternalLink, Eye, Globe, Palette, Tag, XCircle } from 'lucide-react';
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

export default function DeveloperReports({
    stats = {},
    categoryBreakdown = [],
    themeBreakdown = [],
    topViewedUmkms = [],
    seoEndpoints = [],
}) {
    const formatCount = (value) => Number(value ?? 0).toLocaleString('id-ID');

    const summaryCards = [
        { label: 'Total UMKM', value: stats.total_umkm },
        { label: 'Total Kunjungan', value: stats.total_views },
        { label: 'Total Produk', value: stats.total_products },
        { label: 'Total Ulasan', value: stats.total_reviews },
        { label: 'Total Poster AI', value: stats.total_posters },
        { label: 'Total Pesanan', value: stats.total_orders },
    ];

    return (
        <DeveloperLayout pageTitle="Laporan">
            <Head title="Laporan · Panel Developer" />

            <div>
                <div className="border-b border-line pb-6">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand">
                        Analitik &amp; SEO
                    </p>
                    <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                        Laporan Platform &amp; Kesehatan SEO
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm text-muted">
                        Distribusi kategori usaha, pemakaian tema etalase, UMKM dengan kunjungan
                        tertinggi, dan status endpoint SEO.
                    </p>
                </div>

                {/* KPI Ringkasan */}
                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
                    {summaryCards.map((card) => (
                        <div
                            key={card.label}
                            className="rounded-2xl border border-line bg-white p-4"
                        >
                            <p className="text-xs font-medium text-muted">{card.label}</p>
                            <p className="mt-2 font-display text-2xl font-bold text-ink">
                                {formatCount(card.value)}
                            </p>
                        </div>
                    ))}
                </div>

                {/* Distribusi Kategori & Tema */}
                <div className="mt-6 grid gap-4 lg:grid-cols-2">
                    <section className="rounded-2xl border border-line bg-white p-5">
                        <div className="flex items-center gap-2">
                            <Tag className="h-4 w-4 text-brand" />
                            <h2 className="font-display text-base font-bold text-ink">
                                Sebaran Kategori UMKM
                            </h2>
                        </div>
                        {categoryBreakdown.length === 0 ? (
                            <p className="mt-3 text-sm text-muted">Belum ada data kategori.</p>
                        ) : (
                            <div className="mt-4 space-y-3.5">
                                {categoryBreakdown.map((item) => (
                                    <div key={item.key}>
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-medium text-ink">
                                                {item.label}
                                            </span>
                                            <span className="text-muted">
                                                {formatCount(item.total)} toko ({item.percentage}%)
                                            </span>
                                        </div>
                                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-canvas">
                                            <div
                                                className="h-full rounded-full bg-brand"
                                                style={{
                                                    width: `${Math.max(item.percentage, item.total > 0 ? 6 : 0)}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    <section className="rounded-2xl border border-line bg-white p-5">
                        <div className="flex items-center gap-2">
                            <Palette className="h-4 w-4 text-brand" />
                            <h2 className="font-display text-base font-bold text-ink">
                                Pemakaian Tema Etalase
                            </h2>
                        </div>
                        {themeBreakdown.length === 0 ? (
                            <p className="mt-3 text-sm text-muted">Belum ada data tema.</p>
                        ) : (
                            <div className="mt-4 space-y-3.5">
                                {themeBreakdown.map((item) => (
                                    <div
                                        key={item.key}
                                        className="rounded-xl border border-line bg-canvas/60 p-3"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <div className="flex -space-x-1">
                                                    {(item.swatch ?? []).slice(0, 3).map((hex) => (
                                                        <span
                                                            key={hex}
                                                            className="h-4 w-4 rounded-full border border-line-strong"
                                                            style={{ backgroundColor: hex }}
                                                        />
                                                    ))}
                                                </div>
                                                <span className="text-xs font-semibold text-ink">
                                                    {item.label}
                                                </span>
                                            </div>
                                            <span className="text-xs font-medium text-ink-soft">
                                                {formatCount(item.total)} ({item.percentage}%)
                                            </span>
                                        </div>
                                        {item.desc ? (
                                            <p className="mt-1.5 text-xs text-muted">{item.desc}</p>
                                        ) : null}
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </div>

                {/* Status Endpoint SEO & GEO */}
                <section className="mt-6 rounded-2xl border border-line bg-white p-5">
                    <div className="flex items-center gap-2">
                        <Globe className="h-4 w-4 text-brand" />
                        <h2 className="font-display text-base font-bold text-ink">
                            Status Endpoint SEO &amp; GEO
                        </h2>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                        Memastikan mesin pencari dan asisten AI dapat merayapi direktori serta
                        etalase UMKM.
                    </p>

                    <div className="mt-4 grid gap-3 md:grid-cols-3">
                        {seoEndpoints.map((endpoint) => (
                            <div
                                key={endpoint.path}
                                className="flex flex-col justify-between rounded-xl border border-line bg-canvas/50 p-4"
                            >
                                <div>
                                    <div className="flex items-center justify-between gap-2">
                                        <code className="rounded-lg bg-white px-2 py-1 text-xs font-semibold text-ink">
                                            {endpoint.path}
                                        </code>
                                        {endpoint.available ? (
                                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                                                <CheckCircle2 className="h-3.5 w-3.5" />
                                                <span>Aktif</span>
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 rounded-full border border-brand/20 bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand-dark">
                                                <XCircle className="h-3.5 w-3.5" />
                                                <span>Tidak Ada</span>
                                            </span>
                                        )}
                                    </div>
                                    <p className="mt-2.5 font-display text-sm font-bold text-ink">
                                        {endpoint.label}
                                    </p>
                                    <p className="mt-1 text-xs text-muted">
                                        {endpoint.description}
                                    </p>
                                </div>

                                <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs">
                                    <span className="text-muted">{endpoint.meta}</span>
                                    <a
                                        href={endpoint.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-brand hover:underline"
                                    >
                                        <span>Buka</span>
                                        <ExternalLink className="h-3.5 w-3.5" />
                                    </a>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Top Viewed UMKM */}
                <section className="mt-6">
                    <div className="mb-3 flex items-center gap-2">
                        <Eye className="h-4 w-4 text-brand" />
                        <h2 className="font-display text-base font-bold text-ink">
                            UMKM dengan Kunjungan Tertinggi
                        </h2>
                    </div>

                    {topViewedUmkms.length === 0 ? (
                        <div className="rounded-2xl border border-line bg-white p-8 text-center">
                            <p className="text-sm text-muted">Belum ada data kunjungan UMKM.</p>
                        </div>
                    ) : (
                        <>
                            {/* Tampilan Mobile (daftar baris) */}
                            <DataList>
                                {topViewedUmkms.map((shop, index) => (
                                    <DataRow key={shop.id}>
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand">
                                                    Peringkat #{index + 1}
                                                </p>
                                                <a
                                                    href={shop.storefront_url}
                                                    className="mt-0.5 block truncate font-display text-base font-bold text-ink hover:text-brand"
                                                >
                                                    {shop.shop_name}
                                                </a>
                                                <p className="mt-0.5 text-xs text-muted">
                                                    {shop.category_label} · {shop.city}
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

                                        <DataFields>
                                            <DataField label="Dilihat">
                                                <span className="font-display font-bold text-ink">
                                                    {formatCount(shop.views_count)}
                                                </span>
                                            </DataField>
                                            <DataField label="Produk">
                                                {shop.products_count} produk · {shop.reviews_count} ulasan
                                            </DataField>
                                            <DataField label="Tema">{shop.theme_label}</DataField>
                                        </DataFields>
                                    </DataRow>
                                ))}
                            </DataList>

                            {/* Tampilan Desktop (Tabel) */}
                            <DataTable label="UMKM paling banyak dilihat">
                                    <DataTableHead>
                                            <tr>
                                                <th className="px-5 py-3.5">#</th>
                                                <th className="px-5 py-3.5">Toko UMKM</th>
                                                <th className="px-5 py-3.5">Kota</th>
                                                <th className="px-5 py-3.5">Tema</th>
                                                <th className="px-5 py-3.5">Produk &amp; Ulasan</th>
                                                <th className="px-5 py-3.5">Kunjungan</th>
                                                <th className="px-5 py-3.5 text-right">Etalase</th>
                                            </tr>
                                        </DataTableHead>
                                        <DataTableBody>
                                            {topViewedUmkms.map((shop, index) => (
                                                <tr
                                                    key={shop.id}
                                                    className="transition-colors hover:bg-canvas/60"
                                                >
                                                    <td className="px-5 py-4 font-display font-bold text-muted">
                                                        {index + 1}
                                                    </td>
                                                    <td className="px-5 py-4">
                                                        <p className="font-display font-bold text-ink">
                                                            {shop.shop_name}
                                                        </p>
                                                        <p className="text-xs text-muted">
                                                            {shop.category_label}
                                                        </p>
                                                    </td>
                                                    <td className="px-5 py-4 text-xs text-ink-soft">
                                                        <p className="font-medium text-ink">
                                                            {shop.city}
                                                        </p>
                                                        {shop.province ? (
                                                            <p className="text-muted">
                                                                {shop.province}
                                                            </p>
                                                        ) : null}
                                                    </td>
                                                    <td className="px-5 py-4 text-xs text-ink-soft">
                                                        {shop.theme_label}
                                                    </td>
                                                    <td className="px-5 py-4 text-xs text-ink-soft">
                                                        {shop.products_count} produk ·{' '}
                                                        {shop.reviews_count} ulasan
                                                    </td>
                                                    <td className="px-5 py-4 font-display font-bold text-ink">
                                                        {formatCount(shop.views_count)}
                                                    </td>
                                                    <td className="px-5 py-4 text-right">
                                                        <a
                                                            href={shop.storefront_url}
                                                            className="btn btn-outline min-h-[44px]"
                                                        >
                                                            <ExternalLink className="h-3.5 w-3.5" />
                                                            Lihat
                                                        </a>
                                                    </td>
                                                </tr>
                                            ))}
                                        </DataTableBody>
                            </DataTable>
                        </>
                    )}
                </section>
            </div>
        </DeveloperLayout>
    );
}
