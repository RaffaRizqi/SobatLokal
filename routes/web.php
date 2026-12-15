<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DirectoryController;
use App\Http\Controllers\PosterStudioController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\ReviewController;
use App\Http\Controllers\SettingsController;
use App\Http\Controllers\StorefrontController;
use Illuminate\Support\Facades\Route;

Route::get('/', [DirectoryController::class, 'index'])->name('home');
Route::get('/favorit', [DirectoryController::class, 'favorites'])->name('favorites');
Route::get('/toko/{umkm:slug}', [StorefrontController::class, 'show'])->name('storefront');
Route::post('/toko/{umkm:slug}/track/{type}', [StorefrontController::class, 'track'])->name('storefront.track');
Route::post('/toko/{umkm:slug}/reviews', [ReviewController::class, 'store'])
    ->middleware('throttle:3,10')
    ->name('reviews.store');

Route::middleware('guest')->group(function () {
    Route::get('/masuk', [AuthController::class, 'showLogin'])->name('login');
    Route::post('/masuk', [AuthController::class, 'login'])->name('login.attempt');
    Route::get('/daftar', [AuthController::class, 'showRegister'])->name('register');
    Route::post('/daftar', [AuthController::class, 'register'])->name('register.store');
});

Route::get('/masuk-demo', [AuthController::class, 'demo'])->name('demo');
Route::post('/keluar', [AuthController::class, 'logout'])->middleware('auth')->name('logout');

Route::middleware('auth')->prefix('dashboard')->group(function () {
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

    Route::get('/pengaturan', [SettingsController::class, 'edit'])->name('settings.edit');
    Route::put('/pengaturan', [SettingsController::class, 'update'])->name('settings.update');
    Route::get('/pengaturan/kartu-qr', [SettingsController::class, 'qrCard'])->name('settings.qr');

    Route::get('/poster-studio', [PosterStudioController::class, 'index'])->name('poster.index');
    Route::post('/poster-studio/generate', [PosterStudioController::class, 'generate'])
        ->middleware('throttle:10,60')
        ->name('poster.generate');
    Route::post('/poster-studio/publish', [PosterStudioController::class, 'publish'])->name('poster.publish');
    Route::delete('/poster-studio/{poster}', [PosterStudioController::class, 'destroy'])->name('poster.destroy');
});
