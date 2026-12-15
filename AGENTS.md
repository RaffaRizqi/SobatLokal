# AGENTS.md — Prompt Kerja: Hidupkan SobatLokal (Animasi, Maps, Kasir, Foto Profil)

Dokumen ini adalah **instruksi kerja untuk agen coding** yang mengerjakan repo ini.
Baca dulu `GEMINI.md` (aturan desain & produk), lalu kerjakan item di bawah **berurutan**:
P0 → P4. Setiap item harus lulus *Definition of Done* sebelum lanjut.

Progres wajib dicatat di `AGENTS_DOK.md` (lihat bagian **Cara Melapor**).

---

## 0. Konteks Teknis

- Stack: Laravel 11 + Inertia.js v3 + React 19 + Tailwind CSS v4 (`resources/css/app.css`, `@theme` token).
- Tidak boleh menambah dependency/framework baru. Animasi hanya CSS + `IntersectionObserver`.
  Ikon tetap `lucide-react`, format uang tetap `resources/js/lib/format.js` (`rupiah`, `initials`).
- Halaman = `resources/js/Pages/**`, komponen bersama = `resources/js/Components/**`.
- Routing: `routes/web.php`. Dashboard UMKM: prefix `/dashboard`, middleware `auth` + `role:umkm`.
- Upload file yang sudah ada contohnya: `app/Http/Controllers/ProductController.php`
  (`$request->file('image')->store('products', 'public')`, validasi `image|mimes:jpg,jpeg,png,webp|max:5120`,
  hapus file lama lewat `Storage::disk('public')->delete()`). **Ikuti pola ini**, jangan bikin pola baru.
- SQLite lokal. Seed/demo: `/masuk-demo` (UMKM `demo@sobatlokal.id` / `demo1234`).
- Model inti: `UmkmProfile`, `Product`, `Review`, `Order`, `OrderItem`, `Favorite`, `User`.
- Catatan skema saat ini:
  - `umkm_profiles` **belum** punya kolom foto/logo → butuh migration baru.
  - `products` **belum** punya stok/SKU/satuan → butuh migration baru.
  - `orders` khusus pesanan pembeli online (nama/telepon wajib) → **jangan** dipakai untuk transaksi kasir.
  - `coverImage()` di `UmkmProfile` mengambil foto produk pertama — setelah ada upload foto toko, ubah prioritasnya.

### Aturan desain yang tidak boleh dilanggar
- Palet: kanvas `#FAF9F7`, tinta `#18181B`, merah brand `#D92332` (hover `#B91C1C`), blush `#FEF2F2`, amber untuk rating/promo.
- Hijau **hanya** untuk status "Buka". Dilarang gradien neon ungu/biru, glassmorphism berlebihan, emoji bertebaran, ilustrasi 3D generik.
- Tanpa overflow horizontal di 360/390/768/1280. Tanpa console error. Tanpa link mati (`href="#"`).
- Semua copy interface berbahasa Indonesia, sapaan "kamu", angka uang lewat `rupiah()`.
- `prefers-reduced-motion: reduce` wajib mematikan animasi non-esensial.

---

## P0 — Animasi: loading masuk + scroll reveal

### P0.1 Splash / loading masuk
Sekarang: `resources/js/app.jsx` hanya memakai progress bar tipis Inertia (warna brand). Tidak ada animasi masuk.

Kerjakan:
1. Buat `resources/js/Components/BootSplash.jsx` (logo wordmark + garis progres brand + tagline singkat).
2. Tampilkan **sekali per sesi** (`sessionStorage['sobatlokal:booted']`), durasi **maks 450 ms**, lalu fade-out 200 ms.
   - Jangan pernah menahan render konten: konten halaman sudah ter-mount di belakang overlay.
   - Jika `prefers-reduced-motion` aktif atau sesi sudah ditandai → jangan tampil sama sekali (tanpa flash).
   - Jangan tampil di navigasi Inertia berikutnya (cukup progress bar tipis).
3. Tambahkan transisi halaman halus: wrapper di `AppLayout` yang memberi `key` per URL + animasi
   `fade-slide` 180–240 ms. Tidak boleh menggeser layout (pakai opacity/transform saja).
4. Skeleton loading untuk daftar yang bergantung data (beranda direktori, jelajah, katalog etalase):
   kartu abu dengan `animate-pulse`, tampil saat `router.reload`/filter berjalan.

