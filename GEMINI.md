# GEMINI.md — Panduan Melanjutkan Proyek SobatLokal

Dokumen ini adalah konteks kerja untuk AI coding assistant (Gemini, Codex, Claude, Cursor, dll.) yang akan melanjutkan proyek **SobatLokal**. Baca dokumen ini sampai selesai sebelum mengubah kode.

## 1. Ringkasan Proyek

SobatLokal adalah aplikasi web untuk lomba **Techcomfest 2027** dengan tema digitalisasi UMKM. Nilai utamanya: pelaku UMKM bisa langsung punya etalase online tanpa proses teknis yang rumit.

Fitur inti yang sudah berjalan:

- Direktori UMKM publik: pencarian, filter kategori, filter "Lagi Promo", filter "Sedang Buka", ranking cold-start.
- Favorit pembeli: tombol hati di kartu UMKM, tersimpan di `localStorage` (`sobatlokal:favorit`), halaman `/favorit`, tanpa tabel database.
- Etalase instan `/toko/{slug}` dengan 3 preset tema: `hangat`, `minimalis`, `modern`.
- Katalog produk + promo, tautan WhatsApp, tautan rute Google Maps.
- Ulasan pengunjung (1 ulasan per perangkat lewat localStorage) + balasan penjual.
- Dashboard UMKM: checklist onboarding, toggle buka/tutup, mini analytics, produk CRUD, pengaturan toko + live theme switcher, kartu QR PNG.
- **Poster Studio**: 4 langkah, pilih referensi desain, unggah foto produk, generate poster 1080×1350 (Canvas) + 3 caption (WA/IG/TikTok), unduh JPG, dan publikasikan ke etalase.
- Login demo sekali klik: `GET /masuk-demo` (`demo@sobatlokal.id` / `demo1234`).

Dokumen spesifikasi asli (jangan dihapus) ada di folder [`promt/`](./promt):

- `PRD.md` — kebutuhan produk dan alur pengguna.
- `Desaind.md` — arah visual, palet, tipografi, 3 tema etalase.
- `rules.md` — aturan teknis, keamanan, ketentuan lomba.
- `janganaislop.md` — daftar pantangan desain "AI slop".
- `promt.md` — prompt AI Poster Studio dan caption.

## 2. Stack Terkunci

- PHP 8.2+ / Laravel 13
- Inertia.js + React + Tailwind CSS 4 (tanpa Vue/Livewire; template root di `resources/views/app.blade.php`)
- MySQL untuk produksi; SQLite untuk pengembangan lokal
- Vite untuk build asset (`resources/js/app.jsx`)
- Gemini API (opsional, server-side saja)

Jangan menambah framework frontend baru, microservice, atau template pihak ketiga.

## 3. Cara Menjalankan

```bash
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan storage:link
npm install
npm run build
php artisan serve
```

Lokal memakai SQLite (`database/database.sqlite`). Untuk MySQL, ubah `DB_*` di `.env` lalu jalankan ulang migrasi. Seeder demo ada di `database/seeders/UmkmDemoSeeder.php` (8 UMKM, 24 produk, ulasan, analytics).

Konfigurasi AI:

```env
GEMINI_API_KEY=
AI_TEXT_MODEL=gemini-2.5-flash
AI_IMAGE_MODEL=gemini-2.5-flash-image
```

Jika `GEMINI_API_KEY` kosong, aplikasi tetap berjalan penuh: poster memakai template SVG lokal dan caption memakai fallback bahasa Indonesia. API key tidak boleh pernah dikirim ke browser.

## 4. Struktur Penting

```
app/
  Http/Controllers/      Auth, Directory, Storefront, Review, Dashboard,
                         Product, Settings, PosterStudio
  Models/                User, UmkmProfile, Product, Review, Poster,
                         AnalyticsEvent, StoreVisit, dll.
  Services/AiPosterService.php   Gemini + fallback caption/poster
  Support/helpers.php    rupiah(), media_url(), initials(), area_name()
config/umkm.php          kategori, tema, aksen, referensi poster
resources/
  css/app.css            design token & komponen Tailwind
  js/
    app.jsx              entry Inertia.js + React
    Components/          AppLayout, DashboardLayout, Storefront themes, dll.
    Pages/               Public/, Storefront/, Auth/, Dashboard/, Developer/
    lib/                 favorites.js, format.js
  views/
    app.blade.php        root HTML shell untuk Inertia.js
database/seeders/        UmkmDemoSeeder.php
promt/                   dokumen spesifikasi asli
public/images/seed/      foto demo UMKM
public/images/seed-posters/  poster demo SVG
tests/Feature/SobatLokalTest.php
```

## 5. Aturan Desain (WAJIB)

