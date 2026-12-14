Aturan Teknis, Arsitektur & Ketentuan Lomba

1. Tech Stack Wajib (Terkunci untuk Sprint 5 Hari)

Bahasa Utama: PHP 8.2+ (Laravel) — arsitektur monolith agar cepat, stabil, dan minim drama integrasi.

Frontend: Laravel Blade + Tailwind CSS.

Interaktivitas: Livewire atau sedikit Alpine.js / Vanilla JS (hanya untuk pratinjau foto, tombol salin caption, toggle cepat, dan loading state AI).

Database & Storage: MySQL lokal + penyimpanan file di storage/app/public (php artisan storage:link).

Hosting: VPS atau cPanel aktif 24 jam (tanpa sleep) dengan SSL/HTTPS aktif.

2. Kepatuhan Rulebook Techcomfest 2027

Orisinalitas: Karya harus orisinal, belum pernah dipublikasikan atau dilombakan sebelumnya.

Larangan Mutlak: Dilarang menggunakan template jadi, website builder (Wix, WordPress, dll.), serta dilarang memuat unsur SARA, pornografi, atau pelanggaran hukum.

Monorepo GitHub: Seluruh kode sumber berada dalam 1 repository GitHub.

Keamanan Penggunaan AI:

Semua API Key AI wajib disimpan di berkas .env dan hanya dipanggil dari sisi server Laravel (Http::timeout(90)), dilarang keras mengekspos key di frontend/JS.

Setiap anggota tim wajib memahami alur kode yang dibuat (termasuk bagian yang dibantu AI) untuk verifikasi juri saat final.

Kelengkapan Pengumpulan (Maksimal 18 Desember 2026, 23.59 WIB):

Tautan Google Drive Video Demo (akses Anyone with the link: Viewer).

Tautan Web yang sudah di-hosting dan dapat diakses publik.

Tautan Repository GitHub.

3. Standar Kode & Konfigurasi Server

Konfigurasi PHP (VPS/cPanel):

max_execution_time = 120 (mencegah timeout saat generate poster AI).

upload_max_filesize = 10M dan post_max_size = 12M.

Validasi Input: Semua form upload gambar wajib divalidasi (image|mimes:jpg,jpeg,png,webp|max:5120).

Keamanan Dasar: Gunakan CSRF token (@csrf) di semua form, hindari {!! $raw !!} untuk input user (cegah XSS), dan selalu gunakan Eloquent/Query Builder (cegah SQL Injection).

Penamaan Route & Controller: Gunakan konvensi RESTful Laravel yang jelas (StorefrontController, ProductController, PosterStudioController, ReviewController).

4. Alur Kerja Git Tim (3 Orang)

Branch utama: main (selalu dalam kondisi stabil dan siap deploy).

Branch kerja per fitur/peran: feat/backend-ai, feat/frontend-ui, feat/dashboard-qa.

Lakukan git pull origin main sebelum mulai bekerja setiap hari dan hindari mengedit file Blade yang sama secara bersamaan tanpa koordinasi.