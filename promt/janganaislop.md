Panduan Anti-AI-Slop (Biar Web Terasa Produk Asli)

Dokumen ini berisi daftar hal yang HARUS DIHINDARI agar aplikasi tidak terlihat seperti hasil generate AI yang generik, kaku, atau asal jadi di mata juri.

1. Anti-Slop Visual & UI

DILARANG memakai gradien ungu-biru neon (purple/indigo-to-cyan gradient) yang sudah jadi ciri khas web buatan AI.

DILARANG memakai efek glassmorphism berlebihan, bayangan (drop-shadow) berlapis-lapis yang kotor, atau animasi melayang yang tidak perlu.

DILARANG menumpuk terlalu banyak ikon emoji di setiap judul dan tombol. Gunakan ikon SVG garis yang konsisten (misal Lucide Icons atau Heroicons).

WAJIB menjaga whitespace (ruang kosong) tetap lega, kontras teks terbaca jelas, dan tata letak sejajar rapi.

2. Anti-Slop Copywriting & Bahasa

DILARANG menggunakan kalimat klise khas AI seperti: "Selamat datang di revolusi digital masa depan", "Solusi inovatif terintegrasi berbasis AI", atau "Tingkatkan produktivitas Anda ke level berikutnya".

DILARANG meninggalkan teks Lorem Ipsum atau campuran bahasa Inggris-Indonesia yang kaku di tombol UI (misal: jangan tulis "Submit Product", tulis "Simpan Produk").

WAJIB memakai bahasa Indonesia yang membumi, hangat, dan langsung ke poinnya, sesuai cara bicara pelaku UMKM sehari-hari.

3. Anti-Slop Data Dummy

DILARANG mengisi data dummy dengan nama asal-asalan ("Toko Test 1", "Produk A", "User 123") atau foto gambar rusak (broken image).

WAJIB mengisi minimal 6–8 UMKM dummy yang realistis dengan nama, alamat, jam buka, harga rupiah yang masuk akal, dan foto produk yang bagus (contoh: Kopi Sudut Gang, Bakso Urat Mang Ujang, Jahit Kilat Bu Sari, Dimsum Rumahan Mba Rina).

4. Anti-Slop Kode & Arsitektur

DILARANG melakukan over-engineering (membuat abstraksi berlapis-lapis, service pattern rumit, atau menambah library berat yang tidak terpakai).

DILARANG membiarkan kode mati (dead code), console.log, dd(), atau tombol yang diklik tapi tidak melakukan apa-apa (href="#").

WAJIB memastikan setiap tombol yang tampil di layar benar-benar berfungsi sebelum demo dan pengumpulan.