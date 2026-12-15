<?php

namespace Database\Seeders;

use App\Models\PosterBlog;
use App\Models\Product;
use App\Models\Review;
use App\Models\UmkmProfile;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class UmkmDemoSeeder extends Seeder
{
    public function run(): void
    {
        User::firstOrCreate(
            ['email' => 'dev@sobatlokal.id'],
            [
                'name' => 'Admin SobatLokal',
                'password' => 'dev1234',
                'role' => 'developer',
            ]
        );

        $shops = $this->shops();

        foreach ($shops as $index => $shop) {
            $user = User::firstOrCreate(
                ['email' => $shop['email']],
                [
                    'name' => $shop['owner'],
                    'password' => 'demo1234',
                ]
            );

            if (UmkmProfile::where('user_id', $user->id)->exists()) {
                continue;
            }

            $profile = UmkmProfile::create([
                'user_id' => $user->id,
                'slug' => Str::slug($shop['shop_name']),
                'shop_name' => $shop['shop_name'],
                'category' => $shop['category'],
                'description' => $shop['description'],
                'address' => $shop['address'],
                'street_address' => $shop['street_address'],
                'district' => $shop['district'],
                'city' => $shop['city'],
                'province' => $shop['province'],
                'lat' => $shop['lat'],
                'lng' => $shop['lng'],
                'wa_number' => $shop['wa'],
                'open_hours' => $shop['hours'],
                'is_open' => $shop['open'],
                'theme_preset' => $shop['theme'],
                'accent_color' => $shop['accent'],
            ]);

            $createdAt = now()->subDays($shop['age_days']);

            $profile->forceFill([
                'views_count' => $shop['views'],
                'wa_clicks' => $shop['wa_clicks'],
                'maps_clicks' => $shop['maps_clicks'],
                'created_at' => $createdAt,
                'updated_at' => $createdAt->copy()->addDays(min(5, (int) $shop['age_days'])),
            ])->saveQuietly();

            foreach ($shop['products'] as $product) {
                Product::create([
                    'umkm_id' => $profile->id,
                    'name' => $product['name'],
                    'price' => $product['price'],
                    'discount_price' => $product['discount_price'] ?? null,
                    'description' => $product['description'],
                    'image_path' => 'images/seed/'.$product['image'],
                    'is_promo' => isset($product['discount_price']) && $product['discount_price'] !== null,
                ]);
            }

            foreach ($shop['reviews'] as $review) {
                $created = now()->subDays($review['days'])->setTime(10, 30);
                $row = Review::create([
                    'umkm_id' => $profile->id,
                    'reviewer_name' => $review['name'],
                    'rating' => $review['rating'],
                    'comment' => $review['comment'],
                    'seller_reply' => $review['reply'] ?? null,
                    'replied_at' => isset($review['reply']) ? $created->copy()->addHours(6) : null,
                ]);

                $row->forceFill(['created_at' => $created, 'updated_at' => $created])->saveQuietly();
            }

            foreach ($shop['posters'] as $poster) {
                $created = now()->subDays($poster['days'])->setTime(9, 15);
                $captions = $this->captions($shop, $poster);

                $row = PosterBlog::create([
                    'umkm_id' => $profile->id,
                    'title' => $poster['title'],
                    'caption' => $captions['whatsapp'],
                    'auto_captions_json' => $captions,
                    'poster_image_path' => 'images/seed-posters/'.$poster['file'],
                    'is_published' => true,
                ]);

                $row->forceFill(['created_at' => $created, 'updated_at' => $created])->saveQuietly();
            }
        }

        $buyer = User::firstOrCreate(
            ['email' => 'pembeli@sobatlokal.id'],
            [
                'name' => 'Sari Wulandari',
                'password' => 'demo1234',
                'role' => 'pembeli',
            ]
        );

        $sampleFavoriteIds = UmkmProfile::query()
            ->whereIn('slug', ['kopi-sudut-gang', 'dapur-bu-yanti'])
            ->pluck('id');
        $buyer->favorites()->syncWithoutDetaching($sampleFavoriteIds);

        $kopiProfile = UmkmProfile::whereHas('user', fn ($q) => $q->where('email', 'demo@sobatlokal.id'))->first()
            ?? UmkmProfile::where('slug', 'kopi-sudut-gang')->first();

        if ($kopiProfile) {
            User::updateOrCreate(
                ['email' => 'kasir@sobatlokal.id'],
                [
                    'name' => 'Raka Pratama',
                    'password' => 'kasir1234',
                    'role' => 'kasir',
                    'umkm_id' => $kopiProfile->id,
                ]
            );
        }
    }

    /**
     * @return array<string, string>
     */
    private function captions(array $shop, array $poster): array
    {
        $area = $shop['area'];
        $city = $shop['city'];
        $product = $poster['product'];
        $price = $poster['price'];
        $note = $poster['note'];

        return [
            'whatsapp' => "Halo! {$product} di {$shop['shop_name']} lagi {$price}. {$note} Mau pesan? Balas chat ini ya, nanti langsung kami siapkan.",
            'instagram' => "{$product} — {$price}\n\n{$note}\n\nKami ada di {$area}, {$city}. Mampir langsung atau pesan lewat WhatsApp di bio. Sampai ketemu!",
            'tiktok' => "{$product} cuma {$price} di {$shop['shop_name']}! {$note} #UMKM{$this->cityTag($city)} #{$this->tag($shop['category'])} #SobatLokal",
        ];
    }

    private function cityTag(string $city): string
    {
        return preg_replace('/[^A-Za-z]/', '', Str::title($city)) ?: 'Indonesia';
    }

    private function tag(string $category): string
    {
        return match ($category) {
            'kuliner' => 'KulinerLokal',
            'fesyen' => 'FesyenLokal',
            'jasa' => 'JasaLokal',
            default => 'KerajinanTangan',
        };
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function shops(): array
    {
        return [
            [
                'owner' => 'Ayu Prameswari',
                'email' => 'demo@sobatlokal.id',
                'shop_name' => 'Kopi Sudut Gang',
                'category' => 'kuliner',
                'theme' => 'hangat',
                'accent' => '#D92332',
                'description' => 'Kedai kopi kecil di gang Cigadung. Kami sangrai sendiri biji kopinya dan mencampur susu segar setiap pagi. Tempat duduknya terbatas, tapi ceritanya banyak.',
                'address' => 'Jl. Cigadung Raya No. 18, Dago, Bandung',
                'street_address' => 'Jl. Cigadung Raya No. 18',
                'district' => 'Dago',
                'area' => 'Dago',
                'city' => 'Bandung',
                'province' => 'Jawa Barat',
                'lat' => -6.8907,
                'lng' => 107.6175,
                'wa' => '081220314455',
                'hours' => '08.00 – 22.00',
                'open' => true,
                'age_days' => 52,
                'views' => 1284,
                'wa_clicks' => 96,
                'maps_clicks' => 41,
                'products' => [
                    ['name' => 'Kopi Susu Gula Aren', 'price' => 18000, 'discount_price' => 15000, 'description' => 'Espresso robusta-arabika, susu segar, dan gula aren cair. Paling sering dipesan.', 'image' => 'kopi-susu.jpg'],
                    ['name' => 'Americano Dingin', 'price' => 15000, 'description' => 'Dua shot espresso di atas es batu. Bersih, pahitnya sopan.', 'image' => 'americano.jpg'],
                    ['name' => 'Butter Croissant', 'price' => 22000, 'description' => 'Dipanggang setiap pagi, menteganya wangi. Habis sebelum sore.', 'image' => 'croissant.jpg'],
                ],
                'reviews' => [
                    ['name' => 'Rani Anggraini', 'rating' => 5, 'days' => 21, 'comment' => 'Kopi susunya pas banget, nggak terlalu manis. Baristanya juga ramah dan sempat cerita soal biji kopinya.', 'reply' => 'Terima kasih banyak, Kak Rani! Senang bisa cerita soal kopi. Ditunggu kedatangannya lagi ya.'],
                    ['name' => 'Dimas Prakoso', 'rating' => 4, 'days' => 14, 'comment' => 'Croissant-nya enak, cuma tempatnya agak kecil kalau sore. Datang pagi lebih nyaman.'],
                    ['name' => 'Sinta Maharani', 'rating' => 5, 'days' => 5, 'comment' => 'Pesan lewat WhatsApp, 15 menit sudah siap. Kopinya masih panas waktu sampai. Recommended.'],
                ],
                'posters' => [
                    ['title' => 'Kopi Susu Gula Aren promo pagi', 'file' => 'kopi-1.svg', 'days' => 9, 'product' => 'Kopi Susu Gula Aren', 'price' => 'Rp15.000', 'note' => 'Promo sampai jam 11. Bisa pesan untuk dibawa pulang.'],
                    ['title' => 'Paket americano + croissant', 'file' => 'kopi-2.svg', 'days' => 5, 'product' => 'Paket Americano + Croissant', 'price' => 'Rp30.000', 'note' => 'Pas untuk sarapan cepat sebelum kerja.'],
                    ['title' => 'Biji kopi lokal Arabika Cikajang', 'file' => 'kopi-3.svg', 'days' => 2, 'product' => 'Biji Kopi Arabika Cikajang', 'price' => 'Rp85.000', 'note' => 'Sangrai mingguan, bisa digiling sesuai alatmu.'],
                ],
            ],
            [
                'owner' => 'Yanti Suryani',
                'email' => 'yanti@sobatlokal.id',
                'shop_name' => 'Dapur Bu Yanti',
                'category' => 'kuliner',
                'theme' => 'hangat',
                'accent' => '#B45309',
                'description' => 'Masakan rumahan khas Sunda yang dimasak setiap pagi. Nasi uduk, ayam goreng lengkuas, dan sambal kentang andalan. Bisa pesan untuk katering kecil.',
                'address' => 'Jl. Kemang Selatan No. 42, Kemang, Jakarta',
                'street_address' => 'Jl. Kemang Selatan No. 42',
                'district' => 'Kemang',
                'area' => 'Kemang',
                'city' => 'Jakarta',
                'province' => 'DKI Jakarta',
                'lat' => -6.2607,
                'lng' => 106.8130,
                'wa' => '081322778899',
                'hours' => '06.00 – 14.00',
                'open' => true,
                'age_days' => 87,
                'views' => 842,
                'wa_clicks' => 71,
                'maps_clicks' => 24,
                'products' => [
                    ['name' => 'Nasi Uduk Komplit', 'price' => 20000, 'discount_price' => 17000, 'description' => 'Nasi uduk, ayam goreng lengkuas, sambal kentang, lalap, dan bawang goreng.', 'image' => 'nasi-uduk.jpg'],
                    ['name' => 'Ayam Goreng Lengkuas', 'price' => 15000, 'description' => 'Potongan paha atas, digoreng kering dengan serundeng lengkuas.', 'image' => 'ayam-goreng.jpg'],
                    ['name' => 'Sambal Kentang', 'price' => 12000, 'description' => 'Kentang dadu, ati ampela, dan sambal merah yang nggak terlalu pedas.', 'image' => 'sambal.jpg'],
                ],
                'reviews' => [
                    ['name' => 'Wulan Puspita', 'rating' => 5, 'days' => 31, 'comment' => 'Rasanya benar-benar seperti masakan rumah. Ayam lengkuasnya wangi dan garing.'],
                    ['name' => 'Fajar Nugraha', 'rating' => 5, 'days' => 12, 'comment' => 'Pesan katering 20 porsi untuk acara kantor, tepat waktu dan semua suka. Terima kasih Bu Yanti!', 'reply' => 'Terima kasih, Pak Fajar. Senang acaranya lancar. Kalau butuh lagi, kabari saja ya.'],
                ],
                'posters' => [
                    ['title' => 'Nasi uduk komplit pagi ini', 'file' => 'yanti-1.svg', 'days' => 7, 'product' => 'Nasi Uduk Komplit', 'price' => 'Rp17.000', 'note' => 'Tersedia mulai pukul 06.00 sampai habis.'],
                    ['title' => 'Katering rumahan untuk acara', 'file' => 'yanti-2.svg', 'days' => 19, 'product' => 'Katering Rumahan', 'price' => 'Rp25.000 / porsi', 'note' => 'Minimal 10 porsi, pesan sehari sebelumnya.'],
                ],
            ],
            [
                'owner' => 'Hendra Gunawan',
                'email' => 'hendra@sobatlokal.id',
                'shop_name' => 'Bakso Pak Hendra',
                'category' => 'kuliner',
                'theme' => 'hangat',
                'accent' => '#D92332',
                'description' => 'Bakso sapi urat jumbo dengan kuah kaldu yang direbus perlahan. Sudah buka sejak 2014, sekarang bisa dipesan lewat WhatsApp untuk dibawa pulang.',
                'address' => 'Jl. Raya Darmo No. 87, Darmo, Surabaya',
                'street_address' => 'Jl. Raya Darmo No. 87',
                'district' => 'Darmo',
                'area' => 'Darmo',
                'city' => 'Surabaya',
                'province' => 'Jawa Timur',
                'lat' => -7.2892,
                'lng' => 112.7370,
                'wa' => '081399887711',
                'hours' => '10.00 – 21.00',
                'open' => true,
                'age_days' => 120,
                'views' => 967,
                'wa_clicks' => 88,
                'maps_clicks' => 53,
                'products' => [
                    ['name' => 'Bakso Urat Jumbo', 'price' => 25000, 'description' => 'Satu bakso urat besar, tiga bakso kecil, mie kuning, dan kuah kaldu sapi.', 'image' => 'bakso.jpg'],
                    ['name' => 'Mie Ayam Spesial', 'price' => 18000, 'discount_price' => 16000, 'description' => 'Mie ayam dengan pangsit rebus, sawi, dan minyak bawang.', 'image' => 'mie-ayam.jpg'],
                    ['name' => 'Pangsit Goreng', 'price' => 10000, 'description' => 'Enam pangsit goreng renyah, cocok dicolek sambal.', 'image' => 'pangsit.jpg'],
                ],
                'reviews' => [
                    ['name' => 'Budi Santoso', 'rating' => 5, 'days' => 40, 'comment' => 'Baksonya besar dan kenyal, kuahnya gurih. Porsi jumbo memang beneran jumbo.'],
                    ['name' => 'Nadia Safira', 'rating' => 4, 'days' => 18, 'comment' => 'Enak, cuma kalau jam makan siang agak lama menunggu. Pesan dulu lewat WhatsApp biar nggak ngantre.', 'reply' => 'Masukan diterima, Bu. Sekarang kami siapkan jalur khusus untuk pesanan WhatsApp.'],
                ],
                'posters' => [
                    ['title' => 'Bakso urat jumbo porsi puas', 'file' => 'hendra-1.svg', 'days' => 11, 'product' => 'Bakso Urat Jumbo', 'price' => 'Rp25.000', 'note' => 'Kuah kaldu direbus enam jam. Bisa tambah mie atau nasi.'],
                ],
            ],
            [
                'owner' => 'Ujang Suryana',
                'email' => 'ujang@sobatlokal.id',
                'shop_name' => 'Siomay Mang Ujang',
                'category' => 'kuliner',
                'theme' => 'minimalis',
                'accent' => '#BE123C',
                'description' => 'Siomay dan batagor keliling yang sekarang punya tempat tetap di Malioboro. Bumbu kacangnya kental, jeruk limau selalu baru dipotong.',
                'address' => 'Jl. Malioboro No. 112, Malioboro, Yogyakarta',
                'street_address' => 'Jl. Malioboro No. 112',
                'district' => 'Malioboro',
                'area' => 'Malioboro',
                'city' => 'Yogyakarta',
                'province' => 'DI Yogyakarta',
                'lat' => -7.7926,
                'lng' => 110.3659,
                'wa' => '081566778899',
                'hours' => '11.00 – 20.00',
                'open' => true,
                'age_days' => 64,
                'views' => 655,
                'wa_clicks' => 43,
                'maps_clicks' => 19,
                'products' => [
                    ['name' => 'Siomay Komplit', 'price' => 15000, 'discount_price' => 12500, 'description' => 'Siomay ayam, tahu, kentang, pare, telur, dan bumbu kacang.', 'image' => 'siomay.jpg'],
                    ['name' => 'Batagor Spesial', 'price' => 18000, 'description' => 'Batagor goreng dengan bumbu kacang dan kecap. Renyah di luar.', 'image' => 'dimsum.jpg'],
                    ['name' => 'Es Teh Manis', 'price' => 5000, 'description' => 'Teh tubruk diseduh segar, manisnya bisa diminta kurang.', 'image' => 'es-teh.jpg'],
                ],
                'reviews' => [
                    ['name' => 'Rizky Ramadhan', 'rating' => 5, 'days' => 22, 'comment' => 'Bumbu kacangnya beda dari yang lain, lebih kental dan wangi kacang sangrai.'],
                ],
                'posters' => [
                    ['title' => 'Siomay komplit selalu hangat', 'file' => 'ujang-1.svg', 'days' => 6, 'product' => 'Siomay Komplit', 'price' => 'Rp12.500', 'note' => 'Promo minggu ini. Bisa pesan untuk dibawa pulang.'],
                ],
            ],
            [
                'owner' => 'Larasati Wulandari',
                'email' => 'larasati@sobatlokal.id',
                'shop_name' => 'Batik Larasati',
                'category' => 'fesyen',
                'theme' => 'modern',
                'accent' => '#D92332',
                'description' => 'Batik cap tulis dan kemeja siap pakai dengan potongan modern. Semua kain dipilih sendiri dari perajin di Cirebon dan Pekalongan.',
                'address' => 'Jl. Slamet Riyadi No. 65, Laweyan, Surakarta',
                'street_address' => 'Jl. Slamet Riyadi No. 65',
                'district' => 'Laweyan',
                'area' => 'Laweyan',
                'city' => 'Surakarta',
                'province' => 'Jawa Tengah',
                'lat' => -7.5686,
                'lng' => 110.8172,
                'wa' => '081211445566',
                'hours' => '09.00 – 19.00',
                'open' => true,
                'age_days' => 12,
                'views' => 731,
                'wa_clicks' => 38,
                'maps_clicks' => 12,
                'products' => [
                    ['name' => 'Kain Batik Cap Tulis', 'price' => 185000, 'description' => 'Katun primisima 2 meter. Motif parang dan kawung, pewarna indigo alami.', 'image' => 'kain-batik.jpg'],
                    ['name' => 'Kemeja Batik Slimfit', 'price' => 245000, 'discount_price' => 199000, 'description' => 'Potongan slim, bahan adem, cocok untuk kerja maupun acara keluarga.', 'image' => 'batik-shirt.jpg'],
                    ['name' => 'Totebag Batik', 'price' => 85000, 'description' => 'Totebag kanvas dengan panel batik. Muat laptop 14 inci.', 'image' => 'totebag-batik.jpg'],
                ],
                'reviews' => [
                    ['name' => 'Melati Kusuma', 'rating' => 5, 'days' => 3, 'comment' => 'Kemejanya rapi, jahitannya kuat, dan warnanya tidak luntur setelah dicuci. Packing juga aman.', 'reply' => 'Terima kasih, Kak Melati. Kalau mau motif lain, kami bisa bantu carikan.'],
                    ['name' => 'Arif Hidayat', 'rating' => 4, 'days' => 8, 'comment' => 'Batiknya bagus, ukuran sedikit lebih kecil dari perkiraan. Sebaiknya tanya dulu ukuran detail.'],
                ],
                'posters' => [
                    ['title' => 'Koleksi kemeja batik slimfit', 'file' => 'batik-1.svg', 'days' => 2, 'product' => 'Kemeja Batik Slimfit', 'price' => 'Rp199.000', 'note' => 'Diskon koleksi baru sampai akhir bulan.'],
                ],
            ],
            [
                'owner' => 'Ningsih Rahayu',
                'email' => 'ningsih@sobatlokal.id',
                'shop_name' => 'Rumah Jahit Ningsih',
                'category' => 'jasa',
                'theme' => 'minimalis',
                'accent' => '#BE123C',
                'description' => 'Menerima permak, alterasi, dan jahit seragam. Sudah 18 tahun menjahit untuk tetangga sekitar Pandanaran. Ukuran dicek dua kali sebelum dipotong.',
                'address' => 'Jl. Pandanaran No. 9, Pandanaran, Semarang',
                'street_address' => 'Jl. Pandanaran No. 9',
                'district' => 'Pandanaran',
                'area' => 'Pandanaran',
                'city' => 'Semarang',
                'province' => 'Jawa Tengah',
                'lat' => -6.9838,
                'lng' => 110.4095,
                'wa' => '081334556677',
                'hours' => '09.00 – 17.00',
                'open' => false,
                'age_days' => 38,
                'views' => 512,
                'wa_clicks' => 29,
                'maps_clicks' => 8,
                'products' => [
                    ['name' => 'Permak Celana', 'price' => 15000, 'description' => 'Mengecilkan lingkar pinggang atau memendekkan panjang celana. Selesai 2 hari.', 'image' => 'permak.jpg'],
                    ['name' => 'Jahit Seragam Sekolah', 'price' => 85000, 'description' => 'Seragam SD sampai SMA, termasuk pasang badge. Bisa borongan.', 'image' => 'seragam.jpg'],
                    ['name' => 'Alterasi Gaun', 'price' => 120000, 'description' => 'Menyesuaikan gaun pesta atau kebaya. Konsultasi ukuran gratis.', 'image' => 'jahit.jpg'],
                ],
                'reviews' => [
                    ['name' => 'Ibu Ratna', 'rating' => 5, 'days' => 16, 'comment' => 'Permak kebaya saya rapi sekali, pas di badan. Harganya juga masuk akal.', 'reply' => 'Terima kasih, Bu Ratna. Kalau ada yang perlu disesuaikan lagi, bawa saja ke sini.'],
                ],
                'posters' => [
                    ['title' => 'Permak & alterasi rapi', 'file' => 'jahit-1.svg', 'days' => 10, 'product' => 'Permak & Alterasi', 'price' => 'Mulai Rp15.000', 'note' => 'Terima celana, kemeja, gaun, dan seragam.'],
                ],
            ],
            [
                'owner' => 'Dinda Ayu Lestari',
                'email' => 'dinda@sobatlokal.id',
                'shop_name' => 'Rajut Rasa',
                'category' => 'kerajinan',
                'theme' => 'hangat',
                'accent' => '#B45309',
                'description' => 'Boneka dan tas rajut buatan tangan, dikerjakan satu per satu di rumah. Bisa custom warna, ukuran, dan tambah nama penerima.',
                'address' => 'Jl. Danau Tamblingan No. 21, Sanur, Denpasar',
                'street_address' => 'Jl. Danau Tamblingan No. 21',
                'district' => 'Sanur',
                'area' => 'Sanur',
                'city' => 'Denpasar',
                'province' => 'Bali',
                'lat' => -8.6905,
                'lng' => 115.2626,
                'wa' => '081377889900',
                'hours' => '10.00 – 18.00',
                'open' => true,
                'age_days' => 6,
                'views' => 604,
                'wa_clicks' => 47,
                'maps_clicks' => 14,
                'products' => [
                    ['name' => 'Boneka Rajut Custom', 'price' => 85000, 'description' => 'Boneka rajut ukuran 15 cm, bisa pilih warna dan tambah nama. Pesanan 5 hari.', 'image' => 'boneka-rajut.jpg'],
                    ['name' => 'Tas Rajut Bulat', 'price' => 125000, 'discount_price' => 99000, 'description' => 'Tas rajut dengan lining kain dan tali selempang. Muat dompet dan HP.', 'image' => 'tas-rajut.jpg'],
                    ['name' => 'Topi Rajut Anak', 'price' => 65000, 'description' => 'Topi rajut lembut untuk anak 2–6 tahun. Banyak pilihan warna.', 'image' => 'topi-rajut.jpg'],
                ],
                'reviews' => [
                    ['name' => 'Puti Andini', 'rating' => 5, 'days' => 2, 'comment' => 'Boneka rajutnya lucu banget dan jahitannya rapi. Anak saya langsung suka. Terima kasih Kak Dinda!'],
                ],
                'posters' => [
                    ['title' => 'Boneka rajut custom untuk hadiah', 'file' => 'rajut-1.svg', 'days' => 1, 'product' => 'Boneka Rajut Custom', 'price' => 'Rp85.000', 'note' => 'Bisa pilih warna dan tambah nama penerima.'],
                ],
            ],
            [
                'owner' => 'Iwan Setiawan',
                'email' => 'iwan@sobatlokal.id',
                'shop_name' => 'Sate & Lontong Pak Iwan',
                'category' => 'kuliner',
                'theme' => 'hangat',
                'accent' => '#D92332',
                'description' => 'Sate ayam dibakar di atas arang begitu pesanan masuk, ditemani lontong dan es jeruk segar. Buka sore sampai malam di Losari.',
                'address' => 'Jl. Penghibur No. 130, Losari, Makassar',
                'street_address' => 'Jl. Penghibur No. 130',
                'district' => 'Losari',
                'area' => 'Losari',
                'city' => 'Makassar',
                'province' => 'Sulawesi Selatan',
                'lat' => -5.1477,
                'lng' => 119.4077,
                'wa' => '081399001122',
                'hours' => '16.00 – 23.00',
                'open' => true,
                'age_days' => 24,
                'views' => 889,
                'wa_clicks' => 102,
                'maps_clicks' => 61,
                'products' => [
                    ['name' => 'Sate Ayam 10 Tusuk', 'price' => 22000, 'description' => 'Sate ayam bakar arang, bumbu kacang, kecap, dan irisan bawang merah.', 'image' => 'sate.jpg'],
                    ['name' => 'Lontong Sayur', 'price' => 12000, 'description' => 'Lontong dengan kuah sayur santan dan serundeng.', 'image' => 'lontong.jpg'],
                    ['name' => 'Es Jeruk Peras', 'price' => 8000, 'description' => 'Jeruk peras asli, tanpa sirup. Segar untuk menemani sate.', 'image' => 'es-jeruk.jpg'],
                ],
                'reviews' => [
                    ['name' => 'Galih Permana', 'rating' => 5, 'days' => 9, 'comment' => 'Sate dibakar setelah dipesan, jadi masih panas dan wangi. Bumbunya medok.'],
                    ['name' => 'Rina Marlina', 'rating' => 4, 'days' => 4, 'comment' => 'Enak dan porsinya pas. Kalau pesan jam ramai, mending WhatsApp dulu.', 'reply' => 'Siap, Bu Rina. Pesanan WhatsApp kami dahulukan supaya tidak lama menunggu.'],
                ],
                'posters' => [
                    ['title' => 'Sate ayam bakar arang', 'file' => 'sate-1.svg', 'days' => 3, 'product' => 'Sate Ayam 10 Tusuk', 'price' => 'Rp22.000', 'note' => 'Dibakar setelah dipesan. Buka sore sampai malam.'],
                ],
            ],
        ];
    }
}
