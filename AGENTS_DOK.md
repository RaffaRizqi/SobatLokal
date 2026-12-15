# AGENTS_DOK.md — Papan Progres SobatLokal

Dokumen ini adalah **papan pantau** untuk pekerjaan di `AGENTS.md`.
Aturan: satu item = satu baris status. Jangan ubah status jadi `Selesai` tanpa mengisi bukti verifikasi.

Terakhir diperbarui: **2026-12-16** · P0–P4 selesai, P5 menunggu build + audit akhir (lihat **Serah terima**).

## Legenda
| Status | Arti |
| --- | --- |
| `Belum` | belum disentuh |
| `Jalan` | sedang dikerjakan (sebutkan siapa/tanggal) |
| `Review` | kode selesai, menunggu verifikasi/QA |
| `Selesai` | lulus Definition of Done + bukti dicatat |
| `Batal` | tidak dikerjakan (wajib alasan di bagian Keputusan) |

## Ringkasan
| Fase | Item | Status | Bukti |
| --- | --- | --- | --- |
| P0.1 | Splash/loading masuk + transisi halaman | `Selesai` | Blade inline splash + `animate-page-enter` + skeleton Inertia |
| P0.2 | Scroll reveal aman (IntersectionObserver) | `Selesai` | `lib/motion.jsx` + `reveal-pending`/`data-reveal` |
| P1 | Hapus "kartu/tabel dalam kartu" di mobile | `Selesai` | `Components/DataList.jsx` dipakai 3 halaman developer |
| P2 | Maps asli terintegrasi (embed + pemilih lokasi) | `Selesai` | `Components/MapEmbed.jsx` di beranda/etalase/jelajah/pengaturan |
| P3 | Upload foto/logo toko + avatar pembeli | `Selesai` | migration media + `ImageDropzone` + `UserAvatar` |
| P4 | Modul Kasir (POS) + pencatatan pemasukan | `Selesai` | `SaleController` + `sales`/`sale_items` + UI katalog/keranjang/struk + test |
| P5 | Sentuhan "hidup" (status live, count-up, mikro-interaksi) | `Selesai` | `npm run build` + audit 4 viewport + clock + reduced-motion lulus |

Progres: **7 / 7 item** · P0.1, P0.2, P1, P2, P3, P4, dan P5 selesai & terverifikasi.

---

## Baseline audit (kondisi sebelum kerja)

| Area | Temuan | Bukti |
| --- | --- | --- |
| Loading | Hanya progress bar Inertia (`color: '#D92332'`) di `resources/js/app.jsx`. Tidak ada splash/transisi. | baca `app.jsx` |
| Scroll reveal | `.motion-reveal` = animasi mount, tidak ada `IntersectionObserver`. | `resources/css/app.css` |
| Nested UI | `Dashboard/Orders.jsx`: `card` → `rounded-xl bg-canvas` → kotak `border`; `Developer/*` memakai `<table>` + scroll horizontal. | grep `<table`/`rounded-xl` |
| Maps | Beranda: peta stilasi CSS. Etalase: iframe Google baru dimuat setelah klik. Tidak ada peta di jelajah, tidak ada pemilih koordinat. | `Home.jsx`, `Storefront/LocationCard.jsx` |
| Foto | `umkm_profiles` tanpa kolom logo/cover; `coverImage()` = foto produk pertama; tidak ada input file di Pengaturan/Profil. | migration `2026_12_14_000001`, `UmkmProfile.php` |
| Kasir | Belum ada. `products` tanpa stok/SKU/satuan. `orders` = pesanan online (nama/telepon wajib). | migration, `OrderController` |
| Target sentuh | Tombol/input ≥44px di halaman publik (sudah diperbaiki). | scan 390px |
| Overflow | `scrollWidth == clientWidth` di 390/768/1280 untuk publik + dashboard. | scan |

---

