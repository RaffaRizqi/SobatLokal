# SobatLokal

Direktori UMKM lokal, etalase digital instan, dan Poster Studio dalam satu aplikasi. Dibuat untuk **Techcomfest 2027 — Sub-Tema 2: Ekonomi & Pemberdayaan Digital**.

Pembeli bisa menemukan warung, jasa, dan kerajinan dari berbagai kota di Indonesia, melihat katalog dan promo, lalu memesan langsung lewat WhatsApp. Pemilik usaha mendapat etalase sendiri dalam hitungan menit, lengkap dengan poster promosi dan caption siap unggah.

## Fitur

Tampilan mobile-first dengan navigasi bawah, palet merah Nusantara, dan kartu yang ramah sentuh. Semua halaman responsif dari 360px sampai desktop.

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

- Laravel 13 + Blade
- Tailwind CSS 4
- Alpine.js + JavaScript vanilla
- MySQL untuk produksi, SQLite untuk pengembangan lokal
- `simplesoftwareio/simple-qrcode` untuk kartu QR
- Gemini API opsional untuk poster dan caption; tanpa API key semuanya tetap berjalan dengan mesin lokal

## Menjalankan di lokal

Prasyarat: PHP 8.3+, Composer, Node.js 20+, dan ekstensi PHP `gd`, `pdo_sqlite`, `mbstring`.

```bash
composer install
npm install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate --seed
php artisan storage:link
npm run build
php artisan serve
```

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
app/Http/Controllers/       Auth, Directory, Storefront, Dashboard, Product, Review, Settings, PosterStudio
app/Services/               DiscoveryRankingService, AiPosterService
app/Models/                 User, UmkmProfile, Product, PosterBlog, Review
resources/views/public/     Beranda + direktori
resources/views/storefront/ Tema minimalis, hangat, modern + partial ulasan/poster
resources/views/dashboard/  Ringkasan, produk, ulasan, pengaturan, kartu QR, Poster Studio
resources/js/               Alpine components, poster-studio.js, qr-card.js
database/seeders/           UmkmDemoSeeder (8 UMKM realistis)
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