**Terima kasih kalau tidak:** splash > 600 ms, overlay yang menutup tombol, animasi berulang tiap klik menu.

### P0.2 Scroll reveal
Sebelumnya `.motion-reveal` punya state tersembunyi yang membuat section bisa tidak pernah muncul. Sekarang class-nya hanya animasi saat mount, jadi belum ada animasi scroll.

Kerjakan `resources/js/lib/useReveal.js` + class `.reveal` / `.is-visible`:
- **Default terlihat tanpa JS** (opacity 1). JS menambahkan class `reveal-ready` ke `<html>`, baru elemen diberi state awal.
- Satu `IntersectionObserver` global (`rootMargin: '0px 0px -12% 0px'`, `threshold: 0.12`), `unobserve` setelah tampil.
- Stagger maksimal 80 ms per item, maksimal 6 item per grup.
- Re-init pada `router.on('navigate')` dan `popstate`; bersihkan observer saat unmount.
- Kalau `prefers-reduced-motion` atau `IntersectionObserver` tidak ada → semua langsung terlihat.
- Terapkan ke section beranda (kategori, UMKM baru, promo/peta, direktori, testimoni), jelajah, promo, favorit.

**Jangan:** scroll-hijacking, parallax berat, animasi pada `scroll` event (bikin janky di HP murah).

---

## P1 — Buang "kartu dalam kartu" / "tabel dalam tabel" di mobile

Masalah nyata: `Pages/Dashboard/Orders.jsx` membungkus `card` → blok `rounded-xl bg-canvas` → kotak `border` lagi.
`Pages/Developer/*` memakai `<table>` yang di-scroll horizontal. Di HP terlihat seperti tabel di dalam tabel.

Kerjakan:
1. Buat `resources/js/Components/DataList.jsx` (atau `ListRow`) sebagai pola bersama:
   - **Mobile (<768px):** satu kolom, tiap baris = judul + 1 baris meta + aksi; pemisah `divide-y border-line`;
     tanpa border ganda, tanpa `overflow-x-auto`, tanpa tabel.
   - **Desktop (≥768px):** `<table>` rapi dengan header sticky, zebra halus, kolom angka `tabular-nums` rata kanan.
   - Label kolom di mobile memakai `<dl>`-style (`text-[10px] uppercase text-muted`), bukan header tabel.
2. Terapkan di: `Dashboard/Orders.jsx`, `Dashboard/Reviews.jsx`, `Dashboard/Products/Index.jsx`,
   `Developer/Orders.jsx`, `Developer/Users.jsx`, `Developer/Reports.jsx`.
3. Kurangi nesting: maksimal **dua level** visual (halaman → item). Blok detail di dalam item pakai
   pemisah garis, bukan kartu baru. Hilangkan `rounded-xl` + `bg-canvas` + `border` bertumpuk.
4. Cek ulang di 360/390: `document.documentElement.scrollWidth === clientWidth`, target sentuh ≥44px.

---

## P2 — Maps asli terintegrasi

Sekarang: beranda memakai peta stilasi dekoratif, `LocationCard` etalase baru memuat iframe Google setelah klik.
Belum ada peta nyata di beranda/jelajah, dan belum ada pemilih koordinat.

Kerjakan:
1. Buat `resources/js/Components/MapEmbed.jsx`:
   - Sumber: `maps_embed_url` milik toko bila ada; jika tidak, susun
     `https://www.google.com/maps?q=<lat>,<lng>&z=16&output=embed` (tanpa API key).
   - `loading="lazy"`, `referrerPolicy="no-referrer-when-downgrade"`, `title` deskriptif, aspect-ratio tetap
     (16:10 di HP, 16:9 di desktop) supaya tidak ada CLS.
   - Mode `clickToLoad` untuk beranda (placeholder + tombol "Lihat peta interaktif") agar iframe tidak
     membebani first paint. Selalu sediakan tautan "Buka di Google Maps".
2. Beranda: ganti peta stilasi dengan `MapEmbed` (kota terpilih / toko unggulan) + daftar toko
   dengan tombol rute seperti sekarang. Jangan hapus daftar — peta saja tidak cukup untuk aksesibilitas.