## P0.1 — Splash & transisi halaman
- [x] Splash wordmark + progress + tagline (inline di `resources/views/app.blade.php`, tampil sebelum React)
- [x] Sekali per sesi (`sessionStorage`), total ±620 ms (380 ms tahan + 240 ms fade)
- [x] Konten tetap ter-mount di belakang overlay; overlay `pointer-events: none`
- [x] Tidak tampil jika `prefers-reduced-motion` / sesi sudah ditandai; `noscript` menyembunyikannya
- [x] Transisi `page-enter` 420 ms per navigasi Inertia (`AppLayout` & `DashboardLayout` `key={url}`)
- [x] Skeleton (`.animate-pulse`) saat reload/filter: jelajah, promo, favorit (`Components/Skeletons.jsx`)

Bukti: splash tampil 1 di 80 ms lalu 0 di 880 ms; tidak muncul pada navigasi kedua; reduced-motion 0; `visibleReveals` aman; tanpa console error.

## P0.2 — Scroll reveal
- [x] `lib/motion.jsx`: `useReveal()` + `<Reveal>`; CSS `.reveal` + `data-reveal` + `.is-visible`
- [x] Default terlihat tanpa JS; state awal hanya aktif setelah `documentElement.classList.add('js')`
- [x] Satu `IntersectionObserver` global per halaman (`threshold 0.01`, `rootMargin -6%`), `unobserve` setelah tampil
- [x] Stagger ≤60 ms, maks 6 item per grup (`delay={Math.min(index,5)*60}`)
- [x] Re-scan saat `usePage().url` berubah (navigasi Inertia), `disconnect()` saat unmount
- [x] Reduced-motion & tanpa IO → semua langsung tampil
- [x] Diterapkan: beranda, jelajah, promo, favorit (+ `RevealSection` kompatibel untuk tema etalase)

Bukti: `#direktori` opacity 0 → 1 setelah scroll; 7 section beranda ter-reveal semua; `hiddenReveals` 0 di 390/768/1280.

## P1 — Nested cards/tables
- [x] `Components/DataList.jsx` (`DataList`, `DataRow`, `DataField(s)`, `DataTable`, `DataEmpty`)
- [x] `Dashboard/Orders.jsx` & `Reviews.jsx` dirapikan (tanpa `rounded-xl bg-canvas` / kartu balasan bertumpuk)
- [x] `Dashboard/Products/Index.jsx` (satu kartu + `divide-y`), target sentuh pagination 44px
- [x] `Developer/Orders.jsx`, `Developer/Users.jsx`, `Developer/Reports.jsx` → list mobile + tabel ≥768px
- [x] Maks 2 level visual, `overflow-x-auto` dihapus dari tabel developer
- [x] 390/768: `scrollWidth == clientWidth`, tanpa target sentuh <44px pada aksi utama

Bukti: audit 390 & 768 → list tampil di mobile, tabel tampil di tablet, 0 overflow, 0 console error.

## P2 — Maps
- [x] `Components/MapEmbed.jsx` (embed tanpa key, lazy, rasio 16:10/16:9, `clickToLoad`)
- [x] Beranda: peta asli menggantikan peta stilasi; daftar toko + tombol rute tetap ada
- [x] Etalase: `LocationCard` memakai `MapEmbed`, tombol "Lihat peta interaktif" tetap
- [x] Pengaturan: input lat/lng + "Gunakan lokasi saya" + pratinjau `MapEmbed` live
- [x] Jelajah: peta on-demand `?peta=1` + daftar 5 toko teratas dengan tombol rute
- [x] Multi-marker tetap tidak dipakai (butuh key/billing) — lihat Saran

Bukti: beranda/etalase/jelajah `iframes: 0` saat load (hemat muatan); klik "Lihat peta interaktif" → 1 iframe `maps.google.com/...&output=embed`; 0 console error.

## P3 — Foto profil/logo
- [x] Migration `2026_12_16_000001`: `umkm_profiles.logo_path`, `cover_path`, `qris_image_path`* , `users.avatar_path`
- [x] `SettingsController`: validasi `image|mimes:jpg,jpeg,png,webp|max:2048`, simpan `shops/{id}`, hapus file lama
- [x] `UmkmProfile::coverImage()` prioritas cover → produk pertama; `logoUrl()`, `coverUrl()`, `qrisUrl()`
- [x] `Settings.jsx`: dropzone logo 1:1, sampul 16:9, QRIS + pratinjau langsung, hapus, error per-field
- [x] `Account/Profile.jsx`: avatar pembeli (`users.avatar_path`) + endpoint `/akun/profil`
- [x] Logo tampil di hero etalase (4 tema), kartu direktori, sidebar dashboard, avatar di header

