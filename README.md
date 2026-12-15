# SobatLokal

Direktori UMKM lokal, etalase digital instan, dan Poster Studio dalam satu aplikasi. Dibuat untuk **Techcomfest 2027 — Sub-Tema 2: Ekonomi & Pemberdayaan Digital**.

Pembeli bisa menemukan warung, jasa, dan kerajinan dari berbagai kota di Indonesia, melihat katalog dan promo, lalu memesan langsung lewat WhatsApp. Pemilik usaha mendapat etalase sendiri dalam hitungan menit, lengkap dengan poster promosi dan caption siap unggah.

## Fitur

Antarmuka mobile-first dengan navigasi bawah, palet merah Nusantara, filter yang nyaman disentuh, dan tata letak yang menyesuaikan layar ponsel, tablet, serta desktop.

**Untuk pembeli**
- Direktori UMKM dengan pencarian, filter kategori, `Lagi promo`, dan `Sedang buka`.
- Urutan pintar: promo aktif, jarak (jika lokasi diizinkan), rating, dan usaha baru.
- Etalase dengan 3 tema pilihan pemilik: Minimalis Bersih, Kuliner Hangat, Modern Tegas.
- Katalog produk, promo, galeri poster, ulasan pembeli, dan balasan pemilik.
- Tombol pesan WhatsApp dengan teks otomatis, rute Google Maps, dan pelacakan klik.
- Satu ulasan per perangkat (disimpan di `localStorage`) agar penilaian tetap jujur.

**Untuk pemilik UMKM**
- Dashboard dengan checklist onboarding, status buka/tutup, dan statistik kunjungan, klik WhatsApp, serta klik Maps.
- CRUD produk + foto, harga normal, dan harga promo.
- Pengaturan profil, lokasi, peta, tema etalase, dan warna aksen dengan pratinjau langsung.
- Kartu QR siap cetak dan unduh PNG.
- **Poster Studio 4 langkah**: pilih gaya → unggah foto produk → dapat 3 caption (WhatsApp/Instagram/TikTok) → terbitkan ke etalase.
- Poster bisa diunduh sebagai JPG 1080 × 1350 atau langsung dipublikasikan.

## Tumpukan teknologi

- Laravel 13 + Inertia.js + React
- Tailwind CSS 4 + Vite
- PHP 8.3+
- MySQL untuk produksi, SQLite untuk pengembangan lokal
- `simplesoftwareio/simple-qrcode` untuk kartu QR
- Gemini API opsional untuk poster dan caption; tanpa API key semuanya tetap berjalan dengan mesin lokal

## Menjalankan di lokal

Prasyarat: PHP 8.3+, Composer, Node.js yang kompatibel dengan Vite 8, dan ekstensi PHP `gd`, `pdo_sqlite`, `mbstring`.

Di PowerShell pada Windows:

```bash
composer install
npm install
Copy-Item .env.example .env
php artisan key:generate
New-Item -ItemType File -Path database/database.sqlite -Force
php artisan migrate --seed
php artisan storage:link
npm run build
php artisan serve
```

Di macOS/Linux, ganti perintah penyalinan dan pembuatan SQLite dengan `cp .env.example .env` dan `touch database/database.sqlite`.

Buka `http://localhost:8000`.

### Akun demo

- Halaman masuk cepat: **`/masuk-demo`**
- Email: `demo@sobatlokal.id`
- Kata sandi: `demo1234`

Akun demo mengelola **Kopi Sudut Gang** dan sudah berisi produk, promo, poster, ulasan, serta data analitik. Delapan UMKM contoh lain juga tersedia dengan kata sandi yang sama.

### AI Poster Studio (opsional)

Tanpa konfigurasi tambahan, Poster Studio memakai template lokal dan penyusun caption bahasa Indonesia. Untuk mengaktifkan Gemini:

```env
GEMINI_API_KEY=isi-kunci-kamu
AI_TEXT_MODEL=gemini-2.5-flash
AI_IMAGE_MODEL=gemini-2.5-flash-image
```

Kunci hanya dibaca di server melalui `config/services.php`; tidak pernah dikirim ke browser. Permintaan API memakai timeout 90 detik dan menurun dengan aman ke mesin lokal bila gagal.

## Struktur penting

```
app/Http/Controllers/       Halaman publik, toko, auth, dashboard, dan developer
app/Services/               Ranking direktori dan layanan poster
app/Models/                 User, UmkmProfile, Product, PosterBlog, Review, Order
resources/views/app.blade.php Shell HTML Inertia.js
resources/js/Pages/          Halaman React: Public, Storefront, Auth, Dashboard, Developer
resources/js/Components/     Layout, tema toko, ulasan, dan komponen bersama
resources/js/lib/            Favorit, format data, dan motion
resources/css/app.css        Token desain dan komponen Tailwind
database/seeders/            UMKM demo untuk alur pembeli dan penjual
public/images/seed/         Foto produk contoh
public/images/seed-posters/ Poster contoh untuk galeri awal
```

## Catatan keamanan

- Semua form memakai CSRF token dan validasi sisi server.
- Produk, poster, dan ulasan memiliki pemeriksaan kepemilikan sebelum diubah atau dihapus.
- Unggahan dibatasi tipe gambar dan ukuran 5 MB.
- Poster hasil kanvas divalidasi sebagai data URL PNG/JPEG sebelum disimpan.
- Halaman ulasan dan pembuatan poster dibatasi dengan rate limiter.
- API key hanya berada di `.env` dan dibaca lewat konfigurasi server.

## Deployment

1. Arahkan document root ke folder `public/`.
2. Atur `.env` produksi:
   ```env
   APP_ENV=production
   APP_DEBUG=false
   APP_URL=https://domainkamu.id
   APP_TIMEZONE=Asia/Jakarta
   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=sobatlokal
   DB_USERNAME=...
   DB_PASSWORD=...
   ```
3. Jalankan:
   ```bash
   composer install --no-dev --optimize-autoloader
   php artisan migrate --force --seed
   php artisan storage:link
   npm ci && npm run build
   php artisan config:cache
   php artisan route:cache
   php artisan view:cache
   ```
4. Pastikan folder `storage/` dan `bootstrap/cache/` dapat ditulis web server.
5. Gunakan HTTPS agar clipboard dan geolocation bekerja penuh di browser modern.

## Kredit aset

- Foto contoh: [Unsplash](https://unsplash.com) — dipakai untuk keperluan demo.
- Font: Plus Jakarta Sans dan Inter (SIL Open Font License), disajikan mandiri dari `public/fonts`.
- Poster contoh dan ilustrasi antarmuka dibuat khusus untuk proyek ini.

## Lisensi

Kode aplikasi ini dibuat untuk keperluan kompetisi Techcomfest 2027. Laravel dan paket pihak ketiga tetap mengikuti lisensi masing-masing.