Arah: **mobile-first, editorial, hangat, manusiawi, rapi**. Referensi visual terbaru adalah mockup aplikasi SobatLokal: latar off-white/putih, aksen merah Nusantara, kartu membulat, tipografi tegas, navigasi bawah di mobile. Prototype HTML desainer ada di branch `desain` (`index.html`): hero panel crimson bergradien dengan pencarian di dalam hero + kartu fitur kaca, kategori horizontal ikon+teks, rail "UMKM baru buka", lalu grid 12 kolom berisi kartu promo (8 kolom) dan kartu peta (4 kolom).

- Komponen kunci home: `.bg-batik-crimson` (gradien merah + motif lingkaran), `.map-art`/`.map-pin` untuk peta stilasi, `.section` fluid tanpa max-width.
- Navigasi desktop mengikuti prototype: Beranda · Jelajah UMKM · Favorit · Halaman Toko · AI Poster Studio. Bottom nav mobile: Beranda, Jelajah, Favorit (tombol tengah + hitungan), Poster AI, Masuk/Akun.
- Label kategori mengikuti prototype: Makanan & Minuman, Kerajinan Tangan, Fashion & Aksesoris, Jasa & Lainnya (key config tetap `kuliner`, `kerajinan`, `fesyen`, `jasa`).
- Palet utama: off-white `#FAF9F6` / putih, tinta `#18181B`, merah brand `#D92332` (hover `#B91C1C`), blush `#FEF2F2`, amber `#F59E0B` untuk rating/promo.
- **Jangan memakai hijau/jade/emerald sebagai aksen merek, tombol, atau ilustrasi.** Satu pengecualian: status buka/tutup pada kartu dan etalase memakai hijau `emerald` untuk "Buka" dan merah untuk "Tutup", tanpa titik (dot) di badge kartu.
- Jangan memakai gradien neon ungu/biru, glassmorphism berlebihan, emoji bertebaran, atau ilustrasi 3D generik.
- Tidak boleh ada tombol/tautan mati (`href="#"`), `alert()`, lorem ipsum, atau data palsu bernama "John Doe".
- Semua teks UI berbahasa Indonesia yang santai dan jelas. Contoh: "Bikin Poster", "Toko Lagi Buka", "Pesan via WhatsApp".
- Target sentuh minimal 44px. Satu aksi utama per bagian.
- Responsif untuk 360px, 390px, 430px, tablet, dan desktop. Di mobile gunakan pola bottom navigation seperti referensi; di desktop gunakan header/nav yang lapang.
- Foto produk rasio konsisten (`aspect-square` / `4:3`), `object-cover`, `loading="lazy"` bila bawah fold.

Baca `promt/janganaislop.md` sebelum menyentuh UI.

## 6. Aturan Teknis & Keamanan

- Semua form wajib `@csrf`; method spoofing untuk PUT/DELETE.
- Validasi server-side di controller/FormRequest; pesan validasi berbahasa Indonesia (`lang/id`).
- Cek kepemilikan data sebelum update/hapus (produk, poster, balasan ulasan). Jangan percaya ID dari request.
- API key hanya di `.env`, panggilan AI hanya dari server dengan `Http::timeout(90)`.
- Upload gambar: validasi MIME/ukuran, simpan di `storage/app/public`, akses lewat `storage:link`.
- Jangan commit `.env`, database SQLite, `vendor/`, `node_modules/`, atau `public/build`.
- Jalankan `php artisan test` sebelum push. Minimal 8 feature test harus lulus.
- Setelah mengubah CSS/JS: `npm run build`. Jangan biarkan `public/hot` tertinggal.

## 7. Alur Poster Studio

1. Pilih salah satu dari 4 referensi template di `config/umkm.php`.
2. Unggah foto produk (atau pakai foto yang sudah ada).
3. Isi nama produk, harga/promo, dan catatan teks.
4. `POST /dashboard/poster-studio/generate` → JSON berisi `image` (data URL), `captions`, `template`.
5. Pratinjau di Canvas 1080×1350; teks digambar ulang oleh browser agar tidak pecah.
6. Unduh JPG atau publikasikan (`POST /dashboard/poster-studio/publish`, base64 < 8 MB).

Jika mengubah prompt AI, perbarui juga `app/Services/AiPosterService.php` dan fallback caption agar demo tetap jalan tanpa API key.

## 8. Status & Pekerjaan Berikutnya

### Catatan UI/UX React — 15 Desember 2026

Perapihan terbaru mengikuti prototype `index.html` di root, dengan fokus pada pengalaman ponsel dan fondasi layout publik:

- `resources/css/app.css`: `.section` kini memakai lebar maksimum 1440px dengan padding yang disesuaikan untuk ponsel, tablet, dan desktop. Motif batik latar dibuat lebih halus; safe area navigasi bawah tetap diperhitungkan.
- `resources/js/Components/AppLayout.jsx`: header publik memakai permukaan putih seperti prototype, tinggi header diselaraskan, dan ruang bawah konten mengikuti safe area perangkat.
- `resources/js/Pages/Public/Home.jsx`: hero dipadatkan untuk ponsel, kategori dan kontrol direktori memakai rail horizontal yang dapat digeser, kartu daftar usaha di ponsel memakai komposisi editorial dengan foto dominan, dan ajakan penjual diringkas. Direktori memakai filter di atas hasil untuk ponsel dan tablet; sidebar baru muncul pada layar lebar (`xl`).
- Pola visual yang dipertahankan: crimson SobatLokal, motif batik tipis, kategori, rail UMKM baru, kartu direktori, serta bottom navigation pada ponsel.

