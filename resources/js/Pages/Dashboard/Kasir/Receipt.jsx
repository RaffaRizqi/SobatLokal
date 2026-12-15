import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, Printer, Receipt } from 'lucide-react';
import DashboardLayout from '../../../Components/DashboardLayout';
import { rupiah } from '../../../lib/format';

export default function KasirReceipt({ profile, sale }) {
    return (
        <DashboardLayout pageTitle="Struk" profile={profile}>
            <Head title={`Struk ${sale.sale_code}`} />

            <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
                <div>
                    <p className="eyebrow">Transaksi tersimpan</p>
                    <h1 className="mt-1 flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight">
                        <CheckCircle2 className="h-6 w-6 text-emerald-600" aria-hidden="true" />
                        Struk {sale.sale_code}
                    </h1>
                    <p className="mt-1 text-sm text-muted">
                        {sale.sold_at_label}
                        {sale.cashier_name ? ` · kasir ${sale.cashier_name}` : ''}
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => window.print()}
                        className="btn btn-primary min-h-11"
                    >
                        <Printer className="h-4 w-4" />
                        Cetak
                    </button>
                    <Link href="/dashboard/kasir" className="btn btn-outline min-h-11">
                        <ArrowLeft className="h-4 w-4" />
                        Transaksi baru
                    </Link>
                </div>
            </div>

            <article
                aria-label="Struk transaksi"
                className="mx-auto mt-4 max-w-md rounded-2xl border border-line bg-white p-5 print:mt-0 print:max-w-none print:rounded-none print:border-0 print:p-0"
            >
                <header className="border-b border-dashed border-line pb-3 text-center">
                    <div className="flex items-center justify-center gap-2">
                        {profile.logo_url ? (
                            <img
                                src={profile.logo_url}
                                alt=""
                                aria-hidden="true"
                                className="h-8 w-8 rounded-lg object-cover"
                            />
                        ) : (
                            <Receipt className="h-5 w-5 text-muted" aria-hidden="true" />
                        )}
                        <p className="font-display text-base font-extrabold">{profile.shop_name}</p>
                    </div>
                    {profile.address ? (
                        <p className="mt-1 text-[11px] leading-relaxed text-muted">
                            {profile.address}
                        </p>
                    ) : null}
                    {profile.wa_number ? (
                        <p className="text-[11px] text-muted">WA {profile.wa_number}</p>
                    ) : null}
                </header>

                <div className="mt-3 flex items-start justify-between gap-2 text-[11px] text-muted">
                    <span className="font-semibold text-ink">{sale.sale_code}</span>
                    <span className="tabular-nums">{sale.sold_at_label}</span>
                </div>

                <ul className="mt-3 divide-y divide-line border-y border-line py-1">
                    {(sale.items ?? []).map((item) => (
                        <li key={item.id} className="py-2">
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="text-sm font-medium text-ink">{item.product_name}</p>
                                    <p className="text-[11px] text-muted tabular-nums">
                                        {item.quantity} × {rupiah(item.unit_price)}
                                    </p>
                                </div>
                                <p className="shrink-0 text-sm font-semibold tabular-nums">
                                    {rupiah(item.line_total)}
                                </p>
                            </div>
                        </li>
                    ))}
                </ul>

                <dl className="mt-3 space-y-1.5 text-sm">
                    <div className="flex items-center justify-between gap-2">
                        <dt className="text-muted">Subtotal</dt>
                        <dd className="tabular-nums">{rupiah(sale.subtotal)}</dd>
                    </div>
                    {sale.discount > 0 ? (
                        <div className="flex items-center justify-between gap-2">
                            <dt className="text-muted">Diskon</dt>
                            <dd className="tabular-nums">-{rupiah(sale.discount)}</dd>
                        </div>
                    ) : null}
                    <div className="flex items-center justify-between gap-2 border-t border-line pt-2">
                        <dt className="font-semibold text-ink">Total</dt>
                        <dd className="font-display text-lg font-extrabold tabular-nums">
                            {rupiah(sale.total)}
                        </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                        <dt className="text-muted">Metode</dt>
                        <dd>{sale.payment_label}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                        <dt className="text-muted">Dibayar</dt>
                        <dd className="tabular-nums">{rupiah(sale.paid_amount)}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                        <dt className="text-muted">Kembalian</dt>
                        <dd className="tabular-nums">{rupiah(sale.change_amount)}</dd>
                    </div>
                </dl>

                {sale.customer_name ? (
                    <p className="mt-2 text-[11px] text-muted">Pembeli: {sale.customer_name}</p>
                ) : null}
                {sale.note ? (
                    <p className="mt-1 text-[11px] text-muted">Catatan: {sale.note}</p>
                ) : null}

                <footer className="mt-4 border-t border-dashed border-line pt-3 text-center">
                    <p className="text-sm font-semibold text-ink">Terima kasih</p>
                    <p className="mt-0.5 text-[11px] text-muted">
                        Simpan struk ini sebagai bukti pembayaran.
                    </p>
                </footer>
            </article>
        </DashboardLayout>
    );
}
