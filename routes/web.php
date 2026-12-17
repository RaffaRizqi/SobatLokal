<?php

use App\Http\Controllers\AiAssistantController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DashboardExtrasController;
use App\Http\Controllers\DeveloperController;
use App\Http\Controllers\DirectoryController;
use App\Http\Controllers\FaqController;
use App\Http\Controllers\FavoriteController;
use App\Http\Controllers\KasirAccountController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\PosterStudioController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\PublicPagesController;
use App\Http\Controllers\ReviewController;
use App\Http\Controllers\SaleController;
use App\Http\Controllers\SettingsController;
use App\Http\Controllers\SitemapController;
use App\Http\Controllers\StorefrontController;
use Illuminate\Support\Facades\Route;

$storefrontDomain = config('app.storefront_domain') ?: 'sobatlokal.test';

Route::domain('{umkm:slug}.'.$storefrontDomain)
    ->where(['umkm' => '(?!www(?:\.|$))[a-z0-9-]+'])
    ->group(function () {
        Route::get('/', [StorefrontController::class, 'show'])->name('storefront.subdomain');
        Route::post('/track/{type}', [StorefrontController::class, 'track'])
            ->middleware('throttle:30,1,track')
            ->name('storefront.subdomain.track');
        Route::post('/reviews', [ReviewController::class, 'store'])
            ->middleware('throttle:3,10,reviews')
            ->name('storefront.subdomain.reviews');
        Route::post('/order', [OrderController::class, 'store'])
            ->middleware('throttle:10,5,order')
            ->name('storefront.subdomain.order');
    });

Route::get('/', [DirectoryController::class, 'index'])->name('home');
Route::get('/jelajah', [PublicPagesController::class, 'explore'])->name('explore');
Route::get('/promo', [PublicPagesController::class, 'promos'])->name('promos');
Route::get('/lacak-pesanan', [PublicPagesController::class, 'trackOrder'])
    ->middleware('throttle:20,1,track-order')
    ->name('order.track');
Route::get('/tentang', [PublicPagesController::class, 'about'])->name('about');
Route::get('/bantuan', [FaqController::class, 'index'])->name('faq');
Route::redirect('/faq', '/bantuan', 301);
Route::get('/sitemap.xml', [SitemapController::class, 'index'])->name('sitemap');
Route::get('/favorit', [DirectoryController::class, 'favorites'])->name('favorites');
Route::get('/toko/{umkm:slug}', [StorefrontController::class, 'show'])->name('storefront');
Route::post('/toko/{umkm:slug}/track/{type}', [StorefrontController::class, 'track'])
    ->middleware('throttle:30,1,track')
    ->name('storefront.track');
Route::post('/toko/{umkm:slug}/reviews', [ReviewController::class, 'store'])
    ->middleware('throttle:3,10,reviews')
    ->name('reviews.store');
Route::post('/toko/{umkm:slug}/order', [OrderController::class, 'store'])
    ->middleware('throttle:10,5,order')
    ->name('storefront.order');

Route::middleware('guest')->group(function () {
    Route::get('/masuk', [AuthController::class, 'showLogin'])->name('login');
    Route::post('/masuk', [AuthController::class, 'login'])
        ->middleware('throttle:5,1,login')
        ->name('login.attempt');
    Route::get('/daftar', [AuthController::class, 'showRegister'])->name('register');
    Route::get('/daftar/umkm', [AuthController::class, 'showRegister'])->name('register.umkm');
    Route::post('/daftar', [AuthController::class, 'register'])
        ->middleware('throttle:5,10,register')
        ->name('register.store');
    Route::get('/daftar/pelanggan', [AuthController::class, 'showRegisterBuyer'])->name('register.buyer');
    Route::post('/daftar/pelanggan', [AuthController::class, 'registerBuyer'])
        ->middleware('throttle:5,10,register-buyer')
        ->name('register.buyer.store');
});

Route::get('/masuk-demo', [AuthController::class, 'demo'])->name('demo');
Route::get('/masuk-demo-user', [AuthController::class, 'demoUser'])->name('demo.user');
Route::get('/masuk-demo-kasir', [AuthController::class, 'demoKasir'])->name('demo.kasir');
Route::post('/keluar', [AuthController::class, 'logout'])->middleware('auth')->name('logout');

Route::middleware(['auth', 'role:kasir,umkm'])
    ->prefix('kasir')
    ->name('kasir.')
    ->group(function () {
        Route::get('/', [SaleController::class, 'index'])->name('index');
        Route::post('/', [SaleController::class, 'store'])->name('store');
        Route::get('/{sale}/struk', [SaleController::class, 'receipt'])->name('receipt');
        Route::delete('/{sale}', [SaleController::class, 'destroy'])->name('destroy');
    });

