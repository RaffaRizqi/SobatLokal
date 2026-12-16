import { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Calculator,
    Check,
    ChevronRight,
    Eye,
    Image,
    Layout,
    MessageCircle,
    MessageSquare,
    Navigation,
    Plus,
    QrCode,
    Star,
} from 'lucide-react';
import DashboardLayout from '../../Components/DashboardLayout';
import { initials, rupiah } from '../../lib/format';

export default function Index({
    profile,
    reviews = [],
    reviewsCount = 0,
    average = null,
    steps = [],
    doneSteps = 0,
    themes = {},
    todayRevenue = 0,
    todayTransactions = 0,
}) {
    const { props } = usePage();
    const userName = props.auth?.user?.name || 'Pemilik';
    const firstName = userName.trim().split(/\s+/)[0] || 'Pemilik';
    const [toggling, setToggling] = useState(false);

    const waRate =
        profile.views_count > 0 ? Math.round((profile.wa_clicks / profile.views_count) * 100) : 0;
    const allDone = steps.length > 0 && doneSteps === steps.length;
    const progressPct = steps.length > 0 ? Math.round((doneSteps / steps.length) * 100) : 0;

    const activeTheme = themes[profile.theme_preset] ?? {
        label: 'Minimalis Bersih',
        desc: '',
        swatch: [],
    };

    const handleToggleStatus = () => {
        if (toggling) return;
        setToggling(true);
        router.patch(
            '/dashboard/toggle-status',
            {},
            {
                preserveScroll: true,
                onFinish: () => setToggling(false),
            },
        );
    };

    return (
        <DashboardLayout pageTitle="Ringkasan" profile={profile}>
            <Head title="Ringkasan" />

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <p className="eyebrow">Ringkasan toko</p>
                    <h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.035em] md:text-4xl">
                        Halo, {firstName}.
                    </h1>
                </div>

                <button
                    type="button"
                    onClick={handleToggleStatus}
                    disabled={toggling}
                    className="group flex shrink-0 items-center gap-3 rounded-full border border-line bg-white py-1.5 pl-1.5 pr-4 shadow-soft transition hover:border-ink/25 disabled:opacity-60"
                    title="Klik untuk mengubah status toko"
                >
                    <span
                        className={`relative h-7 w-11 rounded-full transition-colors ${
                            profile.is_open ? 'bg-emerald-600' : 'bg-line-strong'
                        }`}
                    >
                        <span
                            className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-all ${
                                profile.is_open ? 'left-[22px]' : 'left-1'
                            }`}
                        />
                    </span>
                    <span
                        className={`text-xs font-semibold ${
                            profile.is_open ? 'text-emerald-700' : 'text-red-600'
                        }`}
                    >
                        {profile.is_open ? 'Sedang buka' : 'Tutup sementara'}
                    </span>
                </button>
            </div>

            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
                Ini kondisi {profile.shop_name} hari ini. Semua perubahan di sini langsung tampil di
                etalase.
            </p>

            {!allDone ? (
                <div className="mt-7 overflow-hidden rounded-2xl border border-line bg-white">
                    <div className="flex flex-col gap-4 border-b border-line bg-canvas/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <p className="font-display text-base font-bold">
                                Siapkan etalase dalam 3 langkah
                            </p>
                            <p className="mt-0.5 text-xs text-muted">
                                {doneSteps} dari {steps.length} selesai. Setelah lengkap, tokomu
                                bertanda Toko Aktif.
                            </p>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="h-1.5 w-28 overflow-hidden rounded-full bg-line">
                                <div
                                    className="h-full rounded-full bg-brand transition-all"
                                    style={{ width: `${progressPct}%` }}
                                />
                            </div>
                            <span className="text-xs font-semibold tabular-nums">
                                {progressPct}%
                            </span>
                        </div>
                    </div>
                    <ol className="divide-y divide-line">
                        {steps.map((step, index) => (
                            <li
                                key={step.label}
                                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                            >
                                <div className="flex items-start gap-3.5">
                                    <span
                                        className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                                            step.done
                                                ? 'bg-brand text-white'
                                                : 'border border-line-strong text-muted'
                                        }`}
                                    >
                                        {step.done ? <Check className="h-4 w-4" /> : index + 1}
                                    </span>
                                    <div>
                                        <p
                                            className={`text-sm font-semibold ${
                                                step.done
                                                    ? 'text-muted line-through decoration-line-strong'
                                                    : ''
                                            }`}
                                        >
                                            {step.label}
                                        </p>
                                        <p className="mt-0.5 text-xs text-muted">{step.hint}</p>
                                    </div>
                                </div>
                                {!step.done ? (
                                    <Link
                                        href={step.url}
                                        className="btn btn-outline btn-sm shrink-0 sm:ml-4"
                                    >
                                        {step.action}
                                    </Link>
                                ) : null}
                            </li>
                        ))}
                    </ol>
                </div>
            ) : (
                <div className="mt-7 flex items-center gap-3.5 rounded-2xl border border-brand/20 bg-brand-soft px-5 py-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-white">
                        <Check className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                        <p className="text-sm font-semibold text-brand">
                            Toko Aktif — semua langkah awal sudah beres.
                        </p>
                        <p className="text-xs text-brand/80">
                            Tinggal rutin perbarui promo dan balas ulasan supaya pembeli makin
                            percaya.
                        </p>
                    </div>
                </div>
            )}

            <div className="mt-5 grid grid-cols-2 gap-3 sm:mt-7 sm:grid-cols-3 sm:gap-4">
                <div className="card p-3 sm:p-5">
                    <div className="flex items-start justify-between gap-2">
                        <p className="text-[9.5px] font-semibold uppercase leading-tight tracking-[0.08em] text-muted sm:text-xs sm:tracking-[0.12em]">
                            Total dilihat
                        </p>
                        <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-canvas text-muted sm:flex">
                            <Eye className="h-4 w-4" />
                        </span>
                    </div>
                    <p className="mt-2 font-display text-xl font-extrabold leading-none tabular-nums sm:mt-3 sm:text-[2rem]">
                        {profile.views_count.toLocaleString('id-ID')}
                    </p>
                    <p className="mt-1.5 hidden text-xs text-muted sm:block">
                        Kunjungan ke halaman etalase.
                    </p>
                </div>

                <div className="card p-3 sm:p-5">
                    <div className="flex items-start justify-between gap-2">
                        <p className="text-[9.5px] font-semibold uppercase leading-tight tracking-[0.08em] text-muted sm:text-xs sm:tracking-[0.12em]">
                            Klik pesan WA
                        </p>
                        <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand sm:flex">
                            <MessageCircle className="h-4 w-4" />
                        </span>
                    </div>
                    <p className="mt-2 font-display text-xl font-extrabold leading-none tabular-nums sm:mt-3 sm:text-[2rem]">
                        {profile.wa_clicks.toLocaleString('id-ID')}
                    </p>
                    <p className="mt-1.5 hidden text-xs text-muted sm:block">
                        {waRate}% pengunjung lanjut menghubungi.
                    </p>
                </div>

                <div className="card col-span-2 p-3 sm:col-span-1 sm:p-5">
                    <div className="flex items-start justify-between gap-2">
                        <p className="text-[9.5px] font-semibold uppercase leading-tight tracking-[0.08em] text-muted sm:text-xs sm:tracking-[0.12em]">
                            Klik rute Maps
                        </p>
                        <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand sm:flex">
                            <Navigation className="h-4 w-4" />
                        </span>
                    </div>
                    <p className="mt-2 font-display text-xl font-extrabold leading-none tabular-nums sm:mt-3 sm:text-[2rem]">
                        {profile.maps_clicks.toLocaleString('id-ID')}
                    </p>
                    <p className="mt-1.5 hidden text-xs text-muted sm:block">
                        Pembeli yang membuka rute ke toko.
                    </p>
                </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3.5 sm:mt-4 sm:px-5">
                <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                        Pemasukan hari ini
                    </p>
                    <p className="mt-0.5 font-display text-xl font-extrabold tabular-nums text-ink sm:text-2xl">
                        {rupiah(todayRevenue)}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                        {todayTransactions > 0
                            ? `${todayTransactions} transaksi kasir tercatat.`
                            : 'Belum ada transaksi kasir hari ini.'}
                    </p>
                </div>
                <Link href="/dashboard/kasir" className="btn btn-primary min-h-11">
                    <Calculator className="h-4 w-4" />
                    Buka Kasir
                </Link>
            </div>

            <div className="mt-6 grid items-start gap-5 sm:mt-7 lg:grid-cols-[1.35fr_0.85fr]">
                <div className="card">
                    <div className="flex items-center justify-between border-b border-line px-5 py-4">
                        <div>
                            <h2 className="font-display text-base font-bold">Ulasan terakhir</h2>
                            <p className="mt-0.5 text-xs text-muted">
                                {average !== null
                                    ? `Rata-rata ${Number(average).toFixed(1).replace('.', ',')} dari ${reviewsCount} ulasan.`
                                    : 'Belum ada ulasan. Bagikan kartu QR agar pembeli mampir.'}
                            </p>
                        </div>
                        <Link
                            href="/dashboard/ulasan"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-ink hover:text-brand"
                        >
                            Kelola
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>

                    {reviews.length === 0 ? (
                        <div className="px-5 py-12 text-center">
                            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-canvas text-muted">
                                <MessageSquare className="h-5 w-5" />
                            </span>
                            <p className="mt-3 text-sm font-semibold">Belum ada ulasan masuk</p>
                            <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-muted">
                                Tempel kartu QR di meja atau minta pembeli membuka tautan etalase
                                setelah memesan.
                            </p>
                            <Link
                                href="/dashboard/pengaturan/kartu-qr"
                                className="btn btn-outline btn-sm mt-4"
                            >
                                Unduh kartu QR
                            </Link>
                        </div>
                    ) : (
                        <ul className="divide-y divide-line">
                            {reviews.map((review) => (
                                <li key={review.id} className="px-5 py-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-center gap-2.5">
                                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-canvas text-[10px] font-bold text-ink-soft">
                                                {initials(review.reviewer_name)}
                                            </span>
                                            <div>
                                                <p className="text-sm font-semibold leading-tight">
                                                    {review.reviewer_name}
                                                </p>
                                                <div className="mt-1 flex items-center gap-1">
                                                    {[1, 2, 3, 4, 5].map((i) => (
                                                        <Star
                                                            key={i}
                                                            className={`h-3 w-3 ${
                                                                i <= review.rating
                                                                    ? 'fill-amber-500 text-amber-500'
                                                                    : 'text-line-strong'
                                                            }`}
                                                        />
                                                    ))}
                                                    <span className="ml-1 text-[10px] text-muted">
                                                        {review.created_at_label}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <span
                                            className={`badge ${
                                                review.seller_reply
                                                    ? 'bg-brand-soft text-brand'
                                                    : 'bg-promo-soft text-promo'
                                            }`}
                                        >
                                            {review.seller_reply
                                                ? 'Sudah dibalas'
                                                : 'Perlu balasan'}
                                        </span>
                                    </div>
                                    <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-ink-soft">
                                        {review.comment}
                                    </p>
                                    {review.seller_reply ? (
                                        <p className="mt-2.5 line-clamp-1 border-l-2 border-brand/30 pl-3 text-xs text-muted">
                                            <span className="font-semibold text-brand">
                                                Balasanmu:
                                            </span>{' '}
                                            {review.seller_reply}
                                        </p>
                                    ) : null}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <div className="space-y-5">
                    <div className="card p-5">
                        <h2 className="font-display text-base font-bold">Langkah cepat</h2>
                        <div className="mt-3 space-y-1">
                            <Link
                                href="/dashboard/produk/tambah"
                                className="flex items-center gap-3 rounded-xl px-2 py-2.5 text-sm font-medium text-ink-soft hover:bg-canvas hover:text-ink"
                            >
                                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand">
                                    <Plus className="h-4 w-4" />
                                </span>
                                Tambah produk
                                <ChevronRight className="ml-auto h-4 w-4 text-muted" />
                            </Link>
                            <Link
                                href="/dashboard/poster-studio"
                                className="flex items-center gap-3 rounded-xl px-2 py-2.5 text-sm font-medium text-ink-soft hover:bg-canvas hover:text-ink"
                            >
                                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-canvas text-ink">
                                    <Image className="h-4 w-4" />
                                </span>
                                Buat poster promosi
                                <ChevronRight className="ml-auto h-4 w-4 text-muted" />
                            </Link>
                            <Link
                                href="/dashboard/pengaturan"
                                className="flex items-center gap-3 rounded-xl px-2 py-2.5 text-sm font-medium text-ink-soft hover:bg-canvas hover:text-ink"
                            >
                                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-canvas text-ink">
                                    <Layout className="h-4 w-4" />
                                </span>
                                Ganti tampilan toko
                                <ChevronRight className="ml-auto h-4 w-4 text-muted" />
                            </Link>
                            <Link
                                href="/dashboard/pengaturan/kartu-qr"
                                className="flex items-center gap-3 rounded-xl px-2 py-2.5 text-sm font-medium text-ink-soft hover:bg-canvas hover:text-ink"
                            >
                                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-canvas text-ink">
                                    <QrCode className="h-4 w-4" />
                                </span>
                                Unduh kartu QR
                                <ChevronRight className="ml-auto h-4 w-4 text-muted" />
                            </Link>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-line bg-canvas px-5 py-5">
                        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                            Tampilan etalase
                        </p>
                        <p className="mt-2 font-display text-lg font-bold">{activeTheme.label}</p>
                        <p className="mt-1 text-xs leading-relaxed text-muted">
                            {activeTheme.desc}
                        </p>
                        <div className="mt-3 flex gap-1.5">
                            {(activeTheme.swatch || []).map((color) => (
                                <span
                                    key={color}
                                    className="h-5 w-8 rounded-md border border-black/5"
                                    style={{ background: color }}
                                />
                            ))}
                        </div>
                        <Link
                            href="/dashboard/pengaturan#tampilan"
                            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-ink hover:text-brand"
                        >
                            Ganti tampilan
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>

                    <div className="rounded-2xl border border-line bg-white p-5">
                        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                            Catatan kecil
                        </p>
                        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                            Toko yang rutin membalas ulasan biasanya lebih dipercaya pembeli baru.
                            Sempatkan cek satu-dua ulasan setiap hari.
                        </p>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
