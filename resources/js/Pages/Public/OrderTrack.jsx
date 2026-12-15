import { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Bike,
    CheckCircle2,
    Clock,
    MapPin,
    MessageCircle,
    PackageCheck,
    Receipt,
    Search,
    ShoppingBag,
    Store,
    XCircle,
} from 'lucide-react';
import AppLayout from '../../Components/AppLayout';
import { rupiah } from '../../lib/format';

const STATUS_META = {
    baru: {
        label: 'Pesanan Diterima',
        desc: 'Pesanan sudah masuk dan menunggu konfirmasi penjual.',
        badgeClass: 'bg-amber-100 text-amber-900',
        step: 1,
    },
    diproses: {
        label: 'Sedang Disiapkan',
        desc: 'Penjual sedang menyiapkan pesanan kamu.',
        badgeClass: 'bg-brand-soft text-brand',
        step: 2,
    },
    siap: {
        label: 'Siap Diambil / Dikirim',
        desc: 'Pesanan sudah siap diambil di toko atau diantar ojol.',
        badgeClass: 'bg-ink text-white',
        step: 3,
    },
    selesai: {
        label: 'Selesai',
        desc: 'Pesanan sudah diterima dengan baik.',
        badgeClass: 'bg-zinc-900 text-white',
        step: 4,
    },
    dibatalkan: {
        label: 'Dibatalkan',
        desc: 'Pesanan ini telah dibatalkan.',
        badgeClass: 'bg-red-100 text-red-700',
        step: 0,
    },
};

const TIMELINE_STEPS = [
    { key: 'baru', label: 'Diterima', icon: Clock },
    { key: 'diproses', label: 'Disiapkan', icon: ShoppingBag },
    { key: 'siap', label: 'Siap', icon: PackageCheck },
    { key: 'selesai', label: 'Selesai', icon: CheckCircle2 },
];

