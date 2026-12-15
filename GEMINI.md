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
- Blade + Tailwind CSS 4
- Alpine.js + vanilla JS (tanpa React/Vue/Livewire)
- MySQL untuk produksi; SQLite untuk pengembangan lokal
- Vite untuk build asset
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
  js/                    poster-studio.js, qr-card.js, app.js
  views/
    directory/           beranda + direktori
    storefront/themes/   hangat, minimalis, modern
    dashboard/           index, products, reviews, settings, qr, poster
    auth/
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

Sudah selesai dan teruji: direktori + filter, etalase 3 tema, ulasan + balasan, auth demo, dashboard, produk CRUD, pengaturan/tema, QR, Poster Studio generate/publish, feature test, README.

Pembaruan UI: palet merah Nusantara (`#D92332`) dengan blush `#FEF2F2`, hijau hanya dipakai untuk status "Buka" (status "Tutup" merah), titik-titik kecil pada badge status dihapus, dan ikon sparkles/AI diganti ikon netral (image/package). Navigasi bawah muncul di mobile untuk halaman publik dan dashboard, kartu dibuat membulat, dan layout diuji tanpa overflow horizontal pada 360/390/430/768/1024/1280/1440/1920px.

Data demo tidak lagi terkunci di Bandung: 8 UMKM seed tersebar di Bandung, Jakarta, Surabaya, Yogyakarta, Surakarta, Semarang, Denpasar, dan Makassar. Helper `area_name()` dan fallback alamat memakai "Indonesia", bukan "Bandung".

Langkah berikutnya: finalisasi konten demo, uji perangkat nyata, lalu deploy ke hosting (deadline 18 Desember 2026).

### Pekerjaan lanjutan (untuk sesi Gemini berikutnya)

1. **Peran pengguna.** Saat ini hanya ada dua peran nyata: pemilik UMKM (`users` + `umkm_profiles`) dan pembeli anonim (favorit/ulasan disimpan di perangkat). Belum ada peran developer/admin. Jika diminta, tambahkan kolom `role` pada `users` (`umkm`, `pembeli`, `developer`), middleware otorisasi, dan panel developer untuk moderasi UMKM serta statistik platform. Jangan mengubah alur demo `GET /masuk-demo` tanpa memperbarui semua feature test.
2. **Skala nasional.** Seed multi-kota sudah ada; pekerjaan lanjutan: filter kota/provinsi di direktori, pencarian berbasis koordinat lintas kota, dan normalisasi alamat (jalan, kecamatan, kota, provinsi).
3. **Konten.** Ganti foto seed Bandung-spesifik bila perlu, dan pastikan copy tidak menyebut satu kota saja.
4. **Favorit.** Masih `localStorage`; jika ingin sinkron antar perangkat, perlu tabel `favorites` + migrasi (belum dikerjakan).

## 9. Konvensi Kerja

- Bahasa komentar kode: Indonesia singkat atau Inggris teknis; konsisten dengan file sekitar.
- Gunakan helper yang ada (`rupiah`, `media_url`, `area_name`) daripada menduplikasi logika.
- Utamakan Blade + Tailwind; jangan menambah dependensi tanpa alasan kuat.
- Setiap perubahan UI harus dicek di minimal 390px dan 1280px, tanpa error console, tanpa tautan mati.
- Jangan mengubah data seed menjadi nama/angka fiktif yang tidak realistis; gunakan UMKM Indonesia yang masuk akal.
