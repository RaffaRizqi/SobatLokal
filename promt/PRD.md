Product Requirements Document (PRD) — Platform Digitalisasi UMKM

1. Ringkasan Produk

Konteks Lomba: Web Application Competition Techcomfest 2027 — Sub-Tema 2: Economy & Digital Empowerment (UMKM/Ekonomi Kreatif) / SDG 8 (Decent Work and Economic Growth).

Masalah Utama: Banyak pelaku UMKM kecil atau usaha yang baru buka kesulitan mendapatkan pelanggan karena belum dikenal, gaptek/bingung memakai aplikasi yang rumit, tidak punya waktu untuk promosi, dan tidak bisa mendesain poster digital.

Solusi (Ekosistem 3-in-1):

Direktori Eksplorasi Lokal: Membantu UMKM baru/kecil ditemukan oleh pembeli sekitar.

Etalase Digital Instan (/toko/[slug]): Halaman profil, katalog, promo, peta lokasi, dan link pemesanan tanpa ribet desain atau coding.

AI Poster Studio: Pembuat poster promosi otomatis dari foto produk + foto referensi poster, lengkap dengan auto-caption siap salin.

2. Role Pengguna

Pengunjung / Pembeli (Guest / Tanpa Login):

Mencari UMKM berdasarkan nama, kategori, filter Lagi Promo, dan filter Sedang Buka.

Membuka etalase UMKM, melihat katalog produk, promo, galeri poster/blog, dan rute Google Maps.

Memesan produk via tombol WhatsApp otomatis atau tautan pemesanan lain.

Memberikan rating dan ulasan (dibatasi 1 ulasan per perangkat via localStorage untuk anti-spam ringan).

Pelaku UMKM / Penjual (Wajib Login):

Onboarding cepat 3 langkah (Lengkapi Profil & Peta → Tambah 1 Produk → Buat 1 Poster).

Mengatur profil toko, jam operasional, saklar cepat Buka/Tutup Sementara, dan titik Google Maps.

Memilih 1 dari 3 preset tema tampilan etalase.

CRUD produk & harga diskon/promo.

Menggunakan AI Poster Studio + menyalin 3 opsi Auto-Caption + 1-klik terbit ke blog etalase.

Memantau Mini Analytics (Total Dilihat, Klik Pesan WA, Klik Rute Maps), membalas ulasan, dan mengunduh Kartu QR Siap Cetak.

Admin (Opsional):

Memantau daftar UMKM terdaftar dan menghapus ulasan/konten spam.

3. Daftar Fitur Inti (MVP 5 Hari)

Beranda & Direktori (/): Pencarian, filter kategori, filter Lagi Promo & Sedang Buka, kartu UMKM dengan Cold-Start Boost untuk usaha baru.

Etalase Dinamis (/toko/[slug]): Render otomatis sesuai preset tema pilihan penjual; memuat header toko, status buka/tutup, katalog produk, tombol WA Deep-Link, galeri poster/blog, embed Google Maps, dan ulasan + balasan penjual.

Dashboard UMKM (/dashboard): Checklist onboarding, saklar buka/tutup toko, dan 3 kartu Mini Analytics.

Pengaturan Toko & QR (/dashboard/pengaturan): Edit profil, Live Theme Switcher, dan generator Kartu QR siap cetak (PNG).

Katalog & Ulasan (/dashboard/produk): CRUD produk/promo dan balas ulasan pelanggan.

AI Poster Studio (/dashboard/poster-studio): Form 4 langkah (foto referensi/contoh bawaan, foto produk, teks/harga, catatan penggantian teks), output poster + 3 caption otomatis (WA, IG, TikTok), tombol unduh PNG, dan 1-klik terbit ke blog etalase.

4. Skema Basis Data Ringkas (MySQL)

users: id, name, email, password, role, created_at

umkm_profiles: id, user_id, slug, shop_name, category, address, lat, lng, wa_number, open_hours, is_open, theme_preset, accent_color, views_count, wa_clicks, maps_clicks

products: id, umkm_id, name, price, discount_price, description, image_url, is_promo

posters_blog: id, umkm_id, title, caption, auto_captions_json, poster_image_url, created_at

reviews: id, umkm_id, reviewer_name, rating, comment, seller_reply, created_at

5. Target Non-Fungsional (Kriteria Juri)

Fungsionalitas & Kinerja (30%): 0 bug fatal, loading cepat, responsif di HP dan desktop, wajib ada tombol/akun demo siap pakai.

Kesesuaian Tema & Solusi (25%): Menyelesaikan masalah nyata UMKM secara terukur (ditunjukkan lewat Mini Analytics).

UI/UX & Estetika (25%): Navigasi ramah pengguna gaptek, visual bersih dan konsisten.

Video Demo (20%): Durasi 2–3 menit, alur cerita runtut dari masalah hingga dampak.