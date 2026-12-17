<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\PosterBlog;
use App\Models\Product;
use App\Models\Review;
use App\Models\UmkmProfile;
use App\Models\User;
use App\Services\AiAssistantService;
use App\Services\AiPosterService;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SobatLokalTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Cache::flush();
    }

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
            'city' => $overrides['city'] ?? null,
            'province' => $overrides['province'] ?? null,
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
        config(['services.gemini.key' => null]);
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

    public function test_sitemap_xml_returns_valid_xml_with_public_and_shop_urls(): void
    {
        [, $jakarta] = $this->makeShop(['shop_name' => 'Warung Sitemap Jakarta', 'address' => 'Jakarta']);
        [, $surabaya] = $this->makeShop(['shop_name' => 'Kopi Sitemap Surabaya', 'address' => 'Surabaya']);

        $response = $this->get('/sitemap.xml');

        $response->assertOk();
        $this->assertStringContainsString('xml', strtolower((string) $response->headers->get('Content-Type')));

        $content = (string) $response->getContent();
        $xml = simplexml_load_string($content);
        $this->assertNotFalse($xml, 'Response /sitemap.xml harus berupa XML yang valid.');

        $this->assertStringContainsString('<loc>'.route('home').'</loc>', $content);
        $this->assertStringContainsString('<loc>'.route('favorites').'</loc>', $content);
        $this->assertStringContainsString('<loc>'.route('storefront', $jakarta).'</loc>', $content);
        $this->assertStringContainsString('<loc>'.route('storefront', $surabaya).'</loc>', $content);
    }

    public function test_robots_txt_and_llms_txt_exist_with_expected_content(): void
    {
        $robotsPath = public_path('robots.txt');
        $llmsPath = public_path('llms.txt');

        $this->assertFileExists($robotsPath);
        $this->assertFileExists($llmsPath);

        $robots = (string) file_get_contents($robotsPath);
        $this->assertStringContainsString('Allow: /', $robots);
        $this->assertStringContainsString('Sitemap: /sitemap.xml', $robots);
        $this->assertStringContainsString('Disallow: /dashboard', $robots);
        $this->assertStringContainsString('Disallow: /developer', $robots);
        $this->assertStringContainsString('Disallow: /masuk', $robots);
        $this->assertStringContainsString('Disallow: /daftar', $robots);
        $this->assertStringContainsString('Disallow: /masuk-demo', $robots);
        $this->assertStringContainsString('Disallow: /masuk-demo-user', $robots);
        $this->assertStringContainsString('Disallow: /keluar', $robots);
        $this->assertStringContainsString('Disallow: /favorit/sync', $robots);
        $this->assertStringContainsString('Disallow: /favorit/toggle', $robots);
        $this->assertStringContainsString('Disallow: /favorit/clear', $robots);

        $llms = (string) file_get_contents($llmsPath);
        $this->assertStringContainsString('SobatLokal', $llms);
        $this->assertStringContainsString('/favorit', $llms);
        $this->assertStringContainsString('/toko/{slug}', $llms);
        $this->assertStringContainsString('?provinsi=', $llms);
        $this->assertStringContainsString('?kota=', $llms);
        $this->assertStringContainsString('{slug}.{domain}', $llms);
        $this->assertStringContainsString('/masuk-demo-user', $llms);
        $this->assertStringContainsString('kuliner', $llms);
        $this->assertStringContainsString('kerajinan', $llms);
        $this->assertStringContainsString('fesyen', $llms);
        $this->assertStringContainsString('jasa', $llms);
    }

    public function test_home_page_includes_canonical_twitter_card_and_json_ld_schema(): void
    {
        $response = $this->get('/');

        $response->assertOk()
            ->assertSee('rel="canonical"', false)
            ->assertSee('name="twitter:card"', false)
            ->assertSee('application/ld+json', false)
            ->assertSee('"@type":"WebSite"', false)
            ->assertSee('"@type":"Organization"', false);
    }

    public function test_directory_filters_by_kota_and_renders_kota_selector(): void
    {
        $this->makeShop([
            'shop_name' => 'Warung Nusantara Jakarta',
            'address' => 'Jl. Kemang Selatan No. 42, Kemang, Jakarta',
        ]);
        $this->makeShop([
            'shop_name' => 'Kerajinan Tangan Surabaya',
            'address' => 'Jl. Raya Darmo No. 87, Darmo, Surabaya',
        ]);

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Public/Home')
                ->where('cities', fn ($cities) => collect($cities)->contains('Jakarta') && collect($cities)->contains('Surabaya'))
            );

        $this->get('/?kota=Jakarta')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Public/Home')
                ->where('selectedCity', 'Jakarta')
                ->where('shops', fn ($shops) => collect($shops)->pluck('shop_name')->contains('Warung Nusantara Jakarta')
                    && ! collect($shops)->pluck('shop_name')->contains('Kerajinan Tangan Surabaya'))
            );

        $this->get('/?kota=Surabaya')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Public/Home')
                ->where('selectedCity', 'Surabaya')
                ->where('shops', fn ($shops) => collect($shops)->pluck('shop_name')->contains('Kerajinan Tangan Surabaya')
                    && ! collect($shops)->pluck('shop_name')->contains('Warung Nusantara Jakarta'))
            );
    }

    public function test_directory_filters_by_provinsi_and_renders_provinsi_selector(): void
    {
        $this->makeShop([
            'shop_name' => 'Kopi Betawi Jakarta',
            'address' => 'Jl. Kemang Selatan No. 42, Kemang, Jakarta',
            'city' => 'Jakarta Selatan',
            'province' => 'DKI Jakarta',
        ]);
        $this->makeShop([
            'shop_name' => 'Batik Solo Asli',
            'address' => 'Jl. Slamet Riyadi No. 12, Surakarta',
            'city' => 'Surakarta',
            'province' => 'Jawa Tengah',
        ]);

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Public/Home')
                ->where('provinces', fn ($provinces) => collect($provinces)->contains('DKI Jakarta') && collect($provinces)->contains('Jawa Tengah'))
            );

        $this->get('/?provinsi=DKI+Jakarta')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Public/Home')
                ->where('selectedProvince', 'DKI Jakarta')
                ->where('shops', fn ($shops) => collect($shops)->pluck('shop_name')->contains('Kopi Betawi Jakarta')
                    && ! collect($shops)->pluck('shop_name')->contains('Batik Solo Asli'))
            );
    }

    public function test_umkm_wa_link_does_not_contain_double_period(): void
    {
        [, $profile] = $this->makeShop(['shop_name' => 'Warung Sate Madura']);

        $link = $profile->waLink();
        $this->assertStringNotContainsString('..', $link);

        $productLink = $profile->waLink('Sate Ayam');
        $this->assertStringNotContainsString('..', $productLink);
    }

    public function test_authenticated_user_can_toggle_and_sync_favorites(): void
    {
        [$user, $profile] = $this->makeShop(['shop_name' => 'Kedai Favorit']);

        $this->actingAs($user)
            ->postJson(route('favorites.toggle', $profile))
            ->assertOk()
            ->assertJson([
                'favorited' => true,
                'slugs' => [$profile->slug],
            ]);

        $this->actingAs($user)
            ->getJson(route('favorites.sync'))
            ->assertOk()
            ->assertJson([
                'slugs' => [$profile->slug],
            ]);
    }

    public function test_developer_routes_enforce_role_and_allow_toggling_umkm(): void
    {
        [$umkmUser, $profile] = $this->makeShop([
            'email' => 'demo@sobatlokal.id',
            'shop_name' => 'Toko UMKM Biasa',
            'is_open' => true,
        ]);

        $devUser = User::create([
            'name' => 'Developer SobatLokal',
            'email' => 'dev@sobatlokal.id',
            'password' => 'dev1234',
            'role' => 'developer',
        ]);

        $this->actingAs($umkmUser)
            ->get(route('developer.index'))
            ->assertForbidden();

        $this->actingAs($devUser)
            ->get(route('developer.index'))
            ->assertOk()
            ->assertSee('Toko UMKM Biasa');

        $this->actingAs($devUser)
            ->patch(route('developer.toggle', $profile))
            ->assertRedirect();

        $this->assertFalse((bool) $profile->fresh()->is_open);
    }

    public function test_demo_accounts_for_umkm_and_buyer_login_to_respective_pages(): void
    {
        $this->makeShop([
            'email' => 'demo@sobatlokal.id',
            'shop_name' => 'Kopi Sudut Gang',
        ]);

        User::create([
            'name' => 'Sari Wulandari',
            'email' => 'pembeli@sobatlokal.id',
            'password' => 'demo1234',
            'role' => 'pembeli',
        ]);

        $this->get('/masuk-demo')
            ->assertRedirect('/dashboard');
        $this->assertAuthenticated();

        $this->post('/keluar')->assertRedirect('/');

        $this->get('/masuk-demo-user')
            ->assertRedirect('/favorit');
        $this->assertAuthenticated();
        $this->assertSame('pembeli', auth()->user()->role);
    }

    public function test_subdomain_routes_to_storefront_and_storefront_url_helper_respects_config(): void
    {
        [, $profile] = $this->makeShop([
            'shop_name' => 'Kopi Sudut Gang',
        ]);

        $this->get('http://'.$profile->slug.'.sobatlokal.test/')
            ->assertOk()
            ->assertSee('Kopi Sudut Gang');

        config(['app.storefront_domain' => null]);
        $this->assertStringContainsString('/toko/'.$profile->slug, storefront_url($profile));

        config(['app.storefront_domain' => 'sobatlokal.id']);
        $this->assertSame('http://'.$profile->slug.'.sobatlokal.id', storefront_url($profile));
    }

    public function test_all_three_themes_render_on_path_and_subdomain_storefronts(): void
    {
        foreach (['hangat', 'minimalis', 'modern'] as $theme) {
            [, $profile] = $this->makeShop([
                'shop_name' => 'Toko Tema '.ucfirst($theme),
                'theme_preset' => $theme,
            ]);

            $product = Product::create([
                'umkm_id' => $profile->id,
                'name' => 'Produk '.ucfirst($theme),
                'price' => 18000,
                'image_path' => 'images/seed/kopi-susu.jpg',
            ]);

            Model::preventLazyLoading(true);
            try {
                $this->get(route('storefront', $profile))
                    ->assertOk()
                    ->assertInertia(fn (Assert $page) => $page
                        ->component('Storefront/Show')
                        ->where('umkm.theme_preset', $theme)
                        ->where('umkm.shop_name', $profile->shop_name)
                        ->where('umkm.owner_name', $profile->user->name)
                        ->where('products.0.name', $product->name)
                    );

                $this->get('http://'.$profile->slug.'.sobatlokal.test/')
                    ->assertOk()
                    ->assertInertia(fn (Assert $page) => $page
                        ->component('Storefront/Show')
                        ->where('umkm.theme_preset', $theme)
                        ->where('umkm.shop_name', $profile->shop_name)
                        ->where('umkm.owner_name', $profile->user->name)
                        ->where('products.0.name', $product->name)
                    );
            } finally {
                Model::preventLazyLoading(false);
            }
        }
    }

    public function test_main_app_url_helper_anchors_to_app_url_even_from_subdomain_context(): void
    {
        [, $profile] = $this->makeShop(['shop_name' => 'Kedai Subdomain Helper']);

        $this->get('http://'.$profile->slug.'.sobatlokal.test/')
            ->assertOk();

        config(['app.url' => 'http://sobatlokal.test:8000']);

        $this->assertSame('http://sobatlokal.test:8000/favorit', main_app_url('/favorit'));
        $this->assertSame('http://sobatlokal.test:8000/favorit', main_app_url('favorit'));
        $this->assertTrue(str_starts_with(main_app_url('/'), 'http://sobatlokal.test:8000'));
        $this->assertFalse(str_contains(main_app_url('/favorit'), $profile->slug));

        config(['app.url' => '']);

        $this->assertTrue(str_ends_with(main_app_url('/favorit'), '/favorit'));
        $this->assertFalse(str_contains(main_app_url('/favorit'), $profile->slug));
    }

    public function test_pembeli_and_developer_are_forbidden_from_dashboard_routes(): void
    {
        $buyer = User::create([
            'name' => 'Pembeli Biasa',
            'email' => 'buyer-guard@contoh.test',
            'password' => 'rahasia123',
            'role' => 'pembeli',
        ]);

        $dev = User::create([
            'name' => 'Developer Guard',
            'email' => 'dev-guard@contoh.test',
            'password' => 'rahasia123',
            'role' => 'developer',
        ]);

        foreach ([$buyer, $dev] as $user) {
            $this->actingAs($user)->get(route('dashboard'))->assertForbidden();
            $this->actingAs($user)->patch(route('dashboard.toggle'))->assertForbidden();
            $this->actingAs($user)->get(route('products.index'))->assertForbidden();
            $this->actingAs($user)->get(route('products.create'))->assertForbidden();
            $this->actingAs($user)->post(route('products.store'))->assertForbidden();
            $this->actingAs($user)->get(route('reviews.index'))->assertForbidden();
            $this->actingAs($user)->get(route('settings.edit'))->assertForbidden();
            $this->actingAs($user)->put(route('settings.update'))->assertForbidden();
            $this->actingAs($user)->get(route('settings.qr'))->assertForbidden();
            $this->actingAs($user)->get(route('poster.index'))->assertForbidden();
            $this->actingAs($user)->post(route('poster.publish'))->assertForbidden();
        }

        $this->actingAs($buyer)->get(route('developer.index'))->assertForbidden();
    }

    public function test_authenticated_users_visiting_login_or_register_redirect_by_role(): void
    {
        [$umkmUser] = $this->makeShop(['email' => 'umkm-redir@contoh.test']);

        $buyer = User::create([
            'name' => 'Pembeli Redirect',
            'email' => 'buyer-redir@contoh.test',
            'password' => 'rahasia123',
            'role' => 'pembeli',
        ]);

        $dev = User::create([
            'name' => 'Developer Redirect',
            'email' => 'dev-redir@contoh.test',
            'password' => 'rahasia123',
            'role' => 'developer',
        ]);

        $this->actingAs($umkmUser)->get(route('login'))->assertRedirect(route('dashboard'));
        $this->actingAs($umkmUser)->get(route('register'))->assertRedirect(route('dashboard'));

        $this->actingAs($buyer)->get(route('login'))->assertRedirect(route('favorites'));
        $this->actingAs($buyer)->get(route('register'))->assertRedirect(route('favorites'));

        $this->actingAs($dev)->get(route('login'))->assertRedirect(route('developer.index'));
        $this->actingAs($dev)->get(route('register'))->assertRedirect(route('developer.index'));
    }

    public function test_favorites_page_sync_toggle_and_clear_endpoint(): void
    {
        $this->get(route('favorites'))->assertOk();
        $this->getJson(route('favorites.sync'))->assertUnauthorized();
        $this->deleteJson(route('favorites.clear'))->assertUnauthorized();

        $buyer = User::create([
            'name' => 'Pembeli Favorit',
            'email' => 'buyer-fav@contoh.test',
            'password' => 'rahasia123',
            'role' => 'pembeli',
        ]);

        [, $shopA] = $this->makeShop(['shop_name' => 'Kedai Favorit Satu']);
        [, $shopB] = $this->makeShop(['shop_name' => 'Kedai Favorit Dua']);

        $this->actingAs($buyer)
            ->postJson(route('favorites.toggle', $shopA))
            ->assertOk()
            ->assertJson([
                'favorited' => true,
                'slugs' => [$shopA->slug],
            ]);

        $this->actingAs($buyer)
            ->postJson(route('favorites.toggle', $shopB))
            ->assertOk()
            ->assertJsonPath('favorited', true);

        $this->assertDatabaseCount('favorites', 2);

        $this->actingAs($buyer)
            ->deleteJson(route('favorites.clear'))
            ->assertOk()
            ->assertExactJson(['slugs' => []]);

        $this->assertDatabaseCount('favorites', 0);

        $this->actingAs($buyer)
            ->getJson(route('favorites.sync'))
            ->assertOk()
            ->assertExactJson(['slugs' => []]);
    }

    public function test_empty_directory_search_returns_ok_with_unfiltered_hero_shop(): void
    {
        [, $shop] = $this->makeShop(['shop_name' => 'Warung Tetangga Sejati']);

        Product::create([
            'umkm_id' => $shop->id,
            'name' => 'Nasi Uduk Hangat',
            'price' => 14000,
            'image_path' => 'images/seed/kopi-susu.jpg',
        ]);

        $this->get('/?q=tidakada')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Public/Home')
                ->has('shops', 0)
                ->where('heroShop.shop_name', 'Warung Tetangga Sejati')
            );
    }

    public function test_register_creates_umkm_user_and_profile_with_nusantara_red_default_accent(): void
    {
        $this->post(route('register.store'), [
            'name' => 'Siti Aminah',
            'shop_name' => 'Kedai Maju Bersama',
            'category' => 'kuliner',
            'wa_number' => '081234567890',
            'email' => 'kedai@contoh.test',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
        ])->assertRedirect(route('dashboard'));

        $this->assertAuthenticated();

        $this->assertDatabaseHas('users', [
            'email' => 'kedai@contoh.test',
            'role' => 'umkm',
        ]);

        $this->assertDatabaseHas('umkm_profiles', [
            'shop_name' => 'Kedai Maju Bersama',
            'slug' => 'kedai-maju-bersama',
            'category' => 'kuliner',
            'theme_preset' => 'minimalis',
            'accent_color' => '#D92332',
        ]);
    }

    public function test_seller_product_crud_and_clearing_discount_price_when_promo_unchecked(): void
    {
        Storage::fake('public');
        [$user, $profile] = $this->makeShop(['shop_name' => 'Kedai CRUD']);

        $this->actingAs($user)->post(route('products.store'), [
            'name' => 'Es Kopi Susu',
            'price' => 20000,
            'is_promo' => '1',
            'discount_price' => 15000,
            'description' => 'Kopi susu segar.',
            'image' => UploadedFile::fake()->image('es-kopi.jpg', 500, 500),
        ])->assertRedirect(route('products.index'));

        $product = Product::where('umkm_id', $profile->id)->firstOrFail();
        $this->assertTrue((bool) $product->is_promo);
        $this->assertSame(15000, $product->discount_price);
        Storage::disk('public')->assertExists($product->image_path);

        $this->actingAs($user)->put(route('products.update', $product), [
            'name' => 'Es Kopi Baru',
            'price' => 22000,
            'discount_price' => 15000,
            'description' => 'Versi terbaru tanpa promo.',
        ])->assertRedirect(route('products.index'));

        $this->assertDatabaseHas('products', [
            'id' => $product->id,
            'name' => 'Es Kopi Baru',
            'price' => 22000,
            'is_promo' => false,
            'discount_price' => null,
        ]);

        $imagePath = $product->image_path;

        $this->actingAs($user)->delete(route('products.destroy', $product))
            ->assertRedirect(route('products.index'));

        $this->assertDatabaseMissing('products', ['id' => $product->id]);
        Storage::disk('public')->assertMissing($imagePath);
    }

    public function test_seller_review_reply_ownership_toggle_status_and_qr_card(): void
    {
        [$owner, $profile] = $this->makeShop(['shop_name' => 'Warung Ulasan', 'is_open' => true]);
        [$other] = $this->makeShop(['shop_name' => 'Warung Sebelah']);

        $review = Review::create([
            'umkm_id' => $profile->id,
            'reviewer_name' => 'Budi Santoso',
            'rating' => 5,
            'comment' => 'Sambalnya mantap dan porsinya pas.',
        ]);

        $this->actingAs($owner)->get(route('reviews.index'))
            ->assertOk()
            ->assertSee($review->comment);

        $this->actingAs($other)->patch(route('reviews.reply', $review), [
            'seller_reply' => 'Balasan tidak sah',
        ])->assertForbidden();

        $this->actingAs($owner)->patch(route('reviews.reply', $review), [
            'seller_reply' => 'Terima kasih sudah mampir!',
        ])->assertRedirect();

        $this->assertDatabaseHas('reviews', [
            'id' => $review->id,
            'seller_reply' => 'Terima kasih sudah mampir!',
        ]);
        $this->assertNotNull($review->fresh()->replied_at);

        $this->actingAs($owner)->patch(route('dashboard.toggle'))
            ->assertRedirect();
        $this->assertFalse((bool) $profile->fresh()->is_open);

        $this->actingAs($owner)->get(route('settings.qr'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard/QrCard')
                ->where('profile.shop_name', $profile->shop_name)
                ->where('qrSvg', fn ($svg) => is_string($svg) && str_contains($svg, '<svg'))
            );
    }

    public function test_settings_maps_embed_url_accepts_google_https_and_rejects_unsafe_urls(): void
    {
        [$user, $profile] = $this->makeShop(['shop_name' => 'Toko Peta Aman']);

        $basePayload = [
            'shop_name' => 'Toko Peta Aman',
            'category' => 'kuliner',
            'wa_number' => '081234567890',
            'theme_preset' => 'minimalis',
            'accent_color' => '#D92332',
        ];

        $validEmbed = 'https://www.google.com/maps/embed?pb=123';
        $this->actingAs($user)->put(route('settings.update'), $basePayload + [
            'maps_embed_url' => $validEmbed,
        ])->assertRedirect();

        $this->assertDatabaseHas('umkm_profiles', [
            'id' => $profile->id,
            'maps_embed_url' => $validEmbed,
        ]);

        $validMapsQuery = 'https://maps.google.com/maps?q=bandung&output=embed';
        $this->actingAs($user)->put(route('settings.update'), $basePayload + [
            'maps_embed_url' => $validMapsQuery,
        ])->assertRedirect();

        $this->assertDatabaseHas('umkm_profiles', [
            'id' => $profile->id,
            'maps_embed_url' => $validMapsQuery,
        ]);

        $validMapsCoId = 'https://maps.google.co.id/maps?q=bandung&output=embed';
        $this->actingAs($user)->put(route('settings.update'), $basePayload + [
            'maps_embed_url' => $validMapsCoId,
        ])->assertRedirect();

        $this->assertDatabaseHas('umkm_profiles', [
            'id' => $profile->id,
            'maps_embed_url' => $validMapsCoId,
        ]);

        $this->actingAs($user)->put(route('settings.update'), $basePayload + [
            'maps_embed_url' => '',
        ])->assertRedirect();

        $this->assertDatabaseHas('umkm_profiles', [
            'id' => $profile->id,
            'maps_embed_url' => null,
        ]);

        foreach ([
            'javascript:alert(1)',
            'http://maps.google.com/maps?q=bandung&output=embed',
            'https://evil.example.com/embed',
            'https://google.com/maps/embed/../evil',
            'https://www.google.com/maps/embed/../../url?q=https://evil.com',
            'https://www.google.com/maps/embedevil',
            'https://www.google.com/maps?q=bandung&foooutput=embed',
            'https://www.google.com/maps?q=bandung&output=embedevil',
            'https://www.google.com/maps?q=output=embed',
            'https://evil@www.google.com/maps/embed?pb=123',
            'https://www.google.com:8443/maps/embed?pb=123',
        ] as $unsafeUrl) {
            $this->from(route('settings.edit'))
                ->actingAs($user)
                ->put(route('settings.update'), $basePayload + [
                    'maps_embed_url' => $unsafeUrl,
                ])
                ->assertSessionHasErrors('maps_embed_url');
        }
    }

    public function test_subdomain_track_and_review_submission_preserve_subdomain_redirect(): void
    {
        [, $profile] = $this->makeShop(['shop_name' => 'Kedai Subdomain']);

        $this->post('http://'.$profile->slug.'.sobatlokal.test/track/wa')
            ->assertOk()
            ->assertJson(['ok' => true]);

        $this->post('http://'.$profile->slug.'.sobatlokal.test/track/maps')
            ->assertOk()
            ->assertJson(['ok' => true]);

        $this->post('http://'.$profile->slug.'.sobatlokal.test/track/lainnya')
            ->assertNotFound();

        $fresh = $profile->fresh();
        $this->assertSame(1, $fresh->wa_clicks);
        $this->assertSame(1, $fresh->maps_clicks);

        config(['app.storefront_domain' => 'sobatlokal.test']);

        $this->post('http://'.$profile->slug.'.sobatlokal.test/reviews', [
            'reviewer_name' => 'Dewi Subdomain',
            'rating' => 5,
            'comment' => 'Tempatnya nyaman dan pelayanannya cepat.',
        ])->assertRedirect(storefront_url($profile).'#ulasan');

        $this->assertDatabaseHas('reviews', [
            'umkm_id' => $profile->id,
            'reviewer_name' => 'Dewi Subdomain',
            'rating' => 5,
        ]);
    }

    public function test_developer_panel_filters_by_search_status_and_province(): void
    {
        $dev = User::create([
            'name' => 'Developer Filter',
            'email' => 'dev-filter@contoh.test',
            'password' => 'rahasia123',
            'role' => 'developer',
        ]);

        $this->makeShop([
            'shop_name' => 'Warung Terbuka Bandung',
            'is_open' => true,
            'address' => 'Jl. Dago No. 18, Bandung',
            'city' => 'Bandung',
            'province' => 'Jawa Barat',
        ]);

        $this->makeShop([
            'shop_name' => 'Jahit Tutup Surabaya',
            'is_open' => false,
            'address' => 'Jl. Raya Darmo No. 87, Surabaya',
            'city' => 'Surabaya',
            'province' => 'Jawa Timur',
        ]);

        $this->actingAs($dev)->get('/developer?q=Bandung')
            ->assertOk()
            ->assertSee('Warung Terbuka Bandung')
            ->assertDontSee('Jahit Tutup Surabaya');

        $this->actingAs($dev)->get('/developer?status=buka')
            ->assertOk()
            ->assertSee('Warung Terbuka Bandung')
            ->assertDontSee('Jahit Tutup Surabaya');

        $this->actingAs($dev)->get('/developer?status=tutup')
            ->assertOk()
            ->assertSee('Jahit Tutup Surabaya')
            ->assertDontSee('Warung Terbuka Bandung');

        $this->actingAs($dev)->get('/developer?provinsi=Jawa+Timur')
            ->assertOk()
            ->assertSee('Jahit Tutup Surabaya')
            ->assertDontSee('Warung Terbuka Bandung');
    }

    public function test_poster_delete_does_not_fail_on_seeded_image_prefix(): void
    {
        Storage::fake('public');
        [$user, $profile] = $this->makeShop(['shop_name' => 'Toko Poster Seed']);

        Storage::disk('public')->put('images/seed-posters/kopi-1.svg', '<svg/>');

        $poster = PosterBlog::create([
            'umkm_id' => $profile->id,
            'title' => 'Poster Seed Demo',
            'caption' => 'Poster bawaan dari folder images.',
            'poster_image_path' => 'images/seed-posters/kopi-1.svg',
            'is_published' => true,
        ]);

        $leadingSlashPoster = PosterBlog::create([
            'umkm_id' => $profile->id,
            'title' => 'Poster Seed Slash',
            'caption' => 'Poster bawaan dengan slash di awal.',
            'poster_image_path' => '/images/seed-posters/kopi-1.svg',
            'is_published' => true,
        ]);

        $this->actingAs($user)
            ->delete(route('poster.destroy', $poster))
            ->assertRedirect();

        $this->actingAs($user)
            ->delete(route('poster.destroy', $leadingSlashPoster))
            ->assertRedirect();

        $this->assertDatabaseMissing('posters_blog', ['id' => $poster->id]);
        $this->assertDatabaseMissing('posters_blog', ['id' => $leadingSlashPoster->id]);
        Storage::disk('public')->assertExists('images/seed-posters/kopi-1.svg');
    }

    public function test_registration_validation_boundaries_and_duplicate_shop_slug(): void
    {
        $this->withoutMiddleware(ThrottleRequests::class);

        $this->makeShop([
            'email' => 'sudah-ada@contoh.test',
            'shop_name' => 'Kedai Unik',
        ]);

        $base = [
            'name' => 'Budi Daftar',
            'shop_name' => 'Kedai Baru',
            'category' => 'kuliner',
            'wa_number' => '081234567890',
            'email' => 'baru@contoh.test',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
        ];

        $this->from(route('register'))->post(route('register.store'), array_merge($base, [
            'wa_number' => '08123456',
        ]))->assertSessionHasErrors('wa_number');

        $this->from(route('register'))->post(route('register.store'), array_merge($base, [
            'wa_number' => '0812345678901234',
        ]))->assertSessionHasErrors('wa_number');

        $this->from(route('register'))->post(route('register.store'), array_merge($base, [
            'password' => 'pendek1',
            'password_confirmation' => 'pendek1',
        ]))->assertSessionHasErrors('password');

        $this->from(route('register'))->post(route('register.store'), array_merge($base, [
            'password_confirmation' => 'tidak-cocok',
        ]))->assertSessionHasErrors('password');

        $this->from(route('register'))->post(route('register.store'), array_merge($base, [
            'email' => 'sudah-ada@contoh.test',
        ]))->assertSessionHasErrors('email');

        $this->post(route('register.store'), array_merge($base, [
            'shop_name' => 'Kedai Unik',
        ]))->assertRedirect(route('dashboard'));

        $this->assertDatabaseHas('umkm_profiles', [
            'shop_name' => 'Kedai Unik',
            'slug' => 'kedai-unik-2',
        ]);
    }

    public function test_failed_login_shows_error_and_logout_invalidates_session(): void
    {
        [$user] = $this->makeShop(['email' => 'login-uji@contoh.test']);

        $this->from(route('login'))
            ->post(route('login.attempt'), [
                'email' => 'login-uji@contoh.test',
                'password' => 'salah-total',
            ])
            ->assertRedirect(route('login'))
            ->assertSessionHasErrors('email');

        $this->assertGuest();

        $this->actingAs($user);
        $oldToken = session()->token();

        $this->post(route('logout'))
            ->assertRedirect(route('home'));

        $this->assertGuest();
        $this->assertNotSame($oldToken, session()->token());

        $this->get(route('dashboard'))
            ->assertRedirect(route('login'));
    }

    public function test_product_crud_validation_boundaries_and_invalid_mime(): void
    {
        Storage::fake('public');
        [$user, $profile] = $this->makeShop(['shop_name' => 'Kedai Validasi Produk']);

        $validImage = UploadedFile::fake()->image('valid.jpg', 400, 400);

        $this->from(route('products.create'))->actingAs($user)->post(route('products.store'), [
            'name' => 'Produk Murah Sekali',
            'price' => 499,
            'image' => $validImage,
        ])->assertSessionHasErrors('price');

        $this->from(route('products.create'))->actingAs($user)->post(route('products.store'), [
            'name' => 'Produk Mahal Sekali',
            'price' => 100000001,
            'image' => UploadedFile::fake()->image('valid2.jpg', 400, 400),
        ])->assertSessionHasErrors('price');

        $this->from(route('products.create'))->actingAs($user)->post(route('products.store'), [
            'name' => 'Produk Promo Sama',
            'price' => 20000,
            'is_promo' => '1',
            'discount_price' => 20000,
            'image' => UploadedFile::fake()->image('valid3.jpg', 400, 400),
        ])->assertSessionHasErrors('discount_price');

        $this->from(route('products.create'))->actingAs($user)->post(route('products.store'), [
            'name' => 'Produk Promo Kosong',
            'price' => 20000,
            'is_promo' => '1',
            'image' => UploadedFile::fake()->image('valid4.jpg', 400, 400),
        ])->assertSessionHasErrors('discount_price');

        $this->from(route('products.create'))->actingAs($user)->post(route('products.store'), [
            'name' => 'Produk File Salah',
            'price' => 15000,
            'image' => UploadedFile::fake()->create('bad.txt', 10, 'text/plain'),
        ])->assertSessionHasErrors('image');

        $product = Product::create([
            'umkm_id' => $profile->id,
            'name' => 'Produk Awal',
            'price' => 15000,
            'image_path' => 'images/seed/kopi-susu.jpg',
        ]);

        $this->from(route('products.edit', $product))->actingAs($user)->put(route('products.update', $product), [
            'name' => 'Produk Awal',
            'price' => 499,
        ])->assertSessionHasErrors('price');

        $this->from(route('products.edit', $product))->actingAs($user)->put(route('products.update', $product), [
            'name' => 'Produk Awal',
            'price' => 15000,
            'is_promo' => '1',
            'discount_price' => null,
        ])->assertSessionHasErrors('discount_price');
    }

    public function test_review_validation_boundaries_and_rate_limit_throttle(): void
    {
        [, $profile] = $this->makeShop(['shop_name' => 'Warung Throttle']);

        $this->withServerVariables(['REMOTE_ADDR' => '10.99.1.1'])
            ->from(route('storefront', $profile))
            ->post(route('reviews.store', $profile), [
                'reviewer_name' => 'Siti',
                'rating' => 5,
                'comment' => 'abc',
            ])->assertSessionHasErrors('comment');

        $this->withServerVariables(['REMOTE_ADDR' => '10.99.1.2'])
            ->from(route('storefront', $profile))
            ->post(route('reviews.store', $profile), [
                'reviewer_name' => 'Siti',
                'rating' => 5,
                'comment' => str_repeat('a', 501),
            ])->assertSessionHasErrors('comment');

        $this->withServerVariables(['REMOTE_ADDR' => '10.99.1.3'])
            ->from(route('storefront', $profile))
            ->post(route('reviews.store', $profile), [
                'reviewer_name' => 'Siti',
                'rating' => 0,
                'comment' => 'Komentar cukup panjang.',
            ])->assertSessionHasErrors('rating');

        $this->withServerVariables(['REMOTE_ADDR' => '10.99.1.4'])
            ->from(route('storefront', $profile))
            ->post(route('reviews.store', $profile), [
                'reviewer_name' => 'Siti',
                'rating' => 6,
                'comment' => 'Komentar cukup panjang.',
            ])->assertSessionHasErrors('rating');

        $this->withServerVariables(['REMOTE_ADDR' => '10.99.1.5'])
            ->from(route('storefront', $profile))
            ->post(route('reviews.store', $profile), [
                'reviewer_name' => str_repeat('N', 61),
                'rating' => 5,
                'comment' => 'Komentar cukup panjang.',
            ])->assertSessionHasErrors('reviewer_name');

        $isolatedServer = ['REMOTE_ADDR' => '10.99.0.1'];
        for ($i = 1; $i <= 3; $i++) {
            $this->withServerVariables($isolatedServer)
                ->post(route('reviews.store', $profile), [
                    'reviewer_name' => 'Pembeli '.$i,
                    'rating' => 5,
                    'comment' => 'Ulasan valid ke-'.$i.' yang memuaskan.',
                ])
                ->assertRedirect(route('storefront', $profile).'#ulasan');
        }

        $this->withServerVariables($isolatedServer)
            ->post(route('reviews.store', $profile), [
                'reviewer_name' => 'Pembeli 4',
                'rating' => 5,
                'comment' => 'Ulasan keempat harus kena batas laju.',
            ])
            ->assertStatus(429);
    }

    public function test_empty_and_closed_storefront_renders_across_all_three_themes(): void
    {
        $themes = [
            'hangat' => [
                'empty_menu' => 'Menu sedang dimasak ulang',
                'empty_address' => 'Alamat belum diisi. Tanyakan lewat WhatsApp.',
            ],
            'minimalis' => [
                'empty_menu' => 'Katalog masih disiapkan',
                'empty_address' => 'Alamat belum diisi. Hubungi pemilik lewat WhatsApp.',
            ],
            'modern' => [
                'empty_menu' => 'Katalog belum diisi',
                'empty_address' => 'Alamat belum diisi. Hubungi pemilik lewat WhatsApp.',
            ],
        ];

        foreach ($themes as $theme => $expected) {
            [, $profile] = $this->makeShop([
                'shop_name' => 'Toko Kosong '.ucfirst($theme),
                'theme_preset' => $theme,
                'is_open' => false,
            ]);

            $profile->update([
                'lat' => null,
                'lng' => null,
                'address' => null,
            ]);

            $this->get(route('storefront', $profile))
                ->assertOk()
                ->assertInertia(fn (Assert $page) => $page
                    ->component('Storefront/Show')
                    ->where('umkm.theme_preset', $theme)
                    ->where('umkm.is_open', false)
                    ->where('umkm.address', null)
                    ->has('products', 0)
                    ->has('reviews', 0)
                );

            $this->assertSame(1, $profile->fresh()->views_count);
        }
    }

    public function test_wa_link_normalizes_phone_formats_and_path_tracking_works(): void
    {
        [, $profile] = $this->makeShop(['shop_name' => 'Warung Nomor WA']);

        foreach ([
            '+62 812-3456-7890',
            '6281234567890',
            '0812-3456 7890',
            '0062-812-3456-7890',
        ] as $rawNumber) {
            $profile->wa_number = $rawNumber;
            $this->assertTrue(
                str_starts_with($profile->waLink(), 'https://wa.me/6281234567890?text='),
                "Nomor {$rawNumber} gagal dinormalisasi: {$profile->waLink()}"
            );
        }

        $this->post(route('storefront.track', ['umkm' => $profile, 'type' => 'wa']))
            ->assertOk()
            ->assertJson(['ok' => true]);

        $this->post(route('storefront.track', ['umkm' => $profile, 'type' => 'maps']))
            ->assertOk()
            ->assertJson(['ok' => true]);

        $this->post(route('storefront.track', ['umkm' => $profile, 'type' => 'invalid']))
            ->assertNotFound();

        $fresh = $profile->fresh();
        $this->assertSame(1, $fresh->wa_clicks);
        $this->assertSame(1, $fresh->maps_clicks);
    }

    public function test_directory_proximity_rating_sorting_invalid_params_and_xss_escaping(): void
    {
        [, $nearShop] = $this->makeShop([
            'shop_name' => 'Toko Dekat Pusat',
            'lat' => -6.9175,
            'lng' => 107.6191,
        ]);
        $nearShop->forceFill(['created_at' => now()->subDays(5)])->save();

        [, $midShop] = $this->makeShop([
            'shop_name' => 'Toko Sedang Promo',
            'lat' => -7.2575,
            'lng' => 112.7521,
        ]);
        $midShop->forceFill(['created_at' => now()->subDay()])->save();

        [, $noCoordsShop] = $this->makeShop([
            'shop_name' => 'Toko Tanpa Koordinat',
        ]);
        $noCoordsShop->forceFill([
            'lat' => null,
            'lng' => null,
            'created_at' => now()->subDays(3),
        ])->save();

        Product::create([
            'umkm_id' => $midShop->id,
            'name' => 'Paket Promo Spesial',
            'price' => 30000,
            'is_promo' => true,
            'discount_price' => 22000,
            'image_path' => 'images/seed/kopi-susu.jpg',
        ]);

        Review::create([
            'umkm_id' => $nearShop->id,
            'reviewer_name' => 'Rina',
            'rating' => 5,
            'comment' => 'Sangat bagus dan cepat.',
        ]);

        Review::create([
            'umkm_id' => $midShop->id,
            'reviewer_name' => 'Tono',
            'rating' => 3,
            'comment' => 'Lumayan saja untuk dicoba.',
        ]);

        $nearestResponse = $this->get('/?lat=-6.9175&lng=107.6191&urut=terdekat')->assertOk();
        $nearestResponse->assertInertia(fn (Assert $page) => $page
            ->component('Public/Home')
            ->where('shops.0.distance_km', fn ($distance) => $distance !== null)
            ->where('shops', fn ($shops) => collect($shops)->pluck('slug')->all() === [$nearShop->slug, $midShop->slug, $noCoordsShop->slug])
        );

        $this->get('/?rating=4')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Public/Home')
                ->where('shops', fn ($shops) => collect($shops)->pluck('slug')->all() === [$nearShop->slug])
            );

        $this->get('/?urut=terbaru')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Public/Home')
                ->where('shops', fn ($shops) => collect($shops)->pluck('slug')->all() === [$midShop->slug, $noCoordsShop->slug, $nearShop->slug])
            );

        $this->get('/?urut=promo')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Public/Home')
                ->where('shops.0.slug', $midShop->slug)
            );

        $this->get('/?kategori=kategori-tidak-ada')->assertOk();
        $this->get('/?lat=abc&lng=xyz&urut=terdekat')->assertOk();

        $this->get('/?q='.urlencode('<script>alert(1)</script>'))
            ->assertOk()
            ->assertDontSee('<script>alert(1)</script>', false);
    }

    public function test_settings_address_normalization_persists_and_filters_directory(): void
    {
        [$user, $profile] = $this->makeShop([
            'shop_name' => 'Kedai Kemang Jaya',
            'address' => 'Alamat Lama',
        ]);

        $this->makeShop([
            'shop_name' => 'Batik Parahyangan',
            'address' => 'Jl. Braga No. 10, Sumur Bandung, Bandung',
            'city' => 'Bandung',
            'province' => 'Jawa Barat',
        ]);

        // Noise addresses to ensure extractCity() never emits bare streets or province names
        $this->makeShop(['shop_name' => 'Toko Jalan Saja', 'address' => 'Jl. Dago No. 18', 'city' => null, 'province' => null]);
        $this->makeShop(['shop_name' => 'Toko Gang Saja', 'address' => 'Gg. Kancil No. 3', 'city' => null, 'province' => null]);
        $this->makeShop(['shop_name' => 'Toko Provinsi Saja', 'address' => 'Jawa Tengah', 'city' => null, 'province' => null]);
        $this->makeShop(['shop_name' => 'Toko Kota Dan Provinsi', 'address' => 'Cirebon, Jawa Barat', 'city' => null, 'province' => 'Jawa Barat']);
        $this->makeShop(['shop_name' => 'Toko Homonim Jalan', 'address' => 'Jl. Ahmad Yani No. 5, Bengkulu', 'city' => null, 'province' => 'Bengkulu']);
        $this->makeShop(['shop_name' => 'Toko Homonim Kota', 'address' => 'Kota Bengkulu, Bengkulu', 'city' => null, 'province' => 'Bengkulu']);

        // Omitting `address` preserves existing address while normalizing city/province
        $this->actingAs($user)->put(route('settings.update'), [
            'shop_name' => 'Kedai Kemang Jaya',
            'category' => 'kuliner',
            'street_address' => '  Jl.   Kemang   Selatan No. 42  ',
            'district' => '  Kemang  ',
            'city' => '  jakarta   selatan ',
            'province' => '  dki   jakarta ',
            'wa_number' => '081234567890',
            'theme_preset' => 'minimalis',
            'accent_color' => '#D92332',
        ])->assertRedirect();

        $this->assertDatabaseHas('umkm_profiles', [
            'id' => $profile->id,
            'address' => 'Alamat Lama',
            'street_address' => 'Jl. Kemang Selatan No. 42',
            'district' => 'Kemang',
            'city' => 'Jakarta Selatan',
            'province' => 'DKI Jakarta',
        ]);

        // Submitting blank `address` auto-composes from street_address, district, city
        $this->actingAs($user)->put(route('settings.update'), [
            'shop_name' => 'Kedai Kemang Jaya',
            'category' => 'kuliner',
            'address' => '   ',
            'street_address' => 'Jl. Kemang Selatan No. 42',
            'district' => 'Kemang',
            'city' => 'jakarta selatan',
            'province' => 'di yogyakarta',
            'wa_number' => '081234567890',
            'theme_preset' => 'minimalis',
            'accent_color' => '#D92332',
        ])->assertRedirect();

        $this->assertDatabaseHas('umkm_profiles', [
            'id' => $profile->id,
            'address' => 'Jl. Kemang Selatan No. 42, Kemang, Jakarta Selatan',
            'province' => 'DI Yogyakarta',
        ]);

        // Reset back to DKI Jakarta for directory filter assertions
        $this->actingAs($user)->put(route('settings.update'), [
            'shop_name' => 'Kedai Kemang Jaya',
            'category' => 'kuliner',
            'street_address' => 'Jl. Kemang Selatan No. 42',
            'district' => 'Kemang',
            'city' => 'jakarta selatan',
            'province' => 'dki jakarta',
            'wa_number' => '081234567890',
            'theme_preset' => 'minimalis',
            'accent_color' => '#D92332',
        ])->assertRedirect();

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Public/Home')
                ->where('cities', function ($cities) {
                    $allCities = collect($cities)->all();
                    $this->assertContains('Jakarta Selatan', $allCities);
                    $this->assertContains('Bandung', $allCities);
                    $this->assertContains('Cirebon', $allCities);
                    $this->assertContains('Bengkulu', $allCities);
                    $this->assertContains('Kota Bengkulu', $allCities);
                    $this->assertNotContains('Dago', $allCities);
                    $this->assertNotContains('Kancil', $allCities);
                    $this->assertNotContains('Jawa Tengah', $allCities);
                    $this->assertNotContains('Jawa Barat', $allCities);

                    return true;
                })
            );

        $this->get('/?provinsi=DKI+Jakarta&kota=Jakarta+Selatan')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Public/Home')
                ->where('shops', fn ($shops) => collect($shops)->pluck('shop_name')->contains('Kedai Kemang Jaya')
                    && ! collect($shops)->pluck('shop_name')->contains('Batik Parahyangan'))
                ->where('cities', fn ($cities) => collect($cities)->all() === ['Jakarta Selatan'])
            );
    }

    public function test_developer_panel_guards_guest_and_pembeli_on_view_and_toggle(): void
    {
        [$umkmUser, $profile] = $this->makeShop([
            'shop_name' => 'Toko Uji Guard Developer',
            'is_open' => true,
        ]);

        $buyer = User::create([
            'name' => 'Pembeli Guard Dev',
            'email' => 'pembeli-dev-guard@contoh.test',
            'password' => 'rahasia123',
            'role' => 'pembeli',
        ]);

        $this->get(route('developer.index'))->assertRedirect(route('login'));
        $this->patch(route('developer.toggle', $profile))->assertRedirect(route('login'));

        $this->actingAs($buyer)->get(route('developer.index'))->assertForbidden();
        $this->actingAs($buyer)->patch(route('developer.toggle', $profile))->assertForbidden();
        $this->assertTrue((bool) $profile->fresh()->is_open);

        $this->actingAs($umkmUser)->patch(route('developer.toggle', $profile))->assertForbidden();
        $this->assertTrue((bool) $profile->fresh()->is_open);
    }

    public function test_www_subdomain_routes_to_home_directory(): void
    {
        [, $profile] = $this->makeShop(['shop_name' => 'Kopi Sudut Gang']);

        $this->get('http://www.sobatlokal.test/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Public/Home')
                ->where('shops', fn ($shops) => collect($shops)->pluck('shop_name')->contains('Kopi Sudut Gang'))
            );

        $this->get('http://'.$profile->slug.'.sobatlokal.test/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Storefront/Show')
                ->where('umkm.theme_preset', 'hangat')
                ->where('umkm.shop_name', 'Kopi Sudut Gang')
            );
    }

    public function test_path_and_subdomain_review_redirects_stay_on_respective_hosts(): void
    {
        [, $profile] = $this->makeShop(['shop_name' => 'Kedai Redirect Ulasan']);

        config(['app.storefront_domain' => 'sobatlokal.test']);

        $this->withServerVariables(['REMOTE_ADDR' => '10.99.2.1'])
            ->post(route('reviews.store', $profile), [
                'reviewer_name' => 'Andi Jalur',
                'rating' => 5,
                'comment' => 'Pengalihan ulasan tetap di host jalur.',
            ])
            ->assertRedirect(route('storefront', $profile).'#ulasan');

        $this->withServerVariables(['REMOTE_ADDR' => '10.99.2.2'])
            ->post('http://'.$profile->slug.'.sobatlokal.test/reviews', [
                'reviewer_name' => 'Bela Subdomain',
                'rating' => 5,
                'comment' => 'Pengalihan ulasan tetap di subdomain.',
            ])
            ->assertRedirect(route('storefront.subdomain', $profile).'#ulasan');
    }

    public function test_poster_studio_generate_returns_422_json_on_invalid_input(): void
    {
        Storage::fake('public');
        [$user] = $this->makeShop(['shop_name' => 'Toko Poster 422']);

        $this->actingAs($user)->postJson(route('poster.generate'), [
            'preset' => 'ref-tidak-valid',
            'product_name' => 'Kopi Susu',
            'price_text' => 'Rp15.000',
            'product_photo' => UploadedFile::fake()->image('produk.jpg', 500, 500),
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('preset');

        $this->actingAs($user)->postJson(route('poster.generate'), [
            'preset' => 'ref-1',
            'product_name' => 'Kopi Susu',
            'price_text' => 'Rp15.000',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('product_photo');

        $this->actingAs($user)->postJson(route('poster.generate'), [
            'preset' => 'ref-1',
            'product_name' => 'Kopi Susu',
            'price_text' => 'Rp15.000',
            'product_photo' => UploadedFile::fake()->create('doc.pdf', 10, 'application/pdf'),
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('product_photo');
    }

    public function test_sitemap_includes_subdomain_urls_when_storefront_domain_configured(): void
    {
        [, $shop] = $this->makeShop(['shop_name' => 'Toko Sitemap Subdomain']);

        config(['app.storefront_domain' => 'sobatlokal.id']);

        $response = $this->get('/sitemap.xml')->assertOk();
        $content = (string) $response->getContent();
        $xml = simplexml_load_string($content);

        $this->assertNotFalse($xml);
        $this->assertStringContainsString('<loc>http://'.$shop->slug.'.sobatlokal.id</loc>', $content);
    }

    public function test_directory_handles_array_query_parameters_without_500_error(): void
    {
        $this->makeShop(['shop_name' => 'Warung Uji Query Array']);

        $this->get('/?provinsi[]=foo&kota[]=bar&q[]=baz&kategori[]=kuliner&urut[]=promo&promo[]=1&buka[]=1&rating[]=4&lat[]=1&lng[]=2')
            ->assertOk()
            ->assertSee('Warung Uji Query Array');

        foreach (['provinsi', 'kota', 'q', 'kategori', 'urut'] as $param) {
            $this->get('/?'.$param.'[]=nilai')->assertOk();
        }
    }

    public function test_settings_caps_composed_address_at_255_and_normalizes_unicode_whitespace_and_di_prefix(): void
    {
        [$user, $profile] = $this->makeShop([
            'shop_name' => 'Toko Uji Alamat Panjang',
        ]);

        $longStreet = str_repeat('J', 200);
        $longDistrict = str_repeat('K', 80);
        $longCity = str_repeat('M', 80);

        $this->actingAs($user)->put(route('settings.update'), [
            'shop_name' => 'Toko Uji Alamat Panjang',
            'category' => 'kuliner',
            'address' => '   ',
            'street_address' => $longStreet,
            'district' => $longDistrict,
            'city' => $longCity,
            'province' => 'Jawa Barat',
            'wa_number' => '081234567890',
            'theme_preset' => 'hangat',
            'accent_color' => '#D92332',
        ])->assertRedirect();

        $fresh = $profile->fresh();
        $this->assertNotNull($fresh->address);
        $this->assertLessThanOrEqual(255, mb_strlen($fresh->address, 'UTF-8'));
        $this->assertStringStartsWith($longStreet.', ', $fresh->address);

        $this->actingAs($user)->put(route('settings.update'), [
            'shop_name' => 'Toko Uji Alamat Panjang',
            'category' => 'kuliner',
            'address' => "Jl.\u{00A0}Malioboro\u{00A0}No.\u{00A0}10",
            'street_address' => "  \u{00A0}  ",
            'district' => "  \u{00A0}  ",
            'city' => "  jakarta\u{00A0}selatan  ",
            'province' => "  d.i.\u{00A0} yogyakarta  ",
            'wa_number' => '081234567890',
            'theme_preset' => 'hangat',
            'accent_color' => '#D92332',
        ])->assertRedirect();

        $normalized = $profile->fresh();
        $this->assertSame('Jl. Malioboro No. 10', $normalized->address);
        $this->assertNull($normalized->street_address);
        $this->assertNull($normalized->district);
        $this->assertSame('Jakarta Selatan', $normalized->city);
        $this->assertSame('D.I. Yogyakarta', $normalized->province);
    }

    public function test_directory_extract_city_ignores_subdistricts_and_strips_province_postal_tails(): void
    {
        $this->makeShop([
            'shop_name' => 'Toko Gedongtengen',
            'address' => 'Jl. Malioboro, Kel. Sosromenduran, Kec. Gedongtengen',
            'city' => null,
            'province' => 'DI Yogyakarta',
        ]);
        $this->makeShop([
            'shop_name' => 'Toko Coblong',
            'address' => 'Kec. Coblong',
            'city' => null,
            'province' => 'Jawa Barat',
        ]);
        $this->makeShop([
            'shop_name' => 'Toko Kel Dago Bandung',
            'address' => 'Kel. Dago, Bandung',
            'city' => null,
            'province' => 'Jawa Barat',
        ]);
        $this->makeShop([
            'shop_name' => 'Toko Malang Pos',
            'address' => 'Malang, Jawa Timur 65111',
            'city' => null,
            'province' => 'Jawa Timur',
        ]);
        $this->makeShop([
            'shop_name' => 'Toko Yogya Pos',
            'address' => 'Kota Yogyakarta, Daerah Istimewa Yogyakarta 55271, Indonesia',
            'city' => null,
            'province' => 'DI Yogyakarta',
        ]);
        $this->makeShop([
            'shop_name' => 'Toko Cirebon Nbsp',
            'address' => "Jl. Asia Afrika, Cirebon\u{00A0}, Jawa Barat",
            'city' => null,
            'province' => 'Jawa Barat',
        ]);

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Public/Home')
                ->where('cities', function ($citiesProp) {
                    $cities = collect($citiesProp)->all();
                    $this->assertNotContains('Kec. Gedongtengen', $cities);
                    $this->assertNotContains('Kec. Coblong', $cities);
                    $this->assertContains('Bandung', $cities);
                    $this->assertContains('Malang', $cities);
                    $this->assertContains('Kota Yogyakarta', $cities);
                    $this->assertContains('Cirebon', $cities);
                    $this->assertNotContains("Cirebon\u{00A0}", $cities);

                    return true;
                })
            );
    }

    public function test_storefront_web_order_takeaway_and_ojol_with_server_price_and_sqli_protection(): void
    {
        [, $shop] = $this->makeShop(['shop_name' => 'Warung Order Uji']);
        [, $otherShop] = $this->makeShop(['shop_name' => 'Warung Tetangga']);

        $promoProduct = Product::create([
            'umkm_id' => $shop->id,
            'name' => 'Paket Hemat Ayam',
            'price' => 30000,
            'discount_price' => 22000,
            'is_promo' => true,
            'image_path' => 'images/seed/bakso.jpg',
        ]);

        $foreignProduct = Product::create([
            'umkm_id' => $otherShop->id,
            'name' => 'Produk Toko Lain',
            'price' => 15000,
            'image_path' => 'images/seed/kopi-susu.jpg',
        ]);

        // 1. Take Away with tampered client prices & SQLi payload in customer_name
        $sqliName = "Budi'; DROP TABLE orders; --";
        $takeawayResponse = $this->postJson(route('storefront.order', $shop), [
            'customer_name' => $sqliName,
            'customer_phone' => '081234567890',
            'delivery_type' => 'takeaway',
            'notes' => 'Tidak pakai sambal',
            'subtotal' => 1,
            'delivery_fee' => 0,
            'total' => 1,
            'items' => [
                [
                    'product_id' => $promoProduct->id,
                    'quantity' => 2,
                    'unit_price' => 1,
                    'price' => 1,
                ],
            ],
        ]);

        $takeawayResponse->assertCreated()
            ->assertJsonPath('delivery_type', 'takeaway')
            ->assertJsonPath('delivery_fee', 0)
            ->assertJsonPath('subtotal', 44000)
            ->assertJsonPath('total', 44000)
            ->assertJsonPath('status', 'baru');

        $this->assertDatabaseHas('orders', [
            'umkm_id' => $shop->id,
            'customer_name' => $sqliName,
            'delivery_type' => 'takeaway',
            'delivery_fee' => 0,
            'subtotal' => 44000,
            'total' => 44000,
        ]);

        // 2. Antar Ojol with flat fee 10000 + coordinates
        $ojolResponse = $this->postJson(route('storefront.order', $shop), [
            'customer_name' => 'Siti Aminah',
            'customer_phone' => '081999888777',
            'delivery_type' => 'ojol',
            'delivery_address' => 'Jl. Merdeka No. 10, Bandung',
            'delivery_lat' => -6.914744,
            'delivery_lng' => 107.60981,
            'delivery_fee' => 0,
            'items' => [
                [
                    'product_id' => $promoProduct->id,
                    'quantity' => 1,
                    'unit_price' => 500,
                ],
            ],
        ]);

        $ojolResponse->assertCreated()
            ->assertJsonPath('delivery_type', 'ojol')
            ->assertJsonPath('delivery_fee', Order::OJOL_FLAT_FEE)
            ->assertJsonPath('subtotal', 22000)
            ->assertJsonPath('total', 32000);

        $this->assertDatabaseHas('orders', [
            'umkm_id' => $shop->id,
            'customer_name' => 'Siti Aminah',
            'delivery_type' => 'ojol',
            'delivery_address' => 'Jl. Merdeka No. 10, Bandung',
            'delivery_fee' => 10000,
            'total' => 32000,
        ]);

        // 3. Foreign product_id rejected with 422
        $this->postJson(route('storefront.order', $shop), [
            'customer_name' => 'Pelanggan Curang',
            'customer_phone' => '081222333444',
            'delivery_type' => 'takeaway',
            'items' => [
                [
                    'product_id' => $foreignProduct->id,
                    'quantity' => 1,
                ],
            ],
        ])->assertStatus(422)
            ->assertJsonValidationErrors('items');
    }

    public function test_umkm_can_view_orders_and_update_status_with_ownership_guard(): void
    {
        [$owner, $shop] = $this->makeShop(['shop_name' => 'Toko Pesanan']);
        [$otherOwner] = $this->makeShop(['shop_name' => 'Toko Lainnya']);

        $order = Order::create([
            'order_code' => 'SL-20261215-TEST',
            'umkm_id' => $shop->id,
            'customer_name' => 'Andi Pratama',
            'customer_phone' => '08123450000',
            'delivery_type' => 'takeaway',
            'subtotal' => 20000,
            'delivery_fee' => 0,
            'total' => 20000,
            'status' => 'baru',
        ]);

        $this->actingAs($owner)
            ->get(route('orders.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard/Orders')
                ->has('orders.data', 1)
                ->where('orders.data.0.order_code', 'SL-20261215-TEST')
            );

        $this->actingAs($owner)
            ->patch(route('orders.status', $order), [
                'status' => 'diproses',
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('orders', [
            'id' => $order->id,
            'status' => 'diproses',
        ]);

        $this->actingAs($otherOwner)
            ->patch(route('orders.status', $order), [
                'status' => 'selesai',
            ])
            ->assertForbidden();

        $this->assertDatabaseHas('orders', [
            'id' => $order->id,
            'status' => 'diproses',
        ]);
    }

    public function test_authenticated_user_can_update_profile_and_password(): void
    {
        $user = User::create([
            'name' => 'Pembeli Lama',
            'email' => 'pembeli.lama@contoh.test',
            'password' => 'sandiLama123',
            'role' => 'user',
        ]);

        $this->actingAs($user)
            ->get(route('account.profile'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Account/Profile')
                ->where('user.email', 'pembeli.lama@contoh.test')
            );

        $this->actingAs($user)
            ->put(route('account.profile.update'), [
                'name' => 'Pembeli Baru',
                'email' => 'pembeli.baru@contoh.test',
            ])
            ->assertRedirect();

        $user->refresh();
        $this->assertSame('Pembeli Baru', $user->name);
        $this->assertSame('pembeli.baru@contoh.test', $user->email);

        // Wrong current_password rejected
        $this->actingAs($user)
            ->put(route('account.password.update'), [
                'current_password' => 'salahBanget',
                'password' => 'sandiBaru123',
                'password_confirmation' => 'sandiBaru123',
            ])
            ->assertSessionHasErrors('current_password');

        $user->refresh();
        $this->assertTrue(Hash::check('sandiLama123', $user->password));

        // Valid password update works
        $this->actingAs($user)
            ->put(route('account.password.update'), [
                'current_password' => 'sandiLama123',
                'password' => 'sandiBaru123',
                'password_confirmation' => 'sandiBaru123',
            ])
            ->assertRedirect();

        $user->refresh();
        $this->assertTrue(Hash::check('sandiBaru123', $user->password));
    }

    public function test_faq_page_renders(): void
    {
        $this->get(route('faq'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Public/Faq'));
    }

    public function test_new_public_dashboard_and_developer_pages_render_with_expected_roles(): void
    {
        [$umkmUser, $shop] = $this->makeShop(['shop_name' => 'Kedai Lengkap']);

        $buyerUser = User::create([
            'name' => 'Pembeli Uji',
            'email' => 'pembeli.uji@contoh.test',
            'password' => 'rahasia123',
            'role' => 'pembeli',
        ]);

        $developerUser = User::create([
            'name' => 'Dev Uji',
            'email' => 'dev.uji@contoh.test',
            'password' => 'rahasia123',
            'role' => 'developer',
        ]);

        // Public pages
        $this->get(route('explore'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Public/Explore'));

        $this->get(route('promos'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Public/Promos'));

        $this->get(route('order.track'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Public/OrderTrack'));

        $this->get(route('about'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Public/About'));

        // Dashboard pages (UMKM)
        $this->actingAs($umkmUser)
            ->get(route('dashboard.analytics'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Dashboard/Analytics'));

        $this->actingAs($umkmUser)
            ->get(route('dashboard.posters'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Dashboard/Posters'));

        $this->actingAs($umkmUser)
            ->get(route('dashboard.guide'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Dashboard/Guide'));

        // Developer routes forbidden for non-developers
        foreach (['developer.users', 'developer.orders', 'developer.reports'] as $devRoute) {
            $this->actingAs($umkmUser)->get(route($devRoute))->assertForbidden();
            $this->actingAs($buyerUser)->get(route($devRoute))->assertForbidden();
        }

        // Developer pages accessible for developer
        $this->actingAs($developerUser)
            ->get(route('developer.users'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Developer/Users'));

        $this->actingAs($developerUser)
            ->get(route('developer.orders'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Developer/Orders'));

        $this->actingAs($developerUser)
            ->get(route('developer.reports'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Developer/Reports'));
    }

    public function test_buyer_can_register_via_dedicated_pelanggan_page(): void
    {
        $this->get(route('register.buyer'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Auth/RegisterBuyer'));

        $this->post(route('register.buyer.store'), [
            'name' => 'Rina Pembeli',
            'email' => 'rina.pembeli@contoh.test',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
        ])
            ->assertRedirect(route('favorites'))
            ->assertSessionHas('status', 'Akun pelanggan berhasil dibuat. Selamat berbelanja!');

        $this->assertAuthenticated();
        $this->assertSame('pembeli', auth()->user()->role);

        $this->assertDatabaseHas('users', [
            'name' => 'Rina Pembeli',
            'email' => 'rina.pembeli@contoh.test',
            'role' => 'pembeli',
        ]);

        $this->assertDatabaseMissing('umkm_profiles', [
            'user_id' => auth()->id(),
        ]);
    }

    public function test_demo_routes_return_404_when_demo_disabled(): void
    {
        config(['app.demo_enabled' => false]);

        $this->get('/masuk-demo')->assertNotFound();
        $this->get('/masuk-demo-user')->assertNotFound();
    }

    public function test_order_tracking_hides_pii_without_4_digit_phone_and_reveals_with_valid_4_digits(): void
    {
        [, $shop] = $this->makeShop(['shop_name' => 'Warung Lacak Uji']);

        $order = Order::create([
            'order_code' => 'SL-TRACK-01',
            'umkm_id' => $shop->id,
            'customer_name' => 'Budi Santoso',
            'customer_phone' => '081234567890',
            'delivery_type' => 'ojol',
            'delivery_address' => 'Jl. Merdeka No. 99, Bandung',
            'notes' => 'Tolong cepat',
            'subtotal' => 25000,
            'delivery_fee' => 10000,
            'total' => 35000,
            'status' => 'baru',
        ]);

        $this->get('/lacak-pesanan?kode='.$order->order_code.'&hp=1')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Public/OrderTrack')
                ->where('order.is_verified', false)
                ->where('order.delivery_address', null)
                ->where('order.customer_name', 'B***')
                ->where('order.customer_phone', fn (string $phone) => ! str_contains($phone, '890'))
            );

        $this->get('/lacak-pesanan?kode='.$order->order_code.'&hp=7890')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Public/OrderTrack')
                ->where('order.is_verified', true)
                ->where('order.delivery_address', 'Jl. Merdeka No. 99, Bandung')
                ->where('order.customer_name', 'Budi Santoso')
                ->where('order.customer_phone', '081234567890')
            );
    }

    public function test_security_headers_are_present_on_responses(): void
    {
        $this->get('/')
            ->assertOk()
            ->assertHeader('X-Frame-Options', 'SAMEORIGIN')
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    }

    public function test_poster_publish_rejects_non_image_base64_payload(): void
    {
        [$user] = $this->makeShop(['shop_name' => 'Toko Poster Uji']);

        $payload = 'data:image/png;base64,'.base64_encode('<script>alert(1)</script>');

        $this->actingAs($user)
            ->postJson(route('poster.publish'), [
                'title' => 'Poster Palsu',
                'caption' => 'Cek validasi gambar',
                'poster_image' => $payload,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('poster_image');
    }

    public function test_login_route_is_rate_limited(): void
    {
        for ($attempt = 1; $attempt <= 5; $attempt++) {
            $this->post('/masuk', [
                'email' => 'tidakada@contoh.test',
                'password' => 'salah123',
            ])->assertStatus(302);
        }

        $this->post('/masuk', [
            'email' => 'tidakada@contoh.test',
            'password' => 'salah123',
        ])->assertStatus(429);
    }

    public function test_umkm_can_customize_landing_page_builder_layout_and_editorial_template(): void
    {
        [$user, $profile] = $this->makeShop([
            'shop_name' => 'Kopi Editorial Nusantara',
            'category' => 'kuliner',
            'wa_number' => '081234567890',
        ]);

        $layoutConfig = [
            'hero_layout' => 'centered',
            'catalog_layout' => 'list',
            'section_order' => ['lokasi', 'katalog', 'ulasan', 'poster'],
            'hidden_sections' => ['poster'],
            'tagline' => 'Seduh pelan, rasa tetap hangat setiap hari.',
            'cta_label' => 'Pesan Sekarang',
        ];

        $this->actingAs($user)
            ->put(route('settings.update'), [
                'shop_name' => $profile->shop_name,
                'category' => $profile->category,
                'wa_number' => $profile->wa_number,
                'theme_preset' => 'editorial',
                'accent_color' => '#1E40AF',
                'layout_config' => $layoutConfig,
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('umkm_profiles', [
            'id' => $profile->id,
            'theme_preset' => 'editorial',
            'accent_color' => '#1E40AF',
        ]);

        $this->get('/toko/'.$profile->slug)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Storefront/Show')
                ->where('umkm.theme_preset', 'editorial')
                ->where('umkm.accent_color', '#1E40AF')
                ->where('umkm.layout_config.hero_layout', 'centered')
                ->where('umkm.layout_config.catalog_layout', 'list')
                ->where('umkm.layout_config.section_order', ['lokasi', 'katalog', 'ulasan', 'poster'])
                ->where('umkm.layout_config.hidden_sections', ['poster'])
                ->where('umkm.layout_config.tagline', 'Seduh pelan, rasa tetap hangat setiap hari.')
                ->where('umkm.layout_config.cta_label', 'Pesan Sekarang')
            );
    }

    public function test_developer_audit_all_pages_and_umkm_registration_flow(): void
    {
        $publicAndAuthRoutes = [
            '/',
            '/jelajah',
            '/promo',
            '/tentang',
            '/bantuan',
            '/favorit',
            '/lacak-pesanan',
            '/masuk',
            '/daftar',
            '/daftar/umkm',
            '/daftar/pelanggan',
            '/sitemap.xml',
        ];

        foreach ($publicAndAuthRoutes as $uri) {
            $this->get($uri)->assertOk();
        }

        $this->post('/daftar', [
            'name' => 'Raka Audit UMKM',
            'shop_name' => 'Batik Audit Mandiri',
            'category' => 'kerajinan',
            'wa_number' => '081298765432',
            'email' => 'audit.umkm@contoh.test',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
        ])->assertRedirect(route('dashboard'));

        $this->assertAuthenticated();

        $profile = UmkmProfile::where('slug', 'batik-audit-mandiri')->firstOrFail();
        $this->get('/toko/'.$profile->slug)->assertOk();

        $umkmDashboardRoutes = [
            '/dashboard',
            '/dashboard/pesanan',
            '/dashboard/produk',
            '/dashboard/produk/tambah',
            '/dashboard/ulasan',
            '/dashboard/pengaturan',
            '/dashboard/pengaturan/kartu-qr',
            '/dashboard/poster-studio',
            '/dashboard/analitik',
            '/dashboard/poster',
            '/dashboard/panduan',
            '/akun/profil',
        ];

        foreach ($umkmDashboardRoutes as $uri) {
            $this->get($uri)->assertOk();
        }

        $this->post('/keluar')->assertRedirect('/');
        $this->assertGuest();

        User::create([
            'name' => 'Developer Audit',
            'email' => 'audit.dev@contoh.test',
            'password' => 'rahasia123',
            'role' => 'developer',
        ]);

        $this->post('/masuk', [
            'email' => 'audit.dev@contoh.test',
            'password' => 'rahasia123',
        ])->assertRedirect(route('developer.index'));

        foreach ([
            '/developer',
            '/developer/pengguna',
            '/developer/pesanan',
            '/developer/laporan',
            '/akun/profil',
        ] as $uri) {
            $this->get($uri)->assertOk();
        }
    }

    public function test_kasir_records_sale_with_server_prices_change_and_stock(): void
    {
        [$owner, $shop] = $this->makeShop(['shop_name' => 'Warung Kasir']);

        $coffee = Product::create([
            'umkm_id' => $shop->id,
            'name' => 'Kopi Susu',
            'price' => 18000,
            'image_path' => 'images/seed/kopi-susu.jpg',
            'stock' => 5,
            'unit' => 'gelas',
            'sku' => 'KOPI-01',
        ]);

        $this->actingAs($owner)
            ->get(route('sales.index'))
            ->assertRedirect(route('kasir.index'));

        $this->actingAs($owner)
            ->get(route('kasir.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard/Kasir/Index')
                ->has('products', 1)
                ->where('products.0.sku', 'KOPI-01')
                ->where('summary.revenue', 0)
                ->where('isKasirRole', false)
                ->where('canManageStore', true)
            );

        $this->actingAs($owner)
            ->post(route('kasir.store'), [
                'items' => [
                    // Harga dari client sengaja salah → harus diabaikan server.
                    ['product_id' => $coffee->id, 'quantity' => 3, 'unit_price' => 1],
                ],
                'payment_method' => 'cash',
                'paid_amount' => 60000,
            ])
            ->assertRedirect();

        $sale = \App\Models\Sale::query()->firstOrFail();

        $this->assertSame(54000, $sale->subtotal);
        $this->assertSame(54000, $sale->total);
        $this->assertSame(6000, $sale->change_amount);
        $this->assertStringStartsWith('KSR-', $sale->sale_code);
        $this->assertSame(2, $coffee->fresh()->stock);

        $this->actingAs($owner)
            ->post(route('kasir.store'), [
                'items' => [['product_id' => $coffee->id, 'quantity' => 5]],
                'payment_method' => 'qris',
            ])
            ->assertSessionHasErrors('items');

        $this->assertSame(2, $coffee->fresh()->stock);

        $this->actingAs($owner)
            ->post(route('kasir.store'), [
                'items' => [['product_id' => $coffee->id, 'quantity' => 1]],
                'payment_method' => 'cash',
                'paid_amount' => 5000,
            ])
            ->assertSessionHasErrors('paid_amount');

        $this->actingAs($owner)
            ->get(route('kasir.receipt', $sale))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard/Kasir/Receipt')
                ->where('sale.sale_code', $sale->sale_code)
                ->has('sale.items', 1)
            );

        // Toko lain tidak boleh membatalkan transaksi ini.
        [$otherOwner] = $this->makeShop(['shop_name' => 'Toko Sebelah']);

        $this->actingAs($otherOwner)
            ->delete(route('kasir.destroy', $sale))
            ->assertForbidden();

        $this->assertDatabaseHas('sales', ['id' => $sale->id]);

        // Void mengembalikan stok.
        $this->actingAs($owner)
            ->delete(route('kasir.destroy', $sale))
            ->assertRedirect();

        $this->assertDatabaseMissing('sales', ['id' => $sale->id]);
        $this->assertSame(5, $coffee->fresh()->stock);
    }

    public function test_four_role_kasir_separation_permissions_and_demo_login(): void
    {
        [$ownerA, $shopA] = $this->makeShop(['shop_name' => 'Toko A']);
        [$ownerB, $shopB] = $this->makeShop(['shop_name' => 'Toko B']);

        $productA = Product::create([
            'umkm_id' => $shopA->id,
            'name' => 'Es Teh A',
            'price' => 8000,
            'image_path' => 'images/seed/kopi-susu.jpg',
            'stock' => 10,
        ]);

        $productB = Product::create([
            'umkm_id' => $shopB->id,
            'name' => 'Es Jeruk B',
            'price' => 10000,
            'image_path' => 'images/seed/kopi-susu.jpg',
            'stock' => 10,
        ]);

        // Pemilik UMKM A dapat membuat akun kasir untuk tokonya dan mengakses /kasir.
        $this->actingAs($ownerA)
            ->post(route('kasir-accounts.store'), [
                'name' => 'Kasir Toko A',
                'email' => 'kasir.a@contoh.test',
                'password' => 'rahasia123',
            ])
            ->assertRedirect();

        $kasirA = User::where('email', 'kasir.a@contoh.test')->firstOrFail();
        $this->assertSame('kasir', $kasirA->role);
        $this->assertSame($shopA->id, $kasirA->umkm_id);

        $this->actingAs($ownerA)
            ->get(route('settings.edit'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard/Settings')
                ->has('kasirAccounts', 1)
                ->where('kasirAccounts.0.email', 'kasir.a@contoh.test')
            );

        $this->actingAs($ownerA)->get(route('kasir.index'))->assertOk();
        $this->post('/keluar')->assertRedirect('/');

        // Kasir login lewat /masuk diarahkan ke /kasir.
        $this->post('/masuk', [
            'email' => 'kasir.a@contoh.test',
            'password' => 'rahasia123',
        ])->assertRedirect(route('kasir.index'));

        $this->get(route('kasir.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard/Kasir/Index')
                ->where('isKasirRole', true)
                ->where('canManageStore', false)
            );

        // Kasir tidak boleh mengakses rute pemilik UMKM atau developer.
        foreach ([
            '/dashboard',
            '/dashboard/produk',
            '/dashboard/pengaturan',
            '/developer',
        ] as $forbiddenUri) {
            $this->get($forbiddenUri)->assertForbidden();
        }

        // Kasir dapat mencatat transaksi, melihat struk, dan membatalkan transaksi tokonya.
        $this->post(route('kasir.store'), [
            'items' => [['product_id' => $productA->id, 'quantity' => 2]],
            'payment_method' => 'cash',
            'paid_amount' => 20000,
        ])->assertRedirect();

        $saleA = \App\Models\Sale::where('umkm_id', $shopA->id)->firstOrFail();
        $this->assertSame($kasirA->id, $saleA->cashier_id);
        $this->assertSame(8, $productA->fresh()->stock);

        $this->get(route('kasir.receipt', $saleA))->assertOk();

        // Transaksi milik Toko B tidak boleh dilihat atau dibatalkan oleh kasir Toko A.
        $this->actingAs($ownerB)
            ->post(route('kasir.store'), [
                'items' => [['product_id' => $productB->id, 'quantity' => 1]],
                'payment_method' => 'qris',
            ])
            ->assertRedirect();

        $saleB = \App\Models\Sale::where('umkm_id', $shopB->id)->firstOrFail();

        $this->actingAs($kasirA)->get(route('kasir.receipt', $saleB))->assertForbidden();
        $this->actingAs($kasirA)->delete(route('kasir.destroy', $saleB))->assertForbidden();

        // Kasir Toko A dapat membatalkan transaksi Toko A sendiri.
        $this->actingAs($kasirA)->delete(route('kasir.destroy', $saleA))->assertRedirect();
        $this->assertDatabaseMissing('sales', ['id' => $saleA->id]);
        $this->assertSame(10, $productA->fresh()->stock);

        // Pembeli dan developer ditolak (403) di /kasir.
        $pembeli = User::create([
            'name' => 'Pembeli Biasa',
            'email' => 'pembeli.kasir@contoh.test',
            'password' => 'rahasia123',
            'role' => 'pembeli',
        ]);
        $developer = User::create([
            'name' => 'Dev Kasir',
            'email' => 'dev.kasir@contoh.test',
            'password' => 'rahasia123',
            'role' => 'developer',
        ]);

        $this->actingAs($pembeli)->get(route('kasir.index'))->assertForbidden();
        $this->actingAs($developer)->get(route('kasir.index'))->assertForbidden();

        // Pemilik B tidak boleh menghapus akun kasir Toko A; pemilik A bisa menghapusnya.
        $this->actingAs($ownerB)->delete(route('kasir-accounts.destroy', $kasirA))->assertForbidden();
        $this->actingAs($ownerA)->delete(route('kasir-accounts.destroy', $kasirA))->assertRedirect();
        $this->assertDatabaseMissing('users', ['id' => $kasirA->id]);

        // Demo kasir (/masuk-demo-kasir) login dan diarahkan ke /kasir.
        $this->post('/keluar')->assertRedirect('/');
        User::create([
            'name' => 'Kasir Demo',
            'email' => 'kasir@sobatlokal.id',
            'password' => 'kasir1234',
            'role' => 'kasir',
            'umkm_id' => $shopA->id,
        ]);

        $this->get('/masuk-demo-kasir')->assertRedirect(route('kasir.index'));
        $this->assertAuthenticated();
        $this->assertSame('kasir', auth()->user()->role);
    }

    public function test_owner_can_change_kasir_password_and_cross_shop_is_forbidden(): void
    {
        [$ownerA, $shopA] = $this->makeShop(['shop_name' => 'Toko Sandi A']);
        [$ownerB] = $this->makeShop(['shop_name' => 'Toko Sandi B']);

        $kasir = User::create([
            'name' => 'Kasir Sandi',
            'email' => 'kasir.sandi@contoh.test',
            'password' => 'lama1234',
            'role' => 'kasir',
            'umkm_id' => $shopA->id,
        ]);

        // Pemilik toko lain tidak boleh mengganti kata sandi kasir Toko A.
        $this->actingAs($ownerB)
            ->patch(route('kasir-accounts.password', $kasir), [
                'password' => 'barubanget1',
            ])
            ->assertForbidden();

        // Pemilik Toko A mengganti kata sandi kasir.
        $this->actingAs($ownerA)
            ->patch(route('kasir-accounts.password', $kasir), [
                'password' => 'barubanget1',
            ])
            ->assertRedirect();

        $this->post('/keluar')->assertRedirect('/');

        // Kata sandi lama ditolak.
        $this->post('/masuk', [
            'email' => 'kasir.sandi@contoh.test',
            'password' => 'lama1234',
        ])->assertSessionHasErrors('email');
        $this->assertGuest();

        // Kata sandi baru berhasil login dan diarahkan ke /kasir.
        $this->post('/masuk', [
            'email' => 'kasir.sandi@contoh.test',
            'password' => 'barubanget1',
        ])->assertRedirect(route('kasir.index'));

        $this->assertAuthenticatedAs($kasir);
    }

    public function test_analytics_returns_pos_chart_payment_breakdown_and_kasir_monitoring(): void
    {
        [$owner, $shop] = $this->makeShop(['shop_name' => 'Toko Analitik']);

        $kasir = User::create([
            'name' => 'Kasir Analitik',
            'email' => 'kasir.analitik@contoh.test',
            'password' => 'rahasia123',
            'role' => 'kasir',
            'umkm_id' => $shop->id,
        ]);

        $product = Product::create([
            'umkm_id' => $shop->id,
            'name' => 'Kopi Tubruk',
            'price' => 15000,
            'image_path' => 'images/seed/kopi-susu.jpg',
            'stock' => 20,
        ]);

        $this->actingAs($kasir)
            ->post(route('kasir.store'), [
                'items' => [['product_id' => $product->id, 'quantity' => 2]],
                'payment_method' => 'qris',
            ])
            ->assertRedirect();

        $this->actingAs($owner)
            ->get(route('dashboard.analytics', ['days' => 7]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard/Analytics')
                ->where('days', 7)
                ->has('salesChart', 7)
                ->has('paymentBreakdown')
                ->has('kasirMonitoring', 2)
                ->where('kasirMonitoring.1.id', $kasir->id)
                ->where('kasirMonitoring.1.transactions_count', 1)
                ->where('kasirMonitoring.1.total_revenue', 30000)
            );
    }

    public function test_ai_assistant_renders_answers_questions_and_restricts_other_roles(): void
    {
        [$owner, $shop] = $this->makeShop(['shop_name' => 'Toko Asisten']);

        $kasir = User::create([
            'name' => 'Kasir Asisten',
            'email' => 'kasir.asisten@contoh.test',
            'password' => 'rahasia123',
            'role' => 'kasir',
            'umkm_id' => $shop->id,
        ]);

        $pembeli = User::create([
            'name' => 'Pembeli Asisten',
            'email' => 'pembeli.asisten@contoh.test',
            'password' => 'rahasia123',
            'role' => 'pembeli',
        ]);

        $this->actingAs($owner)
            ->get(route('dashboard.assistant'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard/Assistant')
                ->has('shop')
                ->has('stats')
                ->has('quickPrompts')
            );

        $response = $this->actingAs($owner)
            ->postJson(route('dashboard.assistant.ask'), [
                'question' => 'Bagaimana performa penjualan toko 7 hari terakhir?',
            ]);

        $response->assertOk()
            ->assertJsonStructure(['reply', 'source', 'highlights']);

        $this->assertNotEmpty($response->json('reply'));
        $this->assertContains($response->json('source'), ['local', 'gemini']);

        foreach ([$kasir, $pembeli] as $restrictedUser) {
            $this->actingAs($restrictedUser)
                ->get(route('dashboard.assistant'))
                ->assertForbidden();

            $this->actingAs($restrictedUser)
                ->postJson(route('dashboard.assistant.ask'), [
                    'question' => 'Halo asisten?',
                ])
                ->assertForbidden();
        }
    }

    public function test_gemini_services_parse_responses_and_handle_fallback_cleanly(): void
    {
        $caBundle = gemini_ca_bundle_path();
        $this->assertTrue($caBundle === null || is_file($caBundle));

        [$owner, $shop] = $this->makeShop(['shop_name' => 'Warung Gemini']);

        config([
            'services.gemini.key' => 'test-gemini-key',
            'services.gemini.text_model' => 'gemini-3.5-flash-lite',
        ]);

        Http::fake([
            'https://generativelanguage.googleapis.com/*' => Http::sequence()
                ->push([
                    'candidates' => [[
                        'content' => [
                            'parts' => [[
                                'text' => "```json\n{\"reply\":\"Omzet Warung Gemini stabil hari ini.\",\"highlights\":[\"Omzet aman\",\"Stok terjaga\"]}\n```",
                            ]],
                        ],
                    ]],
                ], 200)
                ->push(['error' => ['message' => 'upstream error']], 500)
                ->push([
                    'candidates' => [[
                        'content' => [
                            'parts' => [[
                                'text' => '{"whatsapp":"Halo! Kopi hangat siap dipesan.","instagram":"Kopi hangat lokal #UMKMIndonesia","tiktok":"Ngopi yuk! #KopiLokal"}',
                            ]],
                        ],
                    ]],
                ], 200),
        ]);

        $assistant = app(AiAssistantService::class);
        $geminiResult = $assistant->answer($shop, 'Bagaimana kondisi toko?');

        $this->assertSame('gemini', $geminiResult['source']);
        $this->assertSame('Omzet Warung Gemini stabil hari ini.', $geminiResult['reply']);
        $this->assertSame(['Omzet aman', 'Stok terjaga'], $geminiResult['highlights']);

        $fallbackResult = $assistant->answer($shop, 'Bagaimana omzet minggu ini?');
        $this->assertSame('local', $fallbackResult['source']);
        $this->assertNotEmpty($fallbackResult['reply']);

        $posterService = app(AiPosterService::class);
        $captions = $posterService->generateCaptions([
            'shop_name' => $shop->shop_name,
            'product_name' => 'Kopi Susu',
            'price_text' => 'Rp15.000',
            'address' => 'Jl. Braga No. 1, Bandung',
            'notes' => 'Gula aren asli',
            'category' => 'kuliner',
        ]);

        $this->assertSame('ai', $captions['source']);
        $this->assertSame('Halo! Kopi hangat siap dipesan.', $captions['whatsapp']);
    }

    public function test_ai_assistant_rate_limit_blocks_excessive_requests(): void
    {
        [$owner] = $this->makeShop(['shop_name' => 'Warung Throttle AI']);

        $isolatedServer = ['REMOTE_ADDR' => '10.88.0.1'];
        for ($i = 1; $i <= 20; $i++) {
            $this->withServerVariables($isolatedServer)
                ->actingAs($owner)
                ->postJson(route('dashboard.assistant.ask'), [
                    'question' => 'Bagaimana omzet hari ini ke-'.$i.'?',
                ])
                ->assertOk();
        }

        $this->withServerVariables($isolatedServer)
            ->actingAs($owner)
            ->postJson(route('dashboard.assistant.ask'), [
                'question' => 'Permintaan ke-21 harus kena batas laju.',
            ])
            ->assertStatus(429);
    }

    public function test_average_rating_does_not_trigger_n_plus_one_when_with_avg_is_loaded(): void
    {
        [, $shop] = $this->makeShop(['shop_name' => 'Toko Nol Ulasan']);

        $loaded = UmkmProfile::query()
            ->withAvg('reviews', 'rating')
            ->findOrFail($shop->id);

        DB::flushQueryLog();
        DB::enableQueryLog();
        $rating = $loaded->averageRating();
        $queries = DB::getQueryLog();
        DB::disableQueryLog();

        $this->assertNull($rating);
        $this->assertCount(0, $queries);
    }

    public function test_route_aliases_and_kasir_password_min_length(): void
    {
        $this->get('/faq')->assertRedirect('/bantuan');
        $this->get('/dashboard/kartu-qr')->assertRedirect('/masuk');

        [$owner] = $this->makeShop(['shop_name' => 'Toko Alias QR']);

        $this->actingAs($owner)
            ->get('/dashboard/kartu-qr')
            ->assertRedirect('/dashboard/pengaturan/kartu-qr');

        $this->from(route('settings.edit'))
            ->actingAs($owner)
            ->post(route('kasir-accounts.store'), [
                'name' => 'Kasir Pendek',
                'email' => 'kasir.pendek@contoh.test',
                'password' => '123456',
            ])
            ->assertSessionHasErrors('password');
    }

    public function test_umkm_demo_seeder_covers_all_indonesian_regions_with_valid_coordinates(): void
    {
        $this->seed(\Database\Seeders\UmkmDemoSeeder::class);

        $shops = UmkmProfile::all();
        $this->assertGreaterThanOrEqual(30, $shops->count());

        foreach ($shops as $shop) {
            $this->assertNotNull($shop->lat, "UMKM {$shop->shop_name} missing lat");
            $this->assertNotNull($shop->lng, "UMKM {$shop->shop_name} missing lng");
            $this->assertGreaterThanOrEqual(-11.5, (float) $shop->lat, "Invalid lat for {$shop->shop_name}");
            $this->assertLessThanOrEqual(6.5, (float) $shop->lat, "Invalid lat for {$shop->shop_name}");
            $this->assertGreaterThanOrEqual(94.5, (float) $shop->lng, "Invalid lng for {$shop->shop_name}");
            $this->assertLessThanOrEqual(141.5, (float) $shop->lng, "Invalid lng for {$shop->shop_name}");
        }

        $provinces = $shops->pluck('province')->filter()->unique()->values()->all();

        $regions = [
            'Sumatra' => ['Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Kepulauan Riau', 'Jambi', 'Sumatera Selatan', 'Bengkulu', 'Kepulauan Bangka Belitung', 'Lampung'],
            'Jawa' => ['DKI Jakarta', 'Jawa Barat', 'Banten', 'Jawa Tengah', 'DI Yogyakarta', 'Jawa Timur'],
            'Bali/Nusa Tenggara' => ['Bali', 'Nusa Tenggara Barat', 'Nusa Tenggara Timur'],
            'Kalimantan' => ['Kalimantan Barat', 'Kalimantan Tengah', 'Kalimantan Selatan', 'Kalimantan Timur', 'Kalimantan Utara'],
            'Sulawesi' => ['Sulawesi Utara', 'Sulawesi Tengah', 'Sulawesi Selatan', 'Sulawesi Tenggara', 'Gorontalo', 'Sulawesi Barat'],
            'Maluku/Papua' => ['Maluku', 'Maluku Utara', 'Papua', 'Papua Barat', 'Papua Barat Daya', 'Papua Selatan', 'Papua Tengah', 'Papua Pegunungan'],
        ];

        foreach ($regions as $region => $expectedProvinces) {
            $matched = array_intersect($expectedProvinces, $provinces);
            $this->assertNotEmpty($matched, "Region {$region} has no seeded UMKM");
        }

        $kopiSudutGang = $shops->firstWhere('slug', 'kopi-sudut-gang');
        $this->assertNotNull($kopiSudutGang);
        $this->assertSame('Jawa Barat', $kopiSudutGang->province);
    }
}
