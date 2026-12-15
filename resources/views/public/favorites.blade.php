@extends('layouts.app')

@section('title', 'Favorit saya — SobatLokal')
@section('meta_description', 'Kumpulan UMKM lokal yang kamu simpan untuk dilihat dan dipesan lagi nanti.')

@section('content')
    <div x-data="favoritPage(@js($shops))">
        <section class="section pt-8 md:pt-12">
            <nav aria-label="Remah roti" class="flex items-center gap-2 text-[11px] font-medium text-muted">
                <a href="{{ route('home') }}" class="transition-colors hover:text-brand">Beranda</a>
                <span aria-hidden="true">/</span>
                <span class="text-ink">Favorit</span>
            </nav>

            <div class="mt-5 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p class="eyebrow">
                        <x-icon name="heart" class="h-3.5 w-3.5 text-brand" />
                        Koleksi pribadi
                    </p>
                    <h1 class="mt-2 font-display text-2xl font-extrabold tracking-[-0.03em] md:text-3xl">UMKM favorit saya</h1>
                    <p class="mt-2 max-w-xl text-sm leading-relaxed text-muted">
                        Simpan warung dan pengrajin langgananmu supaya gampang ditemukan lagi. Daftar favorit tersimpan di perangkat ini, tanpa perlu akun.
                    </p>
                </div>

                <div class="flex items-center gap-2">
                    <span class="pill pointer-events-none" x-show="total > 0" x-cloak>
                        <x-icon name="heart" class="h-3.5 w-3.5 text-brand" />
                        <span><span x-text="total"></span> tersimpan</span>
                    </span>
                    <button type="button" x-show="total > 0" x-cloak @click="clearAll()" class="btn btn-outline btn-sm">
                        <x-icon name="x" class="h-3.5 w-3.5" />
                        Hapus semua
                    </button>
                </div>
            </div>
        </section>

        <section class="section mt-6 pb-16 md:pb-24">
            <template x-if="total > 0">
                <div class="mb-6 max-w-sm">
                    <label for="cari-favorit" class="sr-only">Cari di favorit</label>
                    <div class="relative">
                        <x-icon name="search" class="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                        <input id="cari-favorit" type="search" x-model="query" placeholder="Cari nama, kategori, atau daerah…" class="field pl-10">
                    </div>
                </div>
            </template>

            <template x-if="total === 0">
                <div class="rounded-[24px] border border-dashed border-line-strong bg-white px-6 py-16 text-center">
                    <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-soft text-brand">
                        <x-icon name="heart" class="h-6 w-6" />
                    </span>
                    <h2 class="mt-5 font-display text-xl font-bold">Belum ada favorit</h2>
                    <p class="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
                        Tekan ikon hati di kartu UMKM mana pun untuk menyimpannya di sini. Kamu bisa membandingkan beberapa warung sebelum memesan lewat WhatsApp.
                    </p>
                    <a href="{{ route('home') }}#direktori" class="btn btn-primary mt-6">
                        Jelajahi UMKM
                        <x-icon name="arrow-right" class="icon-arrow h-4 w-4" />
                    </a>
                </div>
            </template>

            <template x-if="total > 0 && saved.length === 0">
                <div class="rounded-2xl border border-dashed border-line-strong bg-white px-6 py-14 text-center">
                    <span class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-canvas text-muted">
                        <x-icon name="search" class="h-5 w-5" />
                    </span>
                    <h2 class="mt-4 font-display text-lg font-bold">Tidak ada yang cocok</h2>
                    <p class="mx-auto mt-1 max-w-sm text-sm text-muted">Coba kata kunci lain, atau hapus isi kolom pencarian.</p>
                    <button type="button" @click="query = ''" class="btn btn-outline mt-5">Bersihkan pencarian</button>
                </div>
            </template>

            <div x-show="saved.length > 0" x-cloak class="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
                <template x-for="shop in saved" :key="shop.slug">
                    <article class="card-lift group relative overflow-hidden rounded-[20px] border border-line bg-white shadow-soft">
                        <a :href="shop.url" class="block">
                            <div class="relative overflow-hidden bg-white">
                                <img
                                    :src="shop.image"
                                    :alt="'Produk ' + shop.name"
                                    class="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.025]"
                                    loading="lazy"
                                >
                                <div class="absolute left-3 top-3 flex max-w-[calc(100%-4rem)] flex-wrap gap-1.5">
                                    <span class="badge bg-white/95 text-ink shadow-sm" x-text="shop.category"></span>
                                    <span class="badge badge-new" x-show="shop.isNew">Baru</span>
                                </div>
                                <span class="absolute bottom-3 left-3 badge shadow-sm" :class="shop.isOpen ? 'bg-white/95 text-brand' : 'bg-white/95 text-red-700'">
                                    <span class="h-1.5 w-1.5 rounded-full" :class="shop.isOpen ? 'bg-brand' : 'bg-red-600'"></span>
                                    <span x-text="shop.isOpen ? 'Buka' : 'Tutup'"></span>
                                </span>
                                <span class="absolute bottom-3 right-3 badge badge-promo shadow-sm" x-show="shop.promo">
                                    <x-icon name="tag" class="h-3 w-3" />
                                    <span x-text="shop.promo && shop.promo.discount ? 'Hemat ' + shop.promo.discount + '%' : 'Promo'"></span>
                                </span>
                            </div>

                            <div class="p-4">
                                <div class="flex items-start justify-between gap-3">
                                    <h2 class="font-display text-[17px] font-bold leading-snug tracking-[-0.02em] group-hover:text-brand" x-text="shop.name"></h2>
                                    <span class="mt-0.5 flex shrink-0 items-center gap-1 text-xs font-semibold text-ink">
                                        <x-icon name="star" class="h-3.5 w-3.5 text-amber-500" />
                                        <span x-text="shop.rating ? shop.rating.toFixed(1).replace('.', ',') : 'Baru'"></span>
                                    </span>
                                </div>
                                <p class="mt-1 flex items-center gap-1.5 text-xs text-muted">
                                    <x-icon name="map-pin" class="h-3.5 w-3.5 shrink-0" />
                                    <span class="truncate" x-text="shop.area"></span>
                                </p>

                                <div class="mt-3 border-t border-line pt-3">
                                    <div x-show="shop.promo" class="flex items-baseline justify-between gap-3">
                                        <p class="min-w-0 truncate text-xs text-ink-soft" x-text="shop.promo ? shop.promo.name : ''"></p>
                                        <p class="shrink-0 text-xs font-semibold tabular-nums">
                                            <span x-text="shop.promo ? shop.promo.price : ''"></span>
                                            <span class="ml-1 font-normal text-muted line-through" x-text="shop.promo ? shop.promo.original : ''"></span>
                                        </p>
                                    </div>
                                    <div x-show="!shop.promo" class="flex items-center justify-between text-xs text-muted">
                                        <span><span x-text="shop.productsCount"></span> produk</span>
                                        <span x-text="shop.openHours || 'Jam fleksibel'"></span>
                                    </div>
                                    <div class="mt-2 flex items-center justify-between text-[11px] text-muted">
                                        <span x-text="shop.reviews ? shop.reviews + ' ulasan pembeli' : 'Belum ada ulasan'"></span>
                                        <span class="link-arrow inline-flex items-center gap-1 font-semibold text-ink group-hover:text-brand">
                                            Lihat etalase
                                            <x-icon name="arrow-right" class="icon-arrow h-3 w-3" />
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </a>

                        <div class="absolute right-3 top-3">
                            <button
                                type="button"
                                @click.prevent.stop="$store.favorit.toggle(shop.slug)"
                                :aria-pressed="$store.favorit.has(shop.slug).toString()"
                                :aria-label="$store.favorit.has(shop.slug) ? 'Hapus ' + shop.name + ' dari favorit' : 'Simpan ' + shop.name + ' ke favorit'"
                                :title="$store.favorit.has(shop.slug) ? 'Hapus dari favorit' : 'Simpan ke favorit'"
                                :class="$store.favorit.has(shop.slug) ? 'favorit-btn-active' : ''"
                                class="favorit-btn"
                            >
                                <x-icon name="heart" class="h-[18px] w-[18px]" x-show="!$store.favorit.has(shop.slug)" />
                                <x-icon name="heart" class="h-[18px] w-[18px] fill-current" x-show="$store.favorit.has(shop.slug)" />
                            </button>
                        </div>
                    </article>
                </template>
            </div>
        </section>
    </div>
@endsection