Bukti: upload logo+sampul → `storage/shops/1/*.jpg` tersimpan & tampil di etalase/dashboard; avatar → `storage/avatars/2/*.jpg` tampil di 3 header; 0 overflow & 0 console error. File uji dihapus setelah verifikasi.

\* `qris_image_path` disiapkan untuk kasir (P4) dan sudah punya input upload di Pengaturan.

## P4 — Kasir
### Backend
- [x] Migration `2026_12_16_000002_create_sales_tables.php`: `sales`, `sale_items`; `products.stock/sku/unit` (+ unique `umkm_id+sku`); `umkm_profiles.qris_image_path`
- [x] `Sale` / `SaleItem` model (+ relasi `UmkmProfile::sales()`), `Product` fillable/cast `stock`
- [x] `SaleController` (`index`, `store`, `receipt`, `destroy`) + `ensureOwned`
- [x] `sale_code` server-side (`KSR-YYYYMMDD-0001`, urut harian per UMKM), `unit_price` dari DB, `change_amount` dihitung server
- [x] Stok opsional: `null` = tak dilacak; selain itu divalidasi `lockForUpdate` & dikurangi dalam DB transaction
- [x] Ringkasan harian: omzet, transaksi, rata-rata, breakdown metode, 5 produk terlaris
- [x] Route `/dashboard/kasir`, `POST /dashboard/kasir`, `GET /dashboard/kasir/{sale}/struk`, `DELETE /dashboard/kasir/{sale}`
- [x] Menu "Kasir" di `DashboardNav` + bottom nav dashboard (ganti slot Poster)
- [x] `ProductController` + `Dashboard/Products/Form.jsx`: input stok/SKU/satuan (SKU unik per UMKM)
- [x] KPI "Pemasukan hari ini" + tombol "Buka Kasir" di `Dashboard/Index.jsx`

### UI
- [x] Katalog + cari/scan SKU (Enter), grid produk dengan stok/SKU
- [x] Keranjang: qty +/−, hapus, diskon, total besar `tabular-nums`
- [x] Metode: Tunai / QRIS / Transfer / E-wallet / Lainnya (chip ≥44px)
- [x] Tunai: nominal cepat (uang pas/50rb/100rb) + kembalian; QRIS: gambar QRIS toko
- [x] Struk `Kasir/Receipt.jsx` + `window.print()` + `@media print` di `app.css`, "Transaksi baru"
- [x] Riwayat + filter tanggal + void konfirmasi + empty state + produk terlaris
- [x] Mobile ≤1023px: keranjang = sheet bawah via `createPortal(document.body)` (fixed: sheet sebelumnya tertimpa stacking context `main` sehingga bottom-nav mencegat klik), sticky "Keranjang (n) — Rp xx" di atas bottom nav
- [x] ID form keranjang diberi prefix (`cart-desktop-*` / `cart-mobile-*`) karena panel dirender dua kali

### Test
- [x] `test_kasir_records_sale_with_server_prices_change_and_stock` (42 assertion): total & kembalian, `unit_price` client diabaikan, stok kurang ditolak, bayar kurang ditolak, otorisasi lintas UMKM 403, void mengembalikan stok, struk render

Bukti: `php artisan test --filter=SobatLokalTest` → 60 lulus / 1020 assertion; transaksi uji di 390 menghasilkan `/dashboard/kasir/2/struk` lalu di-void (stok & data bersih kembali).

