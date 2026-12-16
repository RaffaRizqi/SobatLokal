# SobatLokal

SobatLokal adalah aplikasi web untuk membantu UMKM lokal menjangkau pembeli di sekitarnya. Pembeli dapat menemukan usaha, melihat katalog dan promo, lalu menghubungi penjual melalui WhatsApp. Pemilik usaha dapat mengelola etalase, pesanan, transaksi kasir, dan materi promosi dari satu dashboard.

> **Kompetisi:** Techcomfest 2027, Web Application, Sub-Tema 2: *Economy & Digital Empowerment (UMKM/Ekonomi Kreatif)*. Solusi ini mendukung SDG 8, pekerjaan layak dan pertumbuhan ekonomi.

## Tautan pengumpulan

Rulebook meminta tautan video demo Google Drive, aplikasi yang sudah di-hosting dan dapat diakses publik, serta repository GitHub. Video Drive harus dapat dibuka oleh panitia dan juri dengan akses viewer.

- **Aplikasi publik:** belum tersedia.
- **Video demo:** belum tersedia.
- **Repository source code:** https://github.com/RaffaRizqi/SobatLokal

Lengkapi tautan aplikasi dan video sebelum mengumpulkan karya melalui situs Techcomfest. Batas pengumpulan pada rulebook adalah **18 Desember 2026 pukul 23.59 WIB**.

## Tim

| Nama | Peran |
| --- | --- |
| Daffa | UI/UX Designer |
| Raffa | Full-Stack Developer |
| Rezalati | Penggagas ide |

## Fitur aplikasi

### Untuk pembeli

- Cari dan jelajahi UMKM berdasarkan kategori, lokasi, status buka, dan promo.
- Buka etalase usaha untuk melihat produk, harga, ulasan, jam operasional, dan lokasi.
- Hubungi penjual melalui WhatsApp atau buka petunjuk arah melalui Google Maps.
- Simpan toko favorit dan lacak pesanan.

### Untuk pemilik usaha dan kasir

- Kelola profil usaha, katalog produk, promo, jam operasional, dan tampilan etalase.
- Kelola pesanan dan lihat ringkasan aktivitas toko.
- Catat transaksi langsung melalui fitur kasir dan cetak struk.
- Buat akun kasir yang terhubung ke usaha.
- Buat poster promosi dan caption untuk kanal sosial.
- Bagikan etalase melalui tautan dan kartu QR.

## Teknologi

- Laravel 13 dan PHP 8.3+
- Inertia.js 3, React 19, dan JavaScript
- Tailwind CSS 4 dan Vite 8
- SQLite untuk pengembangan lokal; MySQL dapat digunakan untuk deployment
- Gemini API opsional untuk fitur Poster Studio. Aplikasi tetap menyediakan alur lokal saat API key tidak tersedia.

## Menjalankan secara lokal

Prasyarat: PHP 8.3+, Composer, Node.js yang kompatibel dengan Vite 8, serta ekstensi PHP `pdo_sqlite`, `mbstring`, dan `gd`.

Di PowerShell:

```powershell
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

Buka `http://127.0.0.1:8000`.

### Akun demo lokal

Akun berikut dibuat oleh seeder untuk demonstrasi lokal:

| Peran | Email | Kata sandi |
| --- | --- | --- |
| Pemilik UMKM | `demo@sobatlokal.id` | `demo1234` |
| Pembeli | `pembeli@sobatlokal.id` | `demo1234` |
| Kasir | `kasir@sobatlokal.id` | `kasir1234` |

Jalankan `php artisan db:seed` setelah migrasi untuk membuat data demo.

## Struktur kode

```text
app/Http/Controllers/       Endpoint dan alur aplikasi Laravel
app/Models/                 Model data aplikasi
app/Services/               Layanan bisnis
database/migrations/        Struktur basis data
database/seeders/           Data demonstrasi
resources/js/Pages/         Halaman React
resources/js/Components/    Komponen dan layout bersama
resources/css/app.css       Gaya dan token antarmuka
resources/views/app.blade.php  Shell Inertia untuk aplikasi React
routes/web.php              Rute web
```

## Konfigurasi opsional Poster Studio

Isi variabel berikut di `.env` untuk mengaktifkan integrasi Gemini:

```dotenv
GEMINI_API_KEY=
AI_TEXT_MODEL=gemini-2.5-flash
AI_IMAGE_MODEL=gemini-2.5-flash-image
```

API key dibaca di sisi server melalui konfigurasi Laravel dan tidak dikirim ke browser.

## Catatan deployment

- Arahkan document root server ke direktori `public/`.
- Gunakan HTTPS dan set `APP_ENV=production`, `APP_DEBUG=false`, serta `APP_URL` sesuai domain.
- Konfigurasikan koneksi database produksi dan jalankan migrasi dengan `php artisan migrate --force`.
- Jalankan `npm ci` dan `npm run build` untuk menghasilkan aset frontend produksi.
- Matikan login demo di lingkungan produksi dengan `APP_DEMO_ENABLED=false`.
- Pastikan `storage/` dan `bootstrap/cache/` dapat ditulis oleh proses web server.

## Kesesuaian rulebook

Rulebook mengizinkan penggunaan React, Laravel, dan Tailwind CSS, serta melarang website builder dan template siap pakai. Penggunaan AI diperbolehkan selama tim memahami dan dapat menjelaskan kode, serta bertanggung jawab atas keamanan data. Source code aplikasi tersedia di repository ini untuk proses penilaian dan verifikasi.
