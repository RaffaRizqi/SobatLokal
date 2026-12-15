import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    BookOpen,
    Check,
    ExternalLink,
    FileText,
    Image,
    MapPin,
    MessageSquare,
    Package,
    QrCode,
    Sparkles,
} from 'lucide-react';
import DashboardLayout from '../../Components/DashboardLayout';

const CHECKLIST_ITEMS = [
    {
        key: 'hasDescription',
        title: 'Tulis deskripsi singkat toko',
        desc: 'Ceritakan produk andalan, bahan, atau jam ramai toko biar pembeli langsung paham.',
        href: '/dashboard/pengaturan',
        action: 'Isi deskripsi',
        icon: FileText,
    },
    {
        key: 'hasCityProvince',
        title: 'Lengkapi kota dan provinsi',
        desc: 'Membantu pembeli sekitar menemukan tokomu lewat filter lokasi di direktori.',
        href: '/dashboard/pengaturan',
        action: 'Atur lokasi',
        icon: MapPin,
    },
    {
        key: 'hasProducts',
        title: 'Tambah minimal 1 produk',
        desc: 'Pasang foto yang jelas, harga pas, dan tandai promo kalau lagi ada diskon.',
        href: '/dashboard/produk',
        action: 'Kelola produk',
        icon: Package,
    },
    {
        key: 'hasPoster',
        title: 'Buat 1 poster promosi',
        desc: 'Pakai Poster Studio untuk bikin poster siap kirim ke status WhatsApp dan Instagram.',
        href: '/dashboard/poster-studio',
        action: 'Buka Poster Studio',
        icon: Image,
    },
    {
        key: 'hasReply',
        title: 'Balas ulasan pembeli',
        desc: 'Balasan ramah di halaman etalase bikin calon pembeli baru lebih percaya.',
        href: '/dashboard/ulasan',
        action: 'Lihat ulasan',
        icon: MessageSquare,
    },
];

const QUICK_TIPS = [
    {
        title: 'Foto produk cukup pakai HP',
        body: 'Ambil foto di tempat terang dekat jendela. Hindari latar belakang yang terlalu ramai supaya makanan atau barang terlihat jelas.',
    },
    {
        title: 'Tempel Kartu QR di meja kasir',
        body: 'Pembeli yang datang langsung bisa scan QR untuk simpan link etalase atau kasih ulasan setelah belanja.',
    },
    {
        title: 'Jaga status Buka/Tutup tetap sesuai',
        body: 'Pembeli sering memfilter toko yang sedang buka. Biasakan ubah status di halaman Ringkasan saat mulai dan tutup jualan.',
    },
];