Route::middleware(['auth', 'role:umkm'])->prefix('dashboard')->group(function () {
    Route::get('/', [DashboardController::class, 'index'])->name('dashboard');
    Route::patch('/toggle-status', [DashboardController::class, 'toggleStatus'])->name('dashboard.toggle');

    Route::get('/produk', [ProductController::class, 'index'])->name('products.index');
    Route::get('/produk/tambah', [ProductController::class, 'create'])->name('products.create');
    Route::post('/produk', [ProductController::class, 'store'])->name('products.store');
    Route::get('/produk/{product}/ubah', [ProductController::class, 'edit'])->name('products.edit');
    Route::put('/produk/{product}', [ProductController::class, 'update'])->name('products.update');
    Route::delete('/produk/{product}', [ProductController::class, 'destroy'])->name('products.destroy');

    Route::get('/ulasan', [ReviewController::class, 'index'])->name('reviews.index');
    Route::patch('/ulasan/{review}/balas', [ReviewController::class, 'reply'])->name('reviews.reply');

    Route::get('/pesanan', [OrderController::class, 'index'])->name('orders.index');
    Route::patch('/pesanan/{order}/status', [OrderController::class, 'updateStatus'])->name('orders.status');

    Route::get('/kasir', fn () => redirect()->route('kasir.index'))->name('sales.index');
    Route::get('/kasir/{sale}/struk', fn (\App\Models\Sale $sale) => redirect()->route('kasir.receipt', $sale))->name('sales.receipt');

    Route::post('/kasir-akun', [KasirAccountController::class, 'store'])->name('kasir-accounts.store');
    Route::patch('/kasir-akun/{user}/password', [KasirAccountController::class, 'updatePassword'])->name('kasir-accounts.password');
    Route::delete('/kasir-akun/{user}', [KasirAccountController::class, 'destroy'])->name('kasir-accounts.destroy');

    Route::get('/pengaturan', [SettingsController::class, 'edit'])->name('settings.edit');
    Route::put('/pengaturan', [SettingsController::class, 'update'])->name('settings.update');
    Route::get('/pengaturan/kartu-qr', [SettingsController::class, 'qrCard'])->name('settings.qr');
    Route::redirect('/kartu-qr', '/dashboard/pengaturan/kartu-qr', 301);

    Route::get('/poster-studio', [PosterStudioController::class, 'index'])->name('poster.index');
    Route::post('/poster-studio/generate', [PosterStudioController::class, 'generate'])
        ->middleware('throttle:10,60')
        ->name('poster.generate');
    Route::post('/poster-studio/publish', [PosterStudioController::class, 'publish'])->name('poster.publish');
    Route::delete('/poster-studio/{poster}', [PosterStudioController::class, 'destroy'])->name('poster.destroy');

    Route::get('/analitik', [DashboardExtrasController::class, 'analytics'])->name('dashboard.analytics');
    Route::get('/poster', [DashboardExtrasController::class, 'posters'])->name('dashboard.posters');
    Route::get('/panduan', [DashboardExtrasController::class, 'guide'])->name('dashboard.guide');
    Route::get('/asisten', [AiAssistantController::class, 'index'])->name('dashboard.assistant');
    Route::post('/asisten/tanya', [AiAssistantController::class, 'ask'])
        ->middleware('throttle:20,5,ai-assistant')
        ->name('dashboard.assistant.ask');
});

Route::middleware('auth')->group(function () {
    Route::get('/akun/profil', [ProfileController::class, 'edit'])->name('account.profile');
    Route::put('/akun/profil', [ProfileController::class, 'updateProfile'])->name('account.profile.update');
    Route::put('/akun/sandi', [ProfileController::class, 'updatePassword'])->name('account.password.update');

    Route::get('/favorit/sync', [FavoriteController::class, 'index'])->name('favorites.sync');
    Route::post('/favorit/toggle/{umkm:slug}', [FavoriteController::class, 'toggle'])->name('favorites.toggle');
    Route::delete('/favorit/clear', [FavoriteController::class, 'clear'])->name('favorites.clear');
});

Route::middleware(['auth', 'role:developer'])->prefix('developer')->group(function () {
    Route::get('/', [DeveloperController::class, 'index'])->name('developer.index');
    Route::get('/pengguna', [DeveloperController::class, 'users'])->name('developer.users');
    Route::get('/pesanan', [DeveloperController::class, 'orders'])->name('developer.orders');
    Route::get('/laporan', [DeveloperController::class, 'reports'])->name('developer.reports');
    Route::patch('/umkm/{umkm}/toggle', [DeveloperController::class, 'toggleStatus'])->name('developer.toggle');
});
