<?php

namespace Tests\Feature;

use App\Models\PosterBlog;
use App\Models\Product;
use App\Models\UmkmProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class SobatLokalTest extends TestCase
{
    use RefreshDatabase;

    private function makeShop(array $overrides = []): array
    {
        $user = User::create([
            'name' => $overrides['owner'] ?? 'Pemilik '.Str::random(4),
            'email' => $overrides['email'] ?? Str::lower(Str::random(8)).'@contoh.test',
            'password' => 'rahasia123',
        ]);

        $profile = UmkmProfile::create(array_merge([
            'user_id' => $user->id,
            'slug' => Str::slug($overrides['shop_name'] ?? 'Toko '.Str::random(5)),
            'shop_name' => $overrides['shop_name'] ?? 'Toko '.Str::random(5),
            'category' => $overrides['category'] ?? 'kuliner',
            'description' => 'Usaha contoh untuk pengujian.',
            'address' => $overrides['address'] ?? 'Jl. Cigadung Raya No. 18, Dago, Bandung',
            'lat' => $overrides['lat'] ?? -6.8907,
            'lng' => $overrides['lng'] ?? 107.6175,
            'wa_number' => '081234567890',
            'open_hours' => '08.00 – 20.00',
            'is_open' => $overrides['is_open'] ?? true,
            'theme_preset' => $overrides['theme_preset'] ?? 'hangat',
            'accent_color' => '#C8452B',
        ]));

        return [$user, $profile];
    }

    public function test_directory_filters_by_search_and_category(): void
    {
        [, $bakso] = $this->makeShop(['shop_name' => 'Bakso Uji Rasa', 'category' => 'kuliner']);
        [, $rajut] = $this->makeShop(['shop_name' => 'Rajut Uji Tangan', 'category' => 'kerajinan']);

        Product::create([
            'umkm_id' => $bakso->id,
            'name' => 'Bakso Urat Spesial',
            'price' => 25000,
            'image_path' => 'images/seed/bakso.jpg',
        ]);

        $this->get('/?q=bakso')
            ->assertOk()
            ->assertSee('Bakso Uji Rasa')
            ->assertDontSee('Rajut Uji Tangan');

        $this->get('/?kategori=kerajinan')
            ->assertOk()
            ->assertSee('Rajut Uji Tangan')
            ->assertDontSee('Bakso Uji Rasa');

        $this->get('/?promo=1&buka=1')
            ->assertOk()
            ->assertDontSee('Rajut Uji Tangan');
    }

    public function test_storefront_shows_products_and_accepts_review(): void
    {
        [, $profile] = $this->makeShop(['shop_name' => 'Warung Uji']);

        Product::create([
            'umkm_id' => $profile->id,
            'name' => 'Produk Uji',
            'price' => 15000,
            'image_path' => 'images/seed/kopi-susu.jpg',
        ]);

        $this->get(route('storefront', $profile))
            ->assertOk()
            ->assertSee('Warung Uji')
            ->assertSee('Produk Uji');

        $this->post(route('reviews.store', $profile), [
            'reviewer_name' => 'Rina Uji',
            'rating' => 5,
            'comment' => 'Pelayanannya ramah dan rasanya enak.',
        ])->assertRedirect(route('storefront', $profile).'#ulasan');

        $this->assertDatabaseHas('reviews', [
            'umkm_id' => $profile->id,
            'reviewer_name' => 'Rina Uji',
            'rating' => 5,
        ]);
    }

    public function test_demo_login_and_settings_update(): void
    {
        [$user, $profile] = $this->makeShop([
            'owner' => 'Ayu Prameswari',
            'email' => 'demo@sobatlokal.id',
            'shop_name' => 'Kopi Sudut Gang',
        ]);

        $this->get(route('demo'))
            ->assertRedirect(route('dashboard'));

        $this->assertAuthenticatedAs($user);

        $this->actingAs($user)->put(route('settings.update'), [
            'shop_name' => 'Kopi Sudut Gang Baru',
            'category' => 'kuliner',
            'description' => 'Kedai kopi kecil di gang.',
            'address' => 'Jl. Cigadung Raya No. 18, Dago, Bandung',
            'wa_number' => '081220314455',
            'open_hours' => '08.00 – 22.00',
            'theme_preset' => 'modern',
            'accent_color' => '#0F766E',
        ])->assertRedirect();

        $this->assertDatabaseHas('umkm_profiles', [
            'id' => $profile->id,
            'shop_name' => 'Kopi Sudut Gang Baru',
            'theme_preset' => 'modern',
            'accent_color' => '#0F766E',
        ]);
    }

    public function test_seller_cannot_edit_another_sellers_product(): void
    {
        [$owner, $profile] = $this->makeShop(['shop_name' => 'Toko Pemilik']);

        $product = Product::create([
            'umkm_id' => $profile->id,
            'name' => 'Produk Milik Orang',
            'price' => 10000,
            'image_path' => 'images/seed/kopi-susu.jpg',
        ]);

        [$other] = $this->makeShop(['shop_name' => 'Toko Lain']);

        $this->actingAs($other)
            ->get(route('products.edit', $product))
            ->assertForbidden();

        $this->actingAs($other)
            ->delete(route('products.destroy', $product))
            ->assertForbidden();

        $this->assertDatabaseHas('products', ['id' => $product->id]);
    }

    public function test_poster_generation_returns_local_captions(): void
    {
        Storage::fake('public');
        [$user] = $this->makeShop(['shop_name' => 'Kopi Sudut Gang']);

        $response = $this->actingAs($user)->postJson(route('poster.generate'), [
            'preset' => 'ref-1',
            'product_name' => 'Kopi Susu Gula Aren',
            'price_text' => 'Rp15.000',
            'notes' => 'Promo pagi',
            'product_photo' => UploadedFile::fake()->image('produk.jpg', 800, 1000),
        ]);

        $response->assertOk()
            ->assertJsonPath('caption_source', 'template')
            ->assertJsonPath('ai_image', false)
            ->assertJsonStructure(['base_url', 'product_url', 'captions' => ['whatsapp', 'instagram', 'tiktok']]);

        $this->assertNotEmpty($response->json('captions.whatsapp'));
    }

    public function test_poster_can_be_published_and_deleted_by_owner(): void
    {
        Storage::fake('public');
        [$user, $profile] = $this->makeShop(['shop_name' => 'Kopi Sudut Gang']);

        $image = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/lK3fWQAAAABJRU5ErkJggg==';

        $this->actingAs($user)->post(route('poster.publish'), [
            'title' => 'Promo kopi pagi',
            'caption' => 'Kopi susu gula aren hanya Rp15.000 pagi ini.',
            'poster_image' => $image,
            'captions_json' => json_encode([
                'whatsapp' => 'Halo, promo kopi pagi!',
                'instagram' => 'Promo kopi pagi di Kopi Sudut Gang.',
                'tiktok' => 'Kopi pagi Rp15.000!',
            ]),
        ])->assertRedirect(route('poster.index'));

        $poster = PosterBlog::firstOrFail();
        $this->assertSame($profile->id, $poster->umkm_id);
        $this->assertTrue($poster->is_published);

        [$other] = $this->makeShop(['shop_name' => 'Toko Lain']);

        $this->actingAs($other)
            ->delete(route('poster.destroy', $poster))
            ->assertForbidden();

        $this->actingAs($user)
            ->delete(route('poster.destroy', $poster))
            ->assertRedirect();

        $this->assertDatabaseCount('posters_blog', 0);
    }

    public function test_poster_publish_rejects_non_image_payload(): void
    {
        [$user] = $this->makeShop();

        $this->from(route('poster.index'))->actingAs($user)->post(route('poster.publish'), [
            'title' => 'Judul',
            'caption' => 'Caption yang cukup panjang.',
            'poster_image' => 'bukan-gambar',
        ])->assertSessionHasErrors('poster_image');
    }
}