export default function OrderTrack({
    order = null,
    recentOrders = [],
    searchCode = '',
    searchPhone = '',
    searched = false,
}) {
    const { auth } = usePage().props;
    const isAuthenticated = Boolean(auth?.user);

    const [code, setCode] = useState(searchCode);
    const [phone, setPhone] = useState(searchPhone);

    const handleSubmit = (event) => {
        event.preventDefault();
        const trimmedCode = code.trim().toUpperCase();
        if (!trimmedCode) return;

        const params = { kode: trimmedCode };
        if (phone.trim()) {
            params.hp = phone.trim();
        }

        router.get('/lacak-pesanan', params, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const statusInfo = order ? STATUS_META[order.status] ?? STATUS_META.baru : null;

    return (
        <AppLayout>
            <Head title="Lacak Pesanan" />

            <section className="section pt-8 md:pt-12">
                <nav
                    aria-label="Breadcrumb"
                    className="flex items-center gap-2 text-[11px] font-medium text-muted"
                >
                    <Link href="/" className="transition-colors hover:text-brand">
                        Beranda
                    </Link>
                    <span aria-hidden="true">/</span>
                    <span className="text-ink">Lacak Pesanan</span>
                </nav>

                <div className="mt-5 max-w-2xl">
                    <p className="eyebrow">
                        <Receipt className="h-3.5 w-3.5 text-brand" />
                        Pantau status langsung
                    </p>
                    <h1 className="mt-2 font-display text-2xl font-extrabold tracking-[-0.03em] text-ink md:text-3xl">
                        Lacak pesanan UMKM kamu
                    </h1>
                    <p className="mt-2 text-sm leading-relaxed text-muted">
                        Masukkan kode pesanan yang muncul setelah checkout di etalase toko.
                        Tambahkan nomor WhatsApp pemesan bila ingin melihat detail alamat
                        pengantaran.
                    </p>
                </div>
            </section>

            <section className="section mt-6">
                <form
                    onSubmit={handleSubmit}
                    className="rounded-[24px] border border-line bg-white p-5 shadow-soft sm:p-6"
                >
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-[1.2fr_1fr_auto] md:items-end">
                        <div>
                            <label htmlFor="kode-pesanan" className="label">
                                Kode Pesanan
                            </label>
                            <input
                                id="kode-pesanan"
                                type="text"
                                value={code}
                                onChange={(event) => setCode(event.target.value)}
                                placeholder="Contoh: SL-20261215-ABCD"
                                required
                                className="field min-h-11 uppercase"
                            />
                        </div>

                        <div>
                            <label htmlFor="hp-pesanan" className="label">
                                Nomor WhatsApp (Opsional)
                            </label>
                            <input
                                id="hp-pesanan"
                                type="tel"
                                value={phone}
                                onChange={(event) => setPhone(event.target.value)}
                                placeholder="081234567890"
                                className="field min-h-11"
                            />
                        </div>

                        <button type="submit" className="btn btn-primary min-h-11 shrink-0">
                            <Search className="h-4 w-4" />
                            Lacak Pesanan
                        </button>
                    </div>
                </form>
            </section>

            <section className="section mt-8 pb-16 md:pb-24">
                {searched && !order ? (
                    <div className="rounded-[24px] border border-dashed border-line-strong bg-white px-6 py-14 text-center">
                        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-soft text-brand">
                            <Search className="h-6 w-6" />
                        </span>
                        <h2 className="mt-5 font-display text-xl font-bold text-ink">
                            Pesanan tidak ditemukan
                        </h2>
                        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
                            Kode <strong className="text-ink">{searchCode}</strong> belum tercatat.
                            Periksa kembali huruf dan angka pada kode pesanan kamu.
                        </p>
                    </div>
                ) : null}

                {order ? (
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.5fr_1fr]">
                        <div className="space-y-6">
                            <div className="rounded-[24px] border border-line bg-white p-5 shadow-soft sm:p-6">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <p className="text-xs font-medium text-muted">
                                            Kode Pesanan
                                        </p>
                                        <h2 className="mt-1 font-display text-xl font-extrabold tracking-tight text-ink">
                                            {order.order_code}
                                        </h2>
                                        {order.created_label ? (
                                            <p className="mt-1 text-xs text-muted">
                                                Dibuat pada {order.created_label}
                                            </p>
                                        ) : null}
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas px-3 py-1 text-xs font-semibold text-ink">
                                            {order.delivery_type === 'ojol' ? (
                                                <>
                                                    <Bike className="h-3.5 w-3.5 text-brand" />
                                                    Antar Ojol
                                                </>
                                            ) : (
                                                <>
                                                    <ShoppingBag className="h-3.5 w-3.5 text-brand" />
                                                    Take Away
                                                </>
                                            )}
                                        </span>
                                        <span
                                            className={`rounded-full px-3 py-1 text-xs font-bold ${statusInfo.badgeClass}`}
                                        >
                                            {statusInfo.label}
                                        </span>
                                    </div>
                                </div>

                                <p className="mt-4 rounded-xl bg-canvas px-4 py-3 text-sm text-ink-soft">
                                    {statusInfo.desc}
                                </p>

                                {order.status === 'dibatalkan' ? (
                                    <div className="mt-5 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                                        <XCircle className="h-5 w-5 shrink-0" />
                                        Pesanan dibatalkan. Silakan hubungi penjual melalui WhatsApp
                                        untuk informasi lebih lanjut.
                                    </div>
                                ) : (
                                    <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                                        {TIMELINE_STEPS.map((step, index) => {
                                            const StepIcon = step.icon;
                                            const active = statusInfo.step >= index + 1;

                                            return (
                                                <div
                                                    key={step.key}
                                                    className={`rounded-2xl border p-3.5 transition-colors ${
                                                        active
                                                            ? 'border-brand/30 bg-brand-soft/70'
                                                            : 'border-line bg-canvas/60 opacity-60'
                                                    }`}
                                                >
                                                    <span
                                                        className={`inline-flex h-8 w-8 items-center justify-center rounded-full ${
                                                            active
                                                                ? 'bg-brand text-white'
                                                                : 'bg-white text-muted'
                                                        }`}
                                                    >
                                                        <StepIcon className="h-4 w-4" />
                                                    </span>
                                                    <p className="mt-2.5 text-xs font-bold text-ink">
                                                        {step.label}
                                                    </p>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            <div className="rounded-[24px] border border-line bg-white p-5 shadow-soft sm:p-6">
                                <h3 className="font-display text-lg font-bold text-ink">
                                    Rincian Produk
                                </h3>
                                <div className="mt-4 divide-y divide-line">
                                    {order.items.map((item) => (
                                        <div
                                            key={item.id}
                                            className="flex items-center justify-between gap-4 py-3 text-sm"
                                        >
                                            <div>
                                                <p className="font-semibold text-ink">
                                                    {item.quantity}× {item.product_name}
                                                </p>
                                                <p className="text-xs text-muted">
                                                    {rupiah(item.unit_price)} / item
                                                </p>
                                            </div>
                                            <span className="font-semibold text-ink">
                                                {rupiah(item.line_total)}
                                            </span>
                                        </div>
                                    ))}
                                </div>

                                <div className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
                                    <div className="flex justify-between text-muted">
                                        <span>Subtotal</span>
                                        <span>{rupiah(order.subtotal)}</span>
                                    </div>
                                    <div className="flex justify-between text-muted">
                                        <span>
                                            Biaya{' '}
                                            {order.delivery_type === 'ojol'
                                                ? 'Antar Ojol'
                                                : 'Take Away'}
                                        </span>
                                        <span>{rupiah(order.delivery_fee)}</span>
                                    </div>
                                    <div className="flex justify-between border-t border-line pt-2 font-display text-base font-extrabold text-ink">
                                        <span>Total</span>
                                        <span className="text-brand">{rupiah(order.total)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-6">
                            {order.umkm ? (
                                <div className="rounded-[24px] border border-line bg-white p-5 shadow-soft sm:p-6">
                                    <p className="label">Toko UMKM</p>
                                    <h3 className="font-display text-lg font-bold text-ink">
                                        {order.umkm.shop_name}
                                    </h3>
                                    <p className="mt-1.5 flex items-start gap-2 text-xs leading-relaxed text-muted">
                                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                                        {order.umkm.address}
                                    </p>

                                    <div className="mt-4 flex flex-col gap-2">
                                        <a
                                            href={order.umkm.wa_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="btn btn-primary min-h-11 w-full rounded-xl"
                                        >
                                            <MessageCircle className="h-4 w-4" />
                                            Hubungi Toko via WA
                                        </a>
                                        <div className="grid grid-cols-2 gap-2">
                                            <a
                                                href={order.umkm.url}
                                                className="btn btn-outline btn-sm min-h-11 rounded-xl"
                                            >
                                                <Store className="h-4 w-4" />
                                                Etalase
                                            </a>
                                            <a
                                                href={order.umkm.maps_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="btn btn-outline btn-sm min-h-11 rounded-xl"
                                            >
                                                <MapPin className="h-4 w-4" />
                                                Rute Maps
                                            </a>
                                        </div>
                                    </div>
                                </div>
                            ) : null}

                            <div className="rounded-[24px] border border-line bg-white p-5 shadow-soft sm:p-6">
                                <p className="label">Info Pemesan</p>
                                <dl className="space-y-3 text-sm">
                                    <div>
                                        <dt className="text-xs text-muted">Nama</dt>
                                        <dd className="font-semibold text-ink">
                                            {order.customer_name}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-xs text-muted">Nomor WhatsApp</dt>
                                        <dd className="font-semibold text-ink">
                                            {order.customer_phone}
                                        </dd>
                                    </div>
                                    {order.delivery_address ? (
                                        <div>
                                            <dt className="text-xs text-muted">Alamat Pengantaran</dt>
                                            <dd className="text-ink-soft">
                                                {order.delivery_address}
                                            </dd>
                                        </div>
                                    ) : null}
                                    {order.notes ? (
                                        <div>
                                            <dt className="text-xs text-muted">Catatan</dt>
                                            <dd className="text-ink-soft">{order.notes}</dd>
                                        </div>
                                    ) : null}
                                </dl>
                            </div>
                        </div>
                    </div>
                ) : null}

                {isAuthenticated && recentOrders.length > 0 ? (
                    <div className="mt-10">
                        <h2 className="font-display text-lg font-bold text-ink">
                            Riwayat pesanan kamu
                        </h2>
                        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {recentOrders.map((item) => {
                                const meta = STATUS_META[item.status] ?? STATUS_META.baru;

                                return (
                                    <Link
                                        key={item.id}
                                        href={`/lacak-pesanan?kode=${encodeURIComponent(
                                            item.order_code,
                                        )}`}
                                        className="card-lift flex flex-col justify-between rounded-[20px] border border-line bg-white p-5 shadow-soft"
                                    >
                                        <div>
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="font-display text-sm font-extrabold text-ink">
                                                    {item.order_code}
                                                </span>
                                                <span
                                                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
                                                >
                                                    {meta.label}
                                                </span>
                                            </div>
                                            <p className="mt-2 text-sm font-semibold text-ink">
                                                {item.umkm?.shop_name || 'Toko UMKM'}
                                            </p>
                                            <p className="mt-0.5 text-xs text-muted">
                                                {item.items.length} item · {item.created_label}
                                            </p>
                                        </div>
                                        <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-sm font-bold">
                                            <span className="text-brand">
                                                {rupiah(item.total)}
                                            </span>
                                            <span className="text-xs text-muted">Lihat detail</span>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                ) : null}
            </section>
        </AppLayout>
    );
}
