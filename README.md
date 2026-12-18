# SobatLokal

SobatLokal adalah aplikasi web yang membantu pembeli menemukan UMKM lokal, melihat katalog dan promo, lalu menghubungi penjual. Pemilik usaha dapat mengelola etalase, pesanan, transaksi kasir, dan materi promosi dari satu dashboard.

## Sub-Tema & SDG

- **Kompetisi:** Web Application Competition — TECHCOMFEST 2027 (UKM Polytechnic Computer Club, Politeknik Negeri Semarang)
- **Tema Utama:** *CHAMPIONS OF THE DEEP: Pioneer of Ultimate Tech Core*
- **Tema Web Application:** *Dive into the Ultimate Tech Core of Digital Innovation*
- **Sub-Tema:** **Sub-Tema 2 — Economy & Digital Empowerment (UMKM/Ekonomi Kreatif)** (*Driving Local Economic Growth through Web Innovation*)
- **SDG Terkait:** **SDG 8 — Decent Work and Economic Growth**

## Tautan Pengumpulan Karya

- **Tautan Web (Hosting Publik):** https://sobatlokal.biz.id
- **Repository GitHub:** https://github.com/RaffaRizqi/SobatLokal
- **Video Demo (Google Drive):** https://drive.google.com/file/d/1YZcOiBWxO0ZsUySyZ3AAX1KPdrCUL_8f/view?usp=sharing

> Batas akhir pengumpulan karya babak penyisihan: **18 Desember 2026 pukul 23.59 WIB**.

## Fitur Utama & Pemisahan 4 Role

Aplikasi ini memisahkan hak akses menjadi **4 peran (`role`)**: `pembeli`, `umkm`, `kasir`, dan `developer`.

- **Jelajah UMKM & Peta Lokasi:** Cari usaha lokal berdasarkan kategori, kota/provinsi, status buka live, dan promo, lengkap dengan sematan Google Maps.
- **Etalase Digital Instan:** Tampilkan katalog, harga, ulasan, jam operasional, poster promosi, dan tautan WhatsApp / pemesanan online.
- **Interaksi Pembeli (`pembeli`):** Simpan toko favorit, beri ulasan, dan lacak pesanan.
- **Dashboard Pemilik Usaha (`umkm`):** Kelola profil/logo/sampul toko, produk & stok, pesanan, balasan ulasan, analitik & **grafik penjualan POS (Chart.js)**, monitoring & manajemen akun kasir, serta **AI Asisten UMKM**.
- **Kasir Digital / POS (`kasir` & `umkm`):** Antarmuka kasir terpisah di `/kasir` untuk mencatat transaksi fisik (Tunai/QRIS statis/Transfer/E-wallet), hitung kembalian otomatis, cetak struk, dan void transaksi hari yang sama.
- **AI Poster Studio:** Buat poster promosi dan 3 caption (WhatsApp/Instagram/TikTok) lalu publikasikan langsung ke etalase.
- **Panel Developer (`developer`):** Ringkasan platform, manajemen pengguna, pesanan, dan laporan di `/developer`.

## Teknologi yang Digunakan

- **Backend:** Laravel 13, PHP 8.3+
- **Frontend:** React 19, Inertia.js 3, JavaScript, Tailwind CSS 4, Chart.js, Lucide React
- **Build Tool:** Vite 8
- **Database:** SQLite untuk pengembangan lokal; MySQL / MariaDB untuk produksi
- **AI (Server-Side):** Gemini API (`gemini-3.5-flash-lite` & `gemini-2.5-flash-image`) untuk AI Asisten UMKM & Poster Studio, dengan fallback lokal saat API key tidak diisi.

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

### Akun Demo

Akun ini dibuat oleh seeder untuk pengujian dan demonstrasi:

| Peran | Email | Kata sandi | Masuk Cepat |
| --- | --- | --- | --- |
| Pemilik UMKM | `demo@sobatlokal.id` | `demo1234` | `/masuk-demo` |
| Pembeli | `pembeli@sobatlokal.id` | `demo1234` | `/masuk-demo-user` |
| Kasir | `kasir@sobatlokal.id` | `kasir1234` | `/masuk-demo-kasir` |
| Developer | `dev@sobatlokal.id` | `dev1234` | `/masuk` |

Jalankan `php artisan db:seed` setelah migrasi jika perlu membuat ulang data demo.

## Tim Pengembang

- **Daffa** — UI/UX Designer
- **Raffa** — Full-Stack Developer
- **Rezalati** — Penggagas ide

## Penggunaan AI (Sesuai Ketentuan Rulebook)

Gemini API digunakan secara server-side pada fitur **AI Asisten UMKM** dan **AI Poster Studio**. API key hanya disimpan di `.env` server dan tidak pernah dikirim ke browser. Sesuai ketentuan Rulebook Techcomfest 2027, tim bertanggung jawab penuh atas keamanan data pengguna serta memahami dan siap menjelaskan kode maupun bagian yang dibantu AI saat tahap verifikasi.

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