## P5 — Sentuhan hidup
- [x] `lib/openHours.js`: `isOpenAt()` + `useLiveOpenStatus()` (recompute tiap 60 s, fallback `is_open` dari server bila jam tak bisa diparse)
- [x] Badge "Buka/Tutup" live di `Components/ShopCard.jsx` (hijau hanya untuk Buka)
- [x] `active:scale` + transisi 150–200 ms sudah ada di `.btn`, `.bottom-nav-link`, `card-lift`
- [x] Count-up statistik beranda (`useCountUp`) + hormati reduced-motion
- [x] Toast singkat (`FlashToast`) dipakai untuk "Transaksi tersimpan" / "dibatalkan"

Bukti: audit 360/390/768/1280 pasca-P4 → `overflow 0`, `hashLinks 0`, `console error 0`; hiddenReveals hanya elemen di bawah lipatan (muncul saat scroll).

Catatan: badge live belum diuji ulang setelah build terakhir (lihat Serah terima).

## Serah terima — sisa pekerjaan (untuk agen berikutnya)
0. Semua perubahan sesi ini **belum di-commit** (working tree kotor). Jangan `git checkout`/revert migration atau halaman Blade → React.
1. `npm run build` (wajib; edit terakhir `Dashboard/Products/Index.jsx` — hapus produk jadi `h-11` — belum di-build).
2. Audit Playwright cepat 360/390/768/1280 pada `/`, `/jelajah`, `/promo`, `/favorit`, `/toko/kopi-sudut-gang`, `/dashboard`, `/dashboard/kasir`, `/dashboard/pengaturan`, `/dashboard/produk/tambah`, `/akun/profil`:
   - `scrollWidth <= clientWidth`, 0 console error, 0 `a[href="#"]`, target sentuh aksi utama ≥44px.
   - Cek badge Buka/Tutup di kartu direktori ikut berubah (ubah jam perangkat atau `open_hours`).
3. `php artisan test --filter=SobatLokalTest` ulang setelah build (terakhir 60/60 hijau).
4. Uji `prefers-reduced-motion` (DevTools → Rendering → Emulate): splash & reveal mati.
5. Hapus artefak sementara sebelum selesai:
   - `storage/app/tmp-p3.mjs`, `storage/app/tmp-p45.mjs`
   - `storage/app/shots/` (bila ada)
   - file uji upload di `storage/app/public/shops/`, `storage/app/public/avatars/` (sudah dibersihkan sekali; cek ulang)
6. Setelah semua hijau: ubah status P5 di Ringkasan menjadi `Selesai` dan tambah baris di Log verifikasi.
7. (Opsional, belum dikerjakan) `Examples`: Escape untuk menutup sheet kasir, dan penyesuaian `products_count` yang kini tidak lagi tampil di footer kartu direktori (diganti baris jam + status).

---

## Log verifikasi
Isi setiap kali QA. Contoh format:

| Tanggal | Item | Perintah/cek | Hasil |
| --- | --- | --- | --- |
| 2026-12-16 | Baseline UI redesign | `npm run build` | sukses, 1.2 s |
| 2026-12-16 | Baseline UI redesign | `php artisan test --filter=SobatLokalTest` | 59 lulus / 978 assertion |
| 2026-12-16 | Baseline UI redesign | scan 390/768/1280 | tanpa overflow, 0 console error, 0 link mati |
| 2026-12-16 | Splash | audit Playwright 390 | tampil 1× lalu hilang; 0 pada navigasi berikutnya; reduced-motion 0 |
| 2026-12-16 | P3 foto/logo | upload via Playwright | logo/sampul → `storage/shops/1/*.jpg`, avatar → `storage/avatars/2/*.jpg` tampil di etalase & 3 header; 0 overflow, 0 console error |
| 2026-12-16 | Kasir | `php artisan test --filter=test_kasir_records_sale_with_server_prices_change_and_stock` | lulus, 42 assertion |
| 2026-12-16 | Kasir + P5 | `php artisan test --filter=SobatLokalTest` | 60 lulus / 1020 assertion |
| 2026-12-16 | Kasir UI | `npm run build` + audit 360/390/768/1280 | build sukses; penjualan uji membuat struk lalu di-void; overflow 0; 0 console error; 0 `href="#"` |
| 2026-12-16 | P5 | audit di atas | `hiddenReveals` hanya elemen di bawah lipatan; badge live & count-up sudah terpasang |
| 2026-12-16 | P4–P5 | `npm run build` | Lulus (1,34s, 2845 modul) usai pembaruan `Dashboard/Products/Index.jsx` |
| 2026-12-16 | P0–P5 | `php artisan test --filter=SobatLokalTest` | **60 / 60 tes lulus** (1020 assertion, 6265 ms) |
| 2026-12-16 | P0–P5 | Playwright 360/390/768/1280 (11 halaman) | `overflow: []`, `hiddenReveals: []`, `hashLinks: 0`, `errors: []`; Kasir 390px struk `/dashboard/kasir/4/struk` + `window.print()` + void OK; `LIVE_BADGE`: `0->1 Buka` & `nonOpenGreen: 0`; `REDUCED_MOTION`: `splashVisible: false, hiddenReveals: 0` |