export default function Guide({ profile = null, progress = {} }) {
    const completedCount = CHECKLIST_ITEMS.filter((item) => Boolean(progress[item.key])).length;
    const totalCount = CHECKLIST_ITEMS.length;
    const progressPct = Math.round((completedCount / totalCount) * 100);
    const allDone = completedCount === totalCount;

    return (
        <DashboardLayout pageTitle="Panduan toko" profile={profile}>
            <Head title="Panduan toko" />

            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="eyebrow">Panduan penjual</p>
                    <h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.035em]">
                        Langkah merapikan etalase
                    </h1>
                    <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
                        Ikuti daftar periksa ini agar etalase {profile?.shop_name ?? 'toko kamu'}{' '}
                        siap menerima pesanan dari pembeli sekitar.
                    </p>
                </div>

                {profile?.slug ? (
                    <a
                        href={`/toko/${profile.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-outline min-h-[44px] shrink-0 self-start sm:self-auto"
                    >
                        Lihat etalase
                        <ExternalLink className="h-4 w-4" />
                    </a>
                ) : null}
            </div>

            {/* Ringkasan progres */}
            <section className="mt-7 overflow-hidden rounded-2xl border border-line bg-white">
                <div className="flex flex-col gap-4 border-b border-line bg-canvas/60 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-soft text-brand">
                                <Sparkles className="h-4 w-4" />
                            </span>
                            <h2 className="font-display text-lg font-bold">
                                {allDone
                                    ? 'Semua langkah dasar sudah selesai'
                                    : `${completedCount} dari ${totalCount} langkah selesai`}
                            </h2>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-muted">
                            {allDone
                                ? 'Etalase kamu sudah lengkap. Tinggal bagikan link atau kartu QR ke pelanggan.'
                                : 'Selesaikan langkah yang masih bertanda Belum supaya etalase tampil maksimal.'}
                        </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                        <div className="h-2.5 w-36 overflow-hidden rounded-full bg-line">
                            <div
                                className="h-full rounded-full bg-brand transition-all"
                                style={{ width: `${progressPct}%` }}
                            />
                        </div>
                        <span className="font-display text-sm font-bold tabular-nums text-ink">
                            {progressPct}%
                        </span>
                    </div>
                </div>

                <div className="divide-y divide-line">
                    {CHECKLIST_ITEMS.map((item, idx) => {
                        const done = Boolean(progress[item.key]);
                        const Icon = item.icon;

                        return (
                            <div
                                key={item.key}
                                className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                            >
                                <div className="flex items-start gap-3.5">
                                    <span
                                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                                            done
                                                ? 'bg-brand-soft text-brand'
                                                : 'bg-canvas text-muted'
                                        }`}
                                    >
                                        {done ? (
                                            <Check className="h-4 w-4" />
                                        ) : (
                                            <Icon className="h-4 w-4" />
                                        )}
                                    </span>

                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                                                Langkah {idx + 1}
                                            </span>
                                            <span
                                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                                    done
                                                        ? 'bg-brand-soft text-brand'
                                                        : 'bg-canvas text-muted'
                                                }`}
                                            >
                                                {done ? 'Selesai' : 'Belum'}
                                            </span>
                                        </div>
                                        <p className="mt-1 font-display text-base font-bold text-ink">
                                            {item.title}
                                        </p>
                                        <p className="mt-0.5 text-xs leading-relaxed text-muted">
                                            {item.desc}
                                        </p>
                                    </div>
                                </div>

                                <Link
                                    href={item.href}
                                    className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition ${
                                        done
                                            ? 'border border-line bg-white text-ink-soft hover:border-ink/25'
                                            : 'bg-ink text-white hover:bg-ink-soft'
                                    }`}
                                >
                                    {done ? 'Periksa lagi' : item.action}
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* Tips praktis */}
            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
                <section className="rounded-2xl border border-line bg-white p-5 sm:p-6 lg:col-span-2">
                    <div className="flex items-center gap-2">
                        <BookOpen className="h-4 w-4 text-brand" />
                        <h2 className="font-display text-lg font-bold">
                            Kebiasaan kecil biar toko ramai
                        </h2>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                        {QUICK_TIPS.map((tip) => (
                            <div
                                key={tip.title}
                                className="rounded-xl border border-line bg-canvas/50 p-4"
                            >
                                <h3 className="font-display text-sm font-bold text-ink">
                                    {tip.title}
                                </h3>
                                <p className="mt-1.5 text-xs leading-relaxed text-muted">
                                    {tip.body}
                                </p>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="flex flex-col justify-between rounded-2xl border border-line bg-white p-5 sm:p-6">
                    <div>
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                            <QrCode className="h-5 w-5" />
                        </span>
                        <h2 className="mt-4 font-display text-lg font-bold">
                            Siap cetak kartu QR?
                        </h2>
                        <p className="mt-1.5 text-xs leading-relaxed text-muted">
                            Unduh kartu QR toko untuk ditempel di etalase, gerobak, atau kemasan
                            pesanan pembeli.
                        </p>
                    </div>

                    <div className="mt-5 flex flex-col gap-2">
                        <Link
                            href="/dashboard/pengaturan/kartu-qr"
                            className="btn btn-primary min-h-[44px] w-full justify-center"
                        >
                            Buka Kartu QR
                        </Link>
                        <Link
                            href="/bantuan"
                            className="btn btn-outline min-h-[44px] w-full justify-center"
                        >
                            Lihat Tanya Jawab
                        </Link>
                    </div>
                </section>
            </div>
        </DashboardLayout>
    );
}
