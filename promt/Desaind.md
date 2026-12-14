Design System & Panduan UI/UX

1. Arah Visual Utama

Gaya: Editorial Minimalis yang Hangat & Manusiawi — bersih, terasa lokal, mudah dipercaya, dan tidak terlihat seperti template SaaS generik.

Prinsip "Anti-Gaptek":

Tombol aksi utama berukuran besar dengan area sentuh nyaman di HP (minimal tinggi 44px).

Gunakan bahasa Indonesia sehari-hari yang lugas ("Bikin Poster", "Ganti Tampilan Toko", "Toko Lagi Buka"), hindari istilah teknis.

Maksimal 1 aksi utama per bagian agar pelaku UMKM tidak bingung.

2. Palet Warna (Tailwind Custom / Tokens — Merah-Putih Nusantara)

Latar Utama (Background): Pure White #FFFFFF / Soft Canvas #F9FAFB

Permukaan Kartu (Surface): Pure White #FFFFFF dengan border halus #E5E7EB dan permukaan kategori Blush Lembut #FEF2F2

Teks Utama: Charcoal #18181B

Teks Sekunder: Slate Gray #6B7280

Warna Aksen Primer: Merah Nusantara #D92332 (hover: #B91C1C)

Warna Aksen Sekunder: Hijau Zamrud #0F766E (untuk status Sedang Buka, verifikasi, tombol WhatsApp CTA, dan metrik positif)

Aksen Rating & Sorotan Kuliner: Kuning Amber #F59E0B (bintang rating & highlight promo)

Status Peringatan / Tutup: Merah Lembut #DC2626 (badge Tutup Sementara & harga coret)

3. Tipografi

Heading / Judul: Plus Jakarta Sans (Bold / SemiBold, tracking rapat -0.02em).

Body / Teks & Harga: Inter (Regular / Medium, angka harga gunakan tabular-nums agar rapi sejajar).

Skala Ukuran:

Judul Halaman: text-2xl md:text-3xl font-bold

Judul Kartu / Produk: text-base md:text-lg font-semibold

Teks Utama: text-sm md:text-base

Label / Badge: text-xs font-medium

4. Tiga Preset Tema Etalase (/toko/[slug])

Pelaku UMKM dapat mengganti tampilan etalase secara instan lewat kolom theme_preset:

minimalis (Minimalis Bersih): Latar putih bersih (#FFFFFF) dengan aksen Merah Nusantara (#D92332) dan kartu kategori blush lembut (#FEF2F2), grid produk rapi bergaris tipis (#E5E7EB), cocok untuk jasa, fesyen, atau kedai kopi modern.

hangat (Kuliner Hangat): Latar krem cerah (#FFFBEB) dengan palet energik Kuning Cerah (#FFD60A), Oranye Hangat (#F97316), aksen Merah (#D92332), dan kontras Charcoal Gelap (#111827), kartu produk membulat (rounded-2xl) dengan foto besar yang menggugah selera, cocok untuk warung makan, bakso, dimsum, dan jajanan.

modern (Modern Tegas): Header kontras gelap (#18181B) dengan teks putih, tombol aksen cerah (#D92332 / #FACC15), layout tegas dan berani, cocok untuk produk kreatif atau kerajinan.

5. Standar Komponen & Responsivitas

Mobile-First: Halaman /toko/[slug] wajib dirancang untuk layar HP terlebih dahulu (375px–430px), baru diperluas ke grid desktop (md:grid-cols-2 lg:grid-cols-3).

Kartu Produk: Wajib menampilkan rasio foto konsisten (aspect-square atau aspect-[4/3] dengan object-cover), nama produk, harga diskon + harga coret jika promo aktif, dan tombol Pesan via WA yang jelas.

State Kosong & Loading: Selalu sediakan loading indicator yang informatif saat AI Poster Studio sedang memproses gambar (estimasi 15–40 detik) agar pengguna tahu sistem sedang bekerja.