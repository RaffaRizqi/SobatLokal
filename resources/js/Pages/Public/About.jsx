import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    CheckCircle2,
    Compass,
    HelpCircle,
    Image,
    MapPin,
    Package,
    QrCode,
    ShoppingBag,
    Sparkles,
    Store,
    Target,
    TrendingUp,
} from 'lucide-react';
import AppLayout from '../../Components/AppLayout';
import { RevealSection, useCountUp } from '../../lib/motion';

export default function About({
    stats = { shops: 0, products: 0, cities: 0, orders: 0, reviews: 0 },
}) {
    const shopsCount = useCountUp(stats.shops);
    const productsCount = useCountUp(stats.products);
    const citiesCount = useCountUp(stats.cities);
    const ordersCount = useCountUp(stats.orders);

    const statCards = [
        {
            label: 'UMKM Terdaftar',
            value: shopsCount,
            icon: Store,
            desc: 'Warung, kafe, pengrajin, dan penyedia jasa lokal.',
        },
        {
            label: 'Produk & Jasa',
            value: productsCount,
            icon: Package,
            desc: 'Katalog aktif lengkap dengan harga dan promo.',
        },
        {
            label: 'Kota & Kabupaten',
            value: citiesCount,
            icon: MapPin,
            desc: 'Tersebar di berbagai daerah Indonesia.',
        },
        {
            label: 'Pesanan Tercatat',
            value: ordersCount,
            icon: ShoppingBag,
            desc: 'Transaksi langsung antara pembeli dan pemilik usaha.',
        },
    ];

    const pillars = [
        {
            icon: Store,
            title: 'Etalase jadi dalam hitungan menit',
            desc: 'Pemilik usaha cukup isi nama toko, alamat, dan nomor WhatsApp. Etalase langsung aktif dengan 3 pilihan tema yang rapi di HP.',
        },
        {
            icon: Image,
            title: 'Poster Studio untuk promosi harian',
            desc: 'Unggah foto produk, pilih referensi desain, dan dapatkan poster siap unggah beserta 3 pilihan caption untuk WhatsApp, Instagram, dan TikTok.',
        },
        {
            icon: QrCode,
            title: 'Kartu QR & pesan langsung tanpa potongan',
            desc: 'Pembeli bisa scan QR di meja warung atau memesan langsung dari rumah lewat Take Away, Antar Ojol, maupun WhatsApp.',
        },
    ];

    return (
        <AppLayout>
            <Head title="Tentang SobatLokal" />

            <section className="section pt-8 md:pt-12">
                <nav
                    aria-label="Breadcrumb"
                    className="flex items-center gap-2 text-[11px] font-medium text-muted"
                >
                    <Link href="/" className="transition-colors hover:text-brand">
                        Beranda
                    </Link>
                    <span aria-hidden="true">/</span>
                    <span className="text-ink">Tentang SobatLokal</span>
                </nav>

                <RevealSection className="mt-5 rounded-[28px] bg-batik-crimson px-6 py-10 text-white shadow-lift sm:px-10 sm:py-14">
                    <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-white">
                        <Sparkles className="h-3.5 w-3.5" />
                        Tentang SobatLokal
                    </p>
                    <h1 className="mt-4 max-w-3xl font-display text-3xl font-extrabold tracking-[-0.03em] text-white sm:text-4xl">
                        Membantu usaha sekitar punya etalase online yang rapi dan gampang dipakai.
                    </h1>
                    <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/90 sm:text-base">
                        Banyak warung, pengrajin, dan penyedia jasa di sekitar kita punya produk
                        bagus, tetapi belum sempat mengurus website atau materi promosi. SobatLokal
                        hadir supaya mereka bisa langsung tampil online dan dihubungi pembeli tanpa
                        proses teknis yang rumit.
                    </p>

                    <div className="mt-7 flex flex-wrap gap-3">
                        <Link
                            href="/jelajah"
                            className="btn min-h-11 rounded-full bg-white px-6 text-ink hover:bg-canvas"
                        >
                            <Compass className="h-4 w-4 text-brand" />
                            Jelajah UMKM
                        </Link>
                        <Link
                            href="/daftar"
                            className="btn min-h-11 rounded-full border border-white/35 bg-white/10 px-6 text-white hover:bg-white/20"
                        >
                            Daftarkan Usaha
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>
                </RevealSection>
            </section>

            <section className="section mt-10">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {statCards.map((item, index) => {
                        const Icon = item.icon;

                        return (
                            <RevealSection
                                key={item.label}
                                delay={index * 60}
                                className="card-hover rounded-[22px] border border-line bg-white p-6 shadow-soft"
                            >
                                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                                    <Icon className="h-5 w-5" />
                                </span>
                                <p className="mt-4 font-display text-3xl font-extrabold tabular-nums tracking-tight text-ink">
                                    {Number(item.value || 0).toLocaleString('id-ID')}
                                </p>
                                <h2 className="mt-1 text-sm font-bold text-ink">{item.label}</h2>
                                <p className="mt-1.5 text-xs leading-relaxed text-muted">
                                    {item.desc}
                                </p>
                            </RevealSection>
                        );
                    })}
                </div>
            </section>

            <section className="section mt-12">
                <RevealSection className="max-w-2xl">
                    <p className="eyebrow">
                        <Store className="h-3.5 w-3.5 text-brand" />
                        Cara kerja SobatLokal
                    </p>
                    <h2 className="mt-2 font-display text-2xl font-extrabold tracking-[-0.028em] text-ink md:text-3xl">
                        Dibuat ringkas untuk pemilik usaha dan pembeli
                    </h2>
                </RevealSection>

                <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
                    {pillars.map((pillar, index) => {
                        const Icon = pillar.icon;

                        return (
                            <RevealSection
                                as="article"
                                key={pillar.title}
                                delay={index * 60}
                                className="card-hover rounded-[22px] border border-line bg-white p-6 shadow-soft"
                            >
                                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-canvas text-brand">
                                    <Icon className="h-5 w-5" />
                                </span>
                                <h3 className="mt-4 font-display text-lg font-bold text-ink">
                                    {pillar.title}
                                </h3>
                                <p className="mt-2 text-sm leading-relaxed text-muted">
                                    {pillar.desc}
                                </p>
                            </RevealSection>
                        );
                    })}
                </div>
            </section>

            <section className="section mt-12">
                <RevealSection className="rounded-[24px] border border-line bg-white p-6 shadow-soft sm:p-8 lg:p-10">
                    <div className="flex flex-col gap-4 border-b border-line pb-6 lg:flex-row lg:items-end lg:justify-between">
                        <div className="max-w-2xl">
                            <p className="eyebrow">
                                <TrendingUp className="h-3.5 w-3.5 text-brand" />
                                Techcomfest 2027 · Sub-Tema 2 &amp; SDG 8
                            </p>
                            <h2 className="mt-2 font-display text-2xl font-extrabold tracking-[-0.028em] text-ink md:text-3xl">
                                Masalah, Solusi &amp; Dampak SDG 8
                            </h2>
                            <p className="mt-2 text-sm leading-relaxed text-muted">
                                Selaras dengan{' '}
                                <span className="font-semibold text-ink">
                                    Economy &amp; Digital Empowerment (UMKM / Ekonomi Kreatif)
                                </span>{' '}
                                dan{' '}
                                <span className="font-semibold text-ink">
                                    SDG 8: Decent Work and Economic Growth
                                </span>
                                , SobatLokal mendorong pertumbuhan ekonomi lokal yang inklusif tanpa
                                membebani pelaku usaha dengan biaya komisi atau kerumitan teknis.
                            </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-brand/20 bg-brand-soft px-3.5 py-1.5 text-xs font-bold text-brand lg:self-auto">
                            <Target className="h-3.5 w-3.5" />
                            SDG 8 · Ekonomi Lokal
                        </span>
                    </div>

                    <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
                        <div className="rounded-2xl border border-line bg-canvas/60 p-5">
                            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-brand">
                                Masalah di lapangan
                            </p>
                            <h3 className="mt-2 font-display text-base font-bold text-ink">
                                Usaha mikro sulit tampil profesional online
                            </h3>
                            <p className="mt-2 text-xs leading-relaxed text-muted sm:text-sm">
                                Banyak UMKM andalan warga belum punya katalog digital, kesulitan
                                membuat materi promosi harian, dan tergerus marginnya oleh potongan
                                platform besar.
                            </p>
                        </div>

                        <div className="rounded-2xl border border-line bg-canvas/60 p-5">
                            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-brand">
                                Solusi SobatLokal
                            </p>
                            <h3 className="mt-2 font-display text-base font-bold text-ink">
                                Etalase instan, order web &amp; Poster Studio AI
                            </h3>
                            <ul className="mt-2 space-y-2 text-xs leading-relaxed text-muted sm:text-sm">
                                <li className="flex items-start gap-2">
                                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                                    <span>
                                        Etalase instan gratis dengan 3 tema &amp; kartu QR meja siap
                                        cetak.
                                    </span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                                    <span>
                                        Order web langsung (Take Away &amp; Antar Ojol) serta
                                        WhatsApp tanpa potongan.
                                    </span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                                    <span>
                                        Poster Studio AI menghasilkan poster 1080×1350 dan 3 caption
                                        promosi dalam hitungan detik.
                                    </span>
                                </li>
                            </ul>
                        </div>

                        <div className="rounded-2xl border border-brand/20 bg-brand-soft/60 p-5">
                            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-brand">
                                Dampak SDG 8
                            </p>
                            <h3 className="mt-2 font-display text-base font-bold text-ink">
                                Pertumbuhan ekonomi lokal yang layak &amp; mandiri
                            </h3>
                            <p className="mt-2 text-xs leading-relaxed text-ink-soft sm:text-sm">
                                UMKM menjaga margin keuntungan penuh, pembeli sekitar lebih mudah
                                menemukan warung, pengrajin, dan jasa terdekat, sehingga perputaran
                                ekonomi lingkungan dan lapangan kerja lokal ikut menguat.
                            </p>
                        </div>
                    </div>
                </RevealSection>
            </section>

            <section className="section mt-12 pb-16 md:pb-24">
                <RevealSection className="flex flex-col justify-between gap-6 rounded-[24px] border border-line bg-white p-6 shadow-soft sm:p-8 lg:flex-row lg:items-center">
                    <div>
                        <h2 className="font-display text-xl font-extrabold text-ink sm:text-2xl">
                            Punya pertanyaan seputar penggunaan SobatLokal?
                        </h2>
                        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
                            Baca panduan singkat mengenai cara memesan, melacak pesanan, atau
                            membuka etalase UMKM gratis di halaman Tanya Jawab.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-3">
                        <Link
                            href="/lacak-pesanan"
                            className="btn btn-outline min-h-11 rounded-full"
                        >
                            Lacak Pesanan
                        </Link>
                        <Link href="/bantuan" className="btn btn-primary min-h-11 rounded-full">
                            <HelpCircle className="h-4 w-4" />
                            Buka Tanya Jawab
                        </Link>
                    </div>
                </RevealSection>
            </section>
        </AppLayout>
    );
}