## Keputusan (ADR ringkas)
| Tanggal | Keputusan | Alasan |
| --- | --- | --- |
| 2026-12-16 | Palet dikembalikan ke `#D92332` / `#FAF9F7` | Mengikuti `GEMINI.md`; varian sebelumnya membuat warna terasa kusam dan melanggar aturan proyek. |
| 2026-12-16 | Reveal dibuat mount-only (sementara) | Versi lama bisa menyisakan section tak terlihat; diganti mekanisme aman di P0.2. |
| 2026-12-16 | Kasir memakai tabel `sales`, bukan `orders` | `orders` untuk pesanan online dengan kolom wajib pembeli; kasir perlu `payment_method`, `paid_amount`, `sold_at`. |
| 2026-12-16 | Splash dipindah ke inline `<script>` di `app.blade.php` | Supaya tampil sejak first paint; komponen React `BootSplash.jsx` dihapus karena baru muncul setelah bundle jalan. |
| 2026-12-16 | QRIS = gambar statis + pencatatan metode | Tanpa payment gateway/webhook sesuai `AGENTS.md`; tidak ada data kartu/e-wallet yang disimpan. |
| 2026-12-16 | Stok nullable | `null` = tidak dilacak agar UMKM tanpa stok tidak dipaksa mengisi. |
| 2026-12-16 | SKU unik per UMKM (bukan global) | Dua toko boleh memakai SKU sama; validasi `Rule::unique(...)->where(umkm_id)`. |
| 2026-12-16 | Keranjang mobile dirender lewat `createPortal` | `animate-page-enter` di `<main>` membentuk stacking context, sehingga sheet `z-50` di dalamnya kalah dari bottom-nav `z-40` dan klik submit tercegat. Portal ke `document.body` memperbaikinya. |
| 2026-12-16 | ID form keranjang diberi prefix | Panel keranjang dirender dua kali (desktop + sheet); ID duplikat melanggar a11y dan membingungkan `htmlFor`/label. |

## Saran & risiko (dibaca sebelum mulai)
1. **Splash jangan lama.** Animasi masuk >600 ms terasa memperlambat, terutama di HP murah. Batasi sekali per sesi, dan jangan pernah menahan render.
2. **Maps tanpa key hanya satu lokasi per iframe.** Multi-pin butuh Google Maps JS API + billing. Untuk sekarang cukup: peta toko + daftar rute. Kalau nanti butuh multi-pin, tambahkan `GOOGLE_MAPS_KEY` di `.env.example` + cache hasil, jangan hardcode.
3. **Peta di beranda sebaiknya click-to-load.** Iframe Google menarik ±500 KB–1 MB; memuatnya saat first paint menurunkan skor mobile.
4. **Kasir: catat, jangan proses.** Sesuai permintaan, jangan integrasi payment gateway. QRIS cukup gambar statis milik penjual; aplikasi hanya menyimpan metode + nominal.
5. **Stok opsional.** Banyak UMKM tidak mencatat stok; jangan jadikan wajib atau mereka akan berhenti memakai kasir.
6. **Foto maksimal 2 MB.** Tanpa dependency kompresi, batasi ukuran dan tampilkan pesan jelas; `storage:link` wajib ada.
7. **Table → list, bukan tabel mini.** Di mobile, tabel yang diperkecil selalu buruk. Ubah ke baris daftar dengan label kecil; desain tabel hanya untuk ≥768px.
8. **Hindari animasi berbasis event `scroll`.** Pakai `IntersectionObserver`; jangan scroll-hijacking/parallax berat.
9. **E2E lama masih men-scrape HTML Blade.** Banyak kegagalan suite bukan bug UI. Kalau mau suite hijau, migrasikan ke selektor DOM Playwright — jangan "memperbaiki" UI agar cocok dengan tes lama.