Verifikasi perubahan ini: `npm run build` berhasil. Beranda diperiksa langsung pada viewport 320px; tidak ditemukan overflow horizontal atau error konsol.

Sudah selesai dan teruji: migrasi penuh ke **Inertia.js + React + Tailwind CSS 4**, direktori + filter provinsi/kota, normalisasi alamat, favorit (`localStorage` + sinkronisasi DB), etalase 3 tema (path `/toko/{slug}` + wildcard subdomain), ulasan + balasan, auth + 2 akun demo (`demo@sobatlokal.id` & `pembeli@sobatlokal.id`), dashboard UMKM, produk CRUD, pengaturan/tema, QR, Poster Studio generate/publish, panel developer (`/developer`, `dev@sobatlokal.id`), SEO/GEO (`/sitemap.xml`, `robots.txt`, `llms.txt`), dan 60 feature test (60 lulus, 979 assertion). `phpunit.xml` menyetel APP_KEY khusus testing; kunci tersebut tidak digunakan di produksi.

Pembaruan UI: palet merah Nusantara (`#D92332`) dengan blush `#FEF2F2`, hijau hanya dipakai untuk status "Buka" (status "Tutup" merah), titik-titik kecil pada badge status dihapus, dan ikon memakai Lucide React. Navigasi bawah flush `md:hidden` muncul di mobile untuk halaman publik dan dashboard, kartu dibuat membulat, dan layout diuji tanpa overflow horizontal pada 390px, 768px, dan 1280px.

Data demo tidak lagi terkunci di Bandung: 8 UMKM seed tersebar di Bandung, Jakarta, Surabaya, Yogyakarta, Surakarta, Semarang, Denpasar, dan Makassar. Helper `area_name()` dan fallback alamat memakai "Indonesia", bukan "Bandung".

### Prioritas pengumpulan Techcomfest 2027

Rulebook yang diberikan menetapkan batas pengumpulan karya pada **18 Desember 2026 pukul 23.59 WIB**. Tanggal 17 Desember adalah batas pendaftaran gelombang II. Penilaian penyisihan: fungsionalitas/kinerja 30%, kesesuaian tema/solusi 25%, UI/UX/estetika 25%, dan video demo 20%.

Sebelum submit, pastikan tersedia tiga tautan yang bisa dibuka juri: web publik yang di-hosting, repository GitHub, dan video demo Google Drive dengan akses Viewer. Belum ada bukti deployment publik atau video demo pada checkout ini. Repo terhubung ke `origin`, tetapi perubahan migrasi React masih tersebar sebagai perubahan lokal yang belum dikomit.

Rekomendasi produk untuk demo: mulai dari masalah pembeli yang sulit menemukan usaha sekitar, tunjukkan pencarian/filter lalu satu etalase dan pemesanan; lanjutkan dari sisi pemilik dengan onboarding, ubah produk/promo, buat poster lokal, lalu tunjukkan analitik yang membantu keputusan. Jelaskan manfaat tiap langkah terhadap jangkauan pasar dan waktu promosi. Hindari iklan atau promosi di luar fungsi inti platform; promo UMKM merupakan fitur utama yang sesuai tema.

Dokumen `Dokumentasi Konsep & Teknis Aplikasi Web UMKM - Techcomfest 2027.pdf` yang dirujuk di Downloads hanya berisi satu halaman tanpa teks isi. Untuk keputusan produk, gunakan `promt/PRD.md`, `promt/Desaind.md`, `promt/rules.md`, dan rulebook Techcomfest yang diberikan.

Langkah rilis berikutnya: pastikan MySQL produksi, `APP_STOREFRONT_DOMAIN` serta wildcard DNS/SSL bila memakai subdomain, nonaktifkan akun demo di produksi, deploy dengan `APP_DEBUG=false`, lalu verifikasi alur pembeli dan penjual di domain publik. Aktifkan `GEMINI_API_KEY` hanya jika mode AI benar-benar diperlukan; fallback lokal sudah menjadi jalur demo.

## 9. Konvensi Kerja

- Bahasa komentar kode: Indonesia singkat atau Inggris teknis; konsisten dengan file sekitar.
- Gunakan helper yang ada (`rupiah`, `media_url`, `area_name`, `storefront_url`) daripada menduplikasi logika.
- Utamakan React (Inertia.js) + Tailwind CSS 4; jangan menambah dependensi tanpa alasan kuat.
- Setiap perubahan UI harus dicek di minimal 390px dan 1280px, tanpa error console, tanpa tautan mati.
- Jangan mengubah data seed menjadi nama/angka fiktif yang tidak realistis; gunakan UMKM Indonesia yang masuk akal.
