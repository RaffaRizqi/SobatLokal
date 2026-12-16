# SobatLokal

SobatLokal adalah aplikasi web yang membantu pembeli menemukan UMKM lokal, melihat katalog dan promo, lalu menghubungi penjual. Pemilik usaha dapat mengelola etalase, pesanan, transaksi kasir, dan materi promosi dari satu dashboard.

## Sub-Tema & SDG

- **Kompetisi:** Techcomfest 2027 — Web Application
- **Sub-Tema:** Economy & Digital Empowerment (UMKM/Ekonomi Kreatif)
- **SDG terkait:** SDG 8 — Pekerjaan Layak dan Pertumbuhan Ekonomi

## Tautan Penting

- **Live Demo:** Belum tersedia.
- **Video Demo:** Belum tersedia.
- **Repository:** https://github.com/RaffaRizqi/SobatLokal

Lengkapi tautan live demo dan video sebelum pengumpulan. Batas akhir pengumpulan adalah **18 Desember 2026 pukul 23.59 WIB**.

## Fitur Utama

- **Jelajah UMKM:** Cari usaha lokal berdasarkan kategori, lokasi, status buka, dan promo.
- **Etalase digital:** Tampilkan katalog, harga, ulasan, jam operasional, dan lokasi usaha.
- **Interaksi pembeli:** Hubungi penjual lewat WhatsApp, simpan toko favorit, dan lacak pesanan.
- **Manajemen usaha:** Kelola profil, produk, promo, pesanan, serta jam operasional dari dashboard.
- **Kasir digital:** Catat transaksi, kelola akun kasir, dan cetak struk.
- **Promosi usaha:** Buat poster dan caption promosi serta bagikan etalase lewat tautan atau kartu QR.

## Teknologi yang Digunakan

- **Backend:** Laravel 13, PHP 8.3+
- **Frontend:** React 19, Inertia.js 3, JavaScript, Tailwind CSS 4
- **Build tool:** Vite 8
- **Database:** SQLite untuk pengembangan lokal; MySQL tersedia untuk deployment
- **AI opsional:** Gemini API untuk Poster Studio; alur lokal tetap tersedia tanpa API key.

## Menjalankan secara Lokal

### Prasyarat

PHP 8.3+, Composer, Node.js yang kompatibel dengan Vite 8, serta ekstensi PHP `pdo_sqlite`, `mbstring`, dan `gd`.

### Instalasi

```powershell
git clone https://github.com/RaffaRizqi/SobatLokal.git
cd SobatLokal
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

Buka `http://127.0.0.1:8000`. Untuk pengembangan frontend, jalankan `npm run dev` di terminal terpisah.

### Akun Demo Lokal

Akun ini dibuat oleh seeder untuk demonstrasi lokal:

| Peran | Email | Kata sandi |
| --- | --- | --- |
| Pemilik UMKM | `demo@sobatlokal.id` | `demo1234` |
| Pembeli | `pembeli@sobatlokal.id` | `demo1234` |
| Kasir | `kasir@sobatlokal.id` | `kasir1234` |

Jalankan `php artisan db:seed` setelah migrasi jika perlu membuat ulang data demo.

## Tim Pengembang

- **Daffa** — UI/UX Designer
- **Raffa** — Full-Stack Developer
- **Rezalati** — Penggagas ide

## Penggunaan AI

Gemini API dapat digunakan secara opsional pada Poster Studio. API key disimpan di sisi server dan tidak dikirim ke browser. Tim bertanggung jawab memahami dan dapat menjelaskan kode serta menjaga keamanan data pengguna.

Atur konfigurasi berikut di `.env` untuk mengaktifkan integrasi Gemini:

```dotenv
GEMINI_API_KEY=
AI_TEXT_MODEL=gemini-3.5-flash-lite
AI_IMAGE_MODEL=gemini-2.5-flash-image
```

## Catatan Deployment

- Arahkan document root server ke direktori `public/`.
- Gunakan HTTPS, set `APP_ENV=production`, `APP_DEBUG=false`, dan isi `APP_URL` sesuai domain.
- Konfigurasikan database produksi dan jalankan migrasi dengan `php artisan migrate --force`.
- Jalankan `npm ci` dan `npm run build` untuk membangun aset frontend.
- Matikan login demo di produksi dengan `APP_DEMO_ENABLED=false`.
- Pastikan `storage/` dan `bootstrap/cache/` dapat ditulis oleh proses web server.