3. Etalase: pakai `MapEmbed` (bukan iframe manual), pertahankan tombol "Lihat peta interaktif".
4. Dashboard → Pengaturan: tambah pemilih lokasi sederhana — input lat/lng + tombol "Gunakan lokasi saya"
   (`navigator.geolocation`, izin ditolak → pesan jelas) + preview `MapEmbed`. Simpan `lat`,`lng` yang sudah ada.
5. Jelajah: tampilkan peta hanya jika `?peta=1` atau tombol "Peta" ditekan (hemat muatan), berisi pin toko terdekat
   lewat daftar + rute (embed per toko, bukan multi-marker tanpa key).

**Saran (jangan diabaikan):** multi-marker interaktif butuh Google Maps JS API + key + billing. Untuk sekarang
pakai Embed API tanpa key (satu lokasi per iframe). Kalau nanti ingin multi-pin, tambahkan `GOOGLE_MAPS_KEY`
di `.env.example` dan cache hasilnya — jangan hardcode key di JSX.

---

## P3 — Upload foto profil / logo toko

Sekarang: tidak ada upload sama sekali. `coverImage()` = foto produk pertama. Halaman `Account/Profile.jsx` dan
`Dashboard/Settings.jsx` tidak punya input file.

Kerjakan:
1. Migration baru: `umkm_profiles.logo_path` (nullable, 255) dan `umkm_profiles.cover_path` (nullable, 255)
   — taruh di migration bertanggal baru, jangan edit migration lama.
2. `SettingsController`: validasi `logo`/`cover` (`image|mimes:jpg,jpeg,png,webp|max:2048`), simpan ke
   `store('shops/{id}', 'public')`, hapus file lama, kirim `logo_url`/`cover_url` ke Inertia.
3. `UmkmProfile::coverImage()`: prioritas `cover_path` → foto produk pertama → gambar seed.
   Tambah `logoUrl()` dengan fallback inisial nama toko.
4. `Settings.jsx`: dua dropzone (Logo 1:1, Sampul 16:9) dengan preview langsung (`URL.createObjectURL`),
   tombol hapus, indikator progres, pesan error per-field, dan `accept="image/*"`.
5. `Account/Profile.jsx`: avatar pembeli (tambah `users.avatar_path` + endpoint upload) atau, bila ruang lingkup
   dipersempit, sembunyikan fitur avatar dengan jelas. **Jangan** tampilkan tombol upload yang tidak berfungsi.
6. Tampilkan logo di header etalase, kartu direktori (opsional kecil), dan sidebar dashboard.
7. Pastikan `php artisan storage:link` ada di README (sudah ada `public/storage`).

**Catatan:** kompres di server tidak wajib (tanpa dependency), tapi tolak file >2 MB dan tampilkan ukuran maksimum.

---

## P4 — Modul Kasir (POS) + pencatatan pemasukan offline

Tujuan: UMKM bisa mencatat penjualan **di toko fisik** (bukan payment gateway). Tidak perlu integrasi satu-satu
dengan QRIS/e-wallet — cukup **mencatat metode bayar** dan menampilkan QRIS statis milik penjual.

### P4.1 Skema (migration baru, jangan ubah migration lama)
```
sales:      id, umkm_id, sale_code (unik, mis. KSR-20261216-0001), cashier_id (users, nullable),
            customer_name (nullable), payment_method enum string(cash|qris|transfer|ewallet|lainnya),
            subtotal, discount, total, paid_amount, change_amount, note (nullable), sold_at (timestamp), timestamps
sale_items: id, sale_id, product_id (nullable), product_name, unit_price, quantity, line_total, timestamps
products:   + stock (nullable int), sku (nullable, unik per umkm), unit (nullable string, mis. porsi/pcs)
umkm_profiles: + qris_image_path (nullable), + tax_percent? (opsional, tunda)
```
- `sale_code` digenerate server (jangan percaya client). Nomor urut harian per UMKM.
- `sold_at` = waktu transaksi; ringkasan harian memakai `sold_at`, bukan `created_at`.
- Stok: jika `stock` tidak null → kurangi saat transaksi, tolak qty melebihi stok dengan pesan jelas.
  Jika `stock` null → anggap stok tak dilacak (jangan paksa isi stok untuk UMKM yang tidak butuh).

### P4.2 Backend
- `SaleController`: `index` (riwayat + filter tanggal + ringkasan), `store` (transaksi baru, DB transaction),
  `show` (struk), `destroy`/`void` (batalkan + kembalikan stok, hanya hari yang sama).