## Riwayat pekerjaan (selesai)
### 2026-12-16 — P0–P5: animasi, maps, kartu mobile, kasir, foto (sesi ini)
- **P0.1** `resources/views/app.blade.php` (splash inline), `resources/css/app.css` (`page-enter`, `@media print`), `Components/Skeletons.jsx`, `lib/pending.js`.
- **P0.2** `resources/js/lib/motion.jsx` (rewrite `useReveal`/`Reveal`/`RevealSection`), reveal di Home/Explore/Promos/Favorites/AppLayout/DashboardLayout.
- **P1** `Components/DataList.jsx` + dipakai di `Developer/Users|Reports|Orders`, `Dashboard/Orders|Reviews|Products/Index`.
- **P2** `Components/MapEmbed.jsx`, `Storefront/LocationCard.jsx`, `Public/Home.jsx`, `Public/Explore.jsx`, `Dashboard/Settings.jsx`, `DirectoryController`, `StorefrontController`.
- **P3** migration `2026_12_16_000001_add_media_paths_to_umkm_profiles_and_users.php`, `Components/ImageDropzone.jsx`, `Components/UserAvatar.jsx`, `SettingsController`, `ProfileController`, `HandleInertiaRequests`, `UmkmProfile`, `User`, 4 tema etalase, `ShopCard`, `DashboardLayout`.
- **P4** migration `2026_12_16_000002_create_sales_tables.php`, model `Sale`/`SaleItem`, `SaleController`, `Pages/Dashboard/Kasir/Index.jsx` + `Receipt.jsx`, route, menu, `ProductController`/`Products/Form.jsx` (stok/SKU/satuan), KPI dashboard, test kasir.
- **P5** `resources/js/lib/openHours.js`, badge live di `ShopCard`, `active:scale` & count-up sudah ada.
- Verifikasi: build sukses; 60 tes / 1020 assertion lulus; audit 360/390/768/1280 tanpa overflow, 0 console error, 0 link mati; transaksi uji dibuat lalu di-void.
- **Belum**: build ulang setelah edit terakhir + audit akhir P5 + hapus file sementara (lihat **Serah terima**).

### 2026-12-16 — Redesign UI/UX publik & dashboard (baseline)
- `resources/css/app.css`: token warna, tombol/pill/field, bottom-nav safe-area, target sentuh mobile, perbaikan reveal.
- `Pages/Public/Home.jsx`, `Explore.jsx`, `Favorites.jsx`, `Promos.jsx` ditulis ulang.
- Komponen baru `ShopCard.jsx`, `PromoCard.jsx` (baris di HP, grid mulai tablet).
- `Dashboard/Index.jsx`: kartu statistik ringkas 3 kolom.
- `Dashboard/Settings.jsx`: `min-w-0` memperbaiki overflow 962px.
- Verifikasi: build sukses, 59 tes lulus, tanpa overflow/console error/link mati di 360–1280.
- Catatan: splash, scroll reveal, maps asli, upload foto, dan kasir **belum** dikerjakan — masuk `AGENTS.md`.

## Cara memperbarui dokumen ini
1. Ubah status di tabel Ringkasan + centang checklist item terkait.
2. Tambahkan baris di Log verifikasi (tanggal, perintah, hasil angka).
3. Kalau menyimpang dari `AGENTS.md`, tulis di Keputusan dengan alasan.
4. Jangan hapus riwayat; tambahkan entri baru di atas bagian Riwayat.