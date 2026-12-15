import { useMemo, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import { ChevronDown, ShieldCheck, ShoppingBag, Store } from 'lucide-react';
import AppLayout from '../../Components/AppLayout';

const FAQ_CATEGORIES = [
    {
        id: 'pembeli',
        label: 'Untuk Pembeli',
        icon: ShoppingBag,
        items: [
            {
                id: 'pesan-langsung',
                question: 'Bagaimana cara pesan langsung di web SobatLokal?',
                answer: 'Buka halaman etalase toko yang ingin kamu beli, lalu klik tombol "+ Keranjang" pada produk yang diinginkan. Setelah selesai memilih, buka ikon keranjang, isi nama dan nomor WhatsApp aktif, pilih metode pengambilan atau pengantaran, lalu tekan "Kirim Pesanan". Kamu langsung mendapatkan kode pesanan dan bisa melanjutkan konfirmasi ke WhatsApp toko jika perlu.',
            },
            {
                id: 'take-away-vs-ojol',
                question: 'Apa bedanya opsi Take Away dan Antar Ojol?',
                answer: 'Opsi Ambil Sendiri (Take Away) gratis tanpa biaya tambahan (Rp0) dan menampilkan alamat toko beserta tautan rute Google Maps agar kamu bisa langsung datang mengambil pesanan. Opsi Antar Ojol (Gojek / Grab / Kurir) menambahkan estimasi ongkos kirim Rp10.000 dan menyediakan kolom alamat antar serta tombol "Gunakan Lokasi Saya (GPS)" agar kurir mudah menemukan titik rumahmu.',
            },
            {
                id: 'favorit-toko',
                question: 'Bagaimana cara menyimpan UMKM ke daftar Favorit?',
                answer: 'Klik ikon hati di kartu UMKM pada halaman direktori atau di halaman etalase toko. Daftar favoritmu otomatis tersimpan di perangkat ini dan bisa dilihat kapan saja lewat menu Favorit. Jika kamu masuk dengan akun Pembeli, daftar favoritmu juga tersinkron ke akun sehingga aman saat berganti perangkat.',
            },
        ],
    },
    {
        id: 'umkm',
        label: 'Untuk Pemilik UMKM',
        icon: Store,
        items: [
            {
                id: 'daftar-gratis',
                question: 'Apakah mendaftar dan membuat etalase di SobatLokal gratis?',
                answer: 'Ya, gratis. Pelaku UMKM cukup mendaftar lewat halaman Tambah UMKM dengan nama toko, kategori usaha, kota, dan nomor WhatsApp aktif. Begitu selesai, etalase online langsung aktif dan siap dibagikan ke pelanggan.',
            },
            {
                id: 'subdomain-otomatis',
                question: 'Bagaimana cara kerja alamat toko dan subdomain otomatis?',
                answer: 'Setiap UMKM yang terdaftar otomatis mendapatkan alamat web singkat seperti /toko/nama-toko serta dukungan subdomain khusus toko. Kamu bisa memilih 3 tampilan tema etalase (Hangat, Minimalis, atau Modern) dan mengatur warna aksen langsung dari menu Pengaturan Toko di Dashboard.',
            },
            {
                id: 'poster-studio',
                question: 'Apa fungsi Poster Studio di Dashboard UMKM?',
                answer: 'Poster Studio membantu kamu membuat poster promosi ukuran 1080×1350 siap unggah ke WhatsApp Status, Instagram, atau TikTok dalam hitungan detik. Pilih salah satu dari 4 referensi desain, unggah foto produk, isi nama produk dan harga promo, lalu unduh hasilnya dalam format JPG lengkap dengan 3 ide caption jualan.',
            },
            {
                id: 'kartu-qr',
                question: 'Bagaimana cara menggunakan Kartu QR toko?',
                answer: 'Di Dashboard menu Kartu QR, kamu bisa mengunduh kartu QR code etalasemu dalam format PNG siap cetak. Tempelkan kartu QR tersebut di meja kasir, gerobak, atau kemasan produk supaya pelanggan yang lewat bisa langsung scan untuk melihat daftar menu dan memesan.',
            },
        ],
    },
    {
        id: 'keamanan',
        label: 'Keamanan & Akun',
        icon: ShieldCheck,
        items: [
            {
                id: 'keamanan-data',
                question: 'Apakah data akun dan transaksi di SobatLokal aman?',
                answer: 'Setiap formulir di SobatLokal dilindungi validasi server dan proteksi CSRF. Perubahan data produk, ulasan, pesanan, dan pengaturan toko hanya bisa dilakukan oleh pemilik akun yang terverifikasi. Kata sandi disimpan dalam bentuk hash terenkripsi dan tidak pernah ditampilkan kembali.',
            },
            {
                id: 'ubah-profil-sandi',
                question: 'Bagaimana cara mengubah nama, email, atau kata sandi akun?',
                answer: 'Setelah masuk ke akunmu (baik sebagai Pembeli, Pemilik UMKM, maupun Developer), buka menu Profil & Sandi. Kamu bisa memperbarui nama lengkap, alamat email, maupun mengganti kata sandi dengan memasukkan kata sandi saat ini sebagai verifikasi.',
            },
        ],
    },
];

export default function Faq() {
    const [activeCategory, setActiveCategory] = useState('semua');
    const [openIds, setOpenIds] = useState(['pesan-langsung', 'daftar-gratis']);

    const visibleCategories = useMemo(() => {
        if (activeCategory === 'semua') {
            return FAQ_CATEGORIES;
        }
        return FAQ_CATEGORIES.filter((cat) => cat.id === activeCategory);
    }, [activeCategory]);

    const toggleItem = (id) => {
        setOpenIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    const faqSchema = useMemo(() => {
        const mainEntity = FAQ_CATEGORIES.flatMap((category) =>
            category.items.map((item) => ({
                '@type': 'Question',
                name: item.question,
                acceptedAnswer: {
                    '@type': 'Answer',
                    text: item.answer,
                },
            }))
        );

        return JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity,
        });
    }, []);

    return (
        <AppLayout>
            <Head title="Tanya Jawab (Q&A)">
                <meta
                    name="description"
                    content="Pertanyaan yang sering diajukan seputar cara pesan di SobatLokal, pilihan Take Away dan Antar Ojol, pendaftaran UMKM gratis, Poster Studio, Kartu QR, serta keamanan akun."
                />
                <script type="application/ld+json">{faqSchema}</script>
            </Head>

            <section className="section py-8 md:py-12">
                <div className="mx-auto max-w-4xl">
                    <div className="border-b border-line pb-6">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand">
                            Pusat Bantuan SobatLokal
                        </p>
                        <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-ink sm:text-4xl">
                            Tanya Jawab Seputar SobatLokal
                        </h1>
                        <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
                            Jawaban singkat untuk pembeli yang ingin pesan dari usaha sekitar, dan
                            untuk pelaku UMKM yang ingin membuka etalase online tanpa ribet.
                        </p>

                        <div
                            className="mt-5 flex flex-wrap gap-2"
                            role="tablist"
                            aria-label="Filter topik bantuan"
                        >
                            <button
                                type="button"
                                role="tab"
                                aria-selected={activeCategory === 'semua'}
                                onClick={() => setActiveCategory('semua')}
                                className={`pill min-h-[44px] ${
                                    activeCategory === 'semua' ? 'pill-active' : ''
                                }`}
                            >
                                Semua Topik
                            </button>
                            {FAQ_CATEGORIES.map((category) => {
                                const Icon = category.icon;
                                const isActive = activeCategory === category.id;
                                return (
                                    <button
                                        key={category.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={isActive}
                                        onClick={() => setActiveCategory(category.id)}
                                        className={`pill min-h-[44px] ${
                                            isActive ? 'pill-active' : ''
                                        }`}
                                    >
                                        <Icon className="h-3.5 w-3.5 shrink-0" />
                                        {category.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="mt-8 space-y-8">
                        {visibleCategories.map((category) => {
                            const Icon = category.icon;
                            return (
                                <section key={category.id} aria-labelledby={`faq-cat-${category.id}`}>
                                    <div className="mb-3 flex items-center gap-2.5">
                                        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-soft text-brand">
                                            <Icon className="h-4 w-4" />
                                        </span>
                                        <h2
                                            id={`faq-cat-${category.id}`}
                                            className="font-display text-lg font-bold text-ink sm:text-xl"
                                        >
                                            {category.label}
                                        </h2>
                                    </div>

                                    <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
                                        {category.items.map((item) => {
                                            const isOpen = openIds.includes(item.id);
                                            return (
                                                <div key={item.id}>
                                                    <button
                                                        type="button"
                                                        aria-expanded={isOpen}
                                                        aria-controls={`faq-panel-${item.id}`}
                                                        onClick={() => toggleItem(item.id)}
                                                        className="flex min-h-[56px] w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-canvas/60"
                                                    >
                                                        <span className="font-display text-sm font-semibold text-ink sm:text-base">
                                                            {item.question}
                                                        </span>
                                                        <ChevronDown
                                                            className={`h-5 w-5 shrink-0 text-muted transition-transform duration-200 ${
                                                                isOpen ? 'rotate-180 text-brand' : ''
                                                            }`}
                                                        />
                                                    </button>
                                                    {isOpen ? (
                                                        <div
                                                            id={`faq-panel-${item.id}`}
                                                            className="border-t border-line/70 bg-canvas/40 px-5 py-4 text-sm leading-relaxed text-ink-soft"
                                                        >
                                                            {item.answer}
                                                        </div>
                                                    ) : null}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </section>
                            );
                        })}
                    </div>

                    <div className="mt-10 rounded-[24px] border border-line bg-white p-6 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-7">
                        <div>
                            <h2 className="font-display text-lg font-bold text-ink">
                                Siap mulai pakai SobatLokal?
                            </h2>
                            <p className="mt-1 text-sm text-muted">
                                Jelajahi UMKM sekitar kamu atau buka etalase tokomu sendiri gratis.
                            </p>
                        </div>
                        <div className="mt-4 flex flex-wrap items-center gap-2.5 sm:mt-0 sm:shrink-0">
                            <Link href="/" className="btn btn-outline min-h-[44px]">
                                Jelajahi UMKM
                            </Link>
                            <Link href="/daftar" className="btn btn-primary min-h-[44px]">
                                Daftar UMKM Gratis
                            </Link>
                        </div>
                    </div>
                </div>
            </section>
        </AppLayout>
    );
}