- Otorisasi: hanya pemilik `umkm_id` (pola `ensureOwned` yang sudah dipakai `ProductController`).
- Validasi: minimal 1 item, `quantity` 1..999, `unit_price` diambil **dari database** (bukan dari client),
  `paid_amount >= total` untuk tunai, `change_amount` dihitung server.
- Ringkasan harian: omzet, jumlah transaksi, rata-rata per transaksi, breakdown metode bayar, produk terlaris.
- Integrasi dashboard: KPI "Pemasukan hari ini" + tautan cepat "Buka Kasir"; jangan campur dengan `orders`.
- Route: `GET /dashboard/kasir`, `POST /dashboard/kasir`, `GET /dashboard/kasir/{sale}/struk`,
  `DELETE /dashboard/kasir/{sale}`. Tambahkan menu "Kasir" di `DashboardNav` + bottom nav dashboard.

### P4.3 UI Kasir (mobile-first, target utama tablet/HP di meja kasir)
- Layout 2 kolom di ≥1024px (katalog | keranjang); di HP: katalog penuh + keranjang sebagai sheet bawah
  dengan tombol "Keranjang (n) — Rp xx" yang selalu terlihat (sticky, tidak menutupi bottom nav).
- Cari produk + scan SKU (input teks; kamera barcode **tidak wajib**), grid produk ringkas (foto, nama, harga, stok).
- Keranjang: qty +/−, hapus, diskon nominal (opsional), subtotal, total besar `tabular-nums`.
- Pembayaran: pilihan **Tunai / QRIS / Transfer / E-wallet / Lainnya** (chip ≥44px).
  - Tunai: nominal cepat (uang pas, 50rb, 100rb) + kembalian otomatis.
  - QRIS: tampilkan `qris_image_path` milik toko (upload di Pengaturan) — aplikasi hanya mencatat, bukan memproses.
- Selesai → struk (nama toko, kode, waktu, item, total, metode, "Terima kasih") dengan tombol Cetak
  (`window.print()` + CSS `@media print` menyembunyikan navigasi) dan "Transaksi baru".
- Riwayat: hari ini default, filter tanggal, void dengan konfirmasi. Ringkasan harian di atas daftar.
- Empty state: "Belum ada transaksi hari ini" + tombol mulai.

### P4.4 Jangan lakukan
- Jangan membuat integrasi payment gateway, webhook, atau rekonsiliasi otomatis.
- Jangan menyimpan data kartu/e-wallet apa pun. Hanya nama metode.
- Jangan pakai `orders` untuk kasir (semantik pesanan online berbeda, kolom wajibnya beda).

---

## P5 — "Website terlalu mati": sentuhan hidup (ringan)
1. Status buka/tutup **live**: hitung dari `open_hours` + jam perangkat, badge berubah tanpa reload.
2. Mikro-interaksi: hover lift kartu (sudah ada), `active:scale-[0.98]` pada tombol, transisi 150–200 ms.
3. Angka statistik beranda: count-up 600 ms saat pertama terlihat (hormati reduced-motion).
4. Skeleton + toast singkat ("Tersalin", "Transaksi tersimpan") memakai pola yang sudah ada.
5. Jangan menambah video/lottie/3D.

---

## Definition of Done (semua item)
- `npm run build` sukses.
- `php artisan test --filter=SobatLokalTest` lulus (tambah test untuk kasir: total, kembalian, stok, otorisasi).
- Cek manual Playwright/DevTools di 360, 390, 768, 1280:
  - `scrollWidth == clientWidth` di beranda, jelajah, promo, favorit, etalase, kasir, pengaturan, profile;
  - 0 console error, 0 request 500, 0 link `href="#"`;
  - target sentuh tombol/input ≥44px di mobile;
  - animasi jalan tanpa menggeser layout (cek CLS manual).
- `prefers-reduced-motion` diuji (DevTools → Rendering → Emulate).
- Tidak menambah dependency di `package.json`.
- Screenshot before/after disimpan sementara, **dihapus** sebelum selesai.

## Cara Melapor
Setiap selesai satu item: perbarui `AGENTS_DOK.md` (status, file yang disentuh, hasil verifikasi, catatan/risiko).
Jangan tandai "selesai" tanpa bukti perintah/angka. Kalau ada keputusan desain yang menyimpang dari dokumen ini,
tulis alasannya di bagian **Keputusan** pada `AGENTS_DOK.md`.