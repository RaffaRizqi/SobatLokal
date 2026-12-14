@extends('layouts.dashboard')

@section('title', 'Poster Studio — SobatLokal')
@section('page', 'Poster Studio')

@section('content')
    <div
        data-poster-studio
        data-generate-url="{{ route('poster.generate') }}"
        data-shop="{{ $profile->shop_name }}"
        data-accent="{{ $profile->accent_color }}"
    >
        <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
                <p class="eyebrow">Poster Studio</p>
                <h1 class="mt-2 font-display text-3xl font-extrabold tracking-[-0.035em]">Bikin poster jualan dalam 4 langkah</h1>
                <p class="mt-2 max-w-xl text-sm leading-relaxed text-muted">Pilih gaya, masukkan foto produk, lalu terbitkan. Caption WhatsApp, Instagram, dan TikTok ikut dibuat otomatis.</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
                @if ($aiReady)
                    <span class="badge badge-open">
                        <span class="h-1.5 w-1.5 rounded-full bg-brand"></span>
                        AI aktif
                    </span>
                @else
                    <span class="badge bg-canvas text-muted">
                        <span class="h-1.5 w-1.5 rounded-full bg-promo"></span>
                        Mode lokal
                    </span>
                @endif
                <span class="text-xs text-muted">{{ $today }}</span>
            </div>
        </div>

        @if ($errors->any())
            <div class="mt-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                <x-icon name="alert" class="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                    <p class="font-semibold">Poster belum bisa diterbitkan.</p>
                    <ul class="mt-1 list-inside list-disc text-xs">
                        @foreach ($errors->all() as $error)
                            <li>{{ $error }}</li>
                        @endforeach
                    </ul>
                </div>
            </div>
        @endif

        <div class="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.92fr)]">
            <div class="order-2 lg:order-1">
                <div class="card overflow-hidden">
                    <div class="border-b border-line bg-canvas/60 px-5 py-4">
                        <ol class="flex items-center gap-1.5 sm:gap-2" aria-label="Langkah membuat poster">
                            @foreach (['Gaya', 'Foto & teks', 'Caption', 'Terbitkan'] as $index => $label)
                                <li class="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2" data-step-dot="{{ $index + 1 }}">
                                    <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold transition-colors" data-step-number>{{ $index + 1 }}</span>
                                    <span class="truncate text-[11px] font-semibold transition-colors" data-step-label>{{ $label }}</span>
                                    @if (! $loop->last)
                                        <span class="ml-auto hidden h-px w-4 shrink-0 bg-line-strong sm:block"></span>
                                    @endif
                                </li>
                            @endforeach
                        </ol>
                    </div>

                    <form id="poster-form" action="{{ route('poster.generate') }}" method="POST" enctype="multipart/form-data" class="p-5">
                        @csrf

                        {{-- Step 1: gaya --}}
                        <section class="ps-step" data-step="1">
                            <h2 class="font-display text-lg font-bold">Pilih gaya poster</h2>
                            <p class="mt-1 text-xs leading-relaxed text-muted">Semua gaya sudah berukuran 1080 × 1350, pas untuk feed dan status WhatsApp.</p>

                            <div class="mt-4 grid gap-3 sm:grid-cols-2">
                                @foreach ($refs as $key => $ref)
                                    <label class="group relative cursor-pointer">
                                        <input type="radio" name="preset" value="{{ $key }}" class="peer sr-only" @checked($loop->first)>
                                        <span class="block overflow-hidden rounded-xl border-2 border-line bg-white transition peer-checked:border-ink peer-focus-visible:ring-4 peer-focus-visible:ring-brand/15">
                                            <span class="relative block bg-canvas">
                                                <img src="{{ asset($ref['file']) }}" alt="Contoh gaya {{ $ref['label'] }}" class="aspect-[4/5] w-full object-cover" loading="lazy">
                                            </span>
                                            <span class="block p-3">
                                                <span class="block text-sm font-semibold">{{ $ref['label'] }}</span>
                                                <span class="mt-0.5 block text-[11px] leading-relaxed text-muted">{{ $ref['desc'] }}</span>
                                            </span>
                                        </span>
                                        <span class="pointer-events-none absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full border border-white/60 bg-white/90 text-transparent shadow-sm transition-colors peer-checked:border-white peer-checked:bg-ink peer-checked:text-white">
                                            <x-icon name="check" class="h-3.5 w-3.5" />
                                        </span>
                                    </label>
                                @endforeach
                            </div>
                        </section>

                        {{-- Step 2: foto & teks --}}
                        <section class="ps-step" data-step="2" hidden>
                            <h2 class="font-display text-lg font-bold">Foto produk &amp; teks utama</h2>
                            <p class="mt-1 text-xs leading-relaxed text-muted">Foto dari HP cukup. Usahakan objeknya terang dan tidak terlalu banyak latar.</p>

                            @if ($products->isNotEmpty())
                                <div class="mt-4">
                                    <label for="ps-product-quick" class="label">Isi cepat dari produk</label>
                                    <select id="ps-product-quick" class="field">
                                        <option value="">Pilih produk untuk mengisi nama &amp; harga</option>
                                        @foreach ($products as $product)
                                            <option value="{{ $product->id }}" data-name="{{ $product->name }}" data-price="{{ $product->is_promo && $product->discount_price ? rupiah($product->discount_price) : rupiah($product->price) }}">
                                                {{ $product->name }} — {{ $product->is_promo && $product->discount_price ? rupiah($product->discount_price) : rupiah($product->price) }}
                                            </option>
                                        @endforeach
                                    </select>
                                </div>
                            @endif

                            <div class="mt-4">
                                <span class="label">Foto produk <span class="text-brand">*</span></span>
                                <label for="product_photo" class="group relative flex cursor-pointer items-center gap-4 rounded-xl border border-dashed border-line-strong bg-canvas/50 p-4 transition hover:border-ink/35 hover:bg-canvas">
                                    <span class="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-white text-muted">
                                        <img id="ps-photo-preview" alt="" class="hidden h-full w-full object-cover">
                                        <x-icon name="image" class="h-6 w-6" id="ps-photo-icon" />
                                    </span>
                                    <span class="min-w-0">
                                        <span class="block text-sm font-semibold">Pilih foto produk</span>
                                        <span class="mt-0.5 block text-[11px] leading-relaxed text-muted">JPG, PNG, atau WebP. Maksimal 5 MB. Foto tegak paling pas.</span>
                                        <span id="ps-photo-name" class="mt-1 block truncate text-[11px] font-medium text-brand"></span>
                                    </span>
                                    <input id="product_photo" name="product_photo" type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" required>
                                </label>
                            </div>

                            <div class="mt-4 grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label for="product_name" class="label">Nama produk <span class="text-brand">*</span></label>
                                    <input id="product_name" name="product_name" type="text" maxlength="80" required class="field" placeholder="Kopi susu gula aren">
                                </div>
                                <div>
                                    <label for="price_text" class="label">Harga / promo <span class="text-brand">*</span></label>
                                    <input id="price_text" name="price_text" type="text" maxlength="80" required class="field" placeholder="Rp18.000 / beli 2 hemat 5rb">
                                </div>
                            </div>

                            <div class="mt-4">
                                <label for="notes" class="label">Catatan kecil <span class="font-normal normal-case tracking-normal text-muted">(opsional)</span></label>
                                <input id="notes" name="notes" type="text" maxlength="200" class="field" placeholder="Pesan sebelum jam 8 malam">
                            </div>

                            <details class="mt-4 rounded-xl border border-line bg-canvas/40 px-4 py-3">
                                <summary class="cursor-pointer text-xs font-semibold text-ink-soft">Punya contoh poster sendiri?</summary>
                                <div class="mt-3">
                                    <label for="reference_upload" class="label">Foto referensi <span class="font-normal normal-case tracking-normal text-muted">(opsional)</span></label>
                                    <input id="reference_upload" name="reference_upload" type="file" accept="image/jpeg,image/png,image/webp" class="block w-full text-xs text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-ink file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-zinc-800">
                                    <p class="hint">Dipakai AI sebagai acuan warna dan suasana. Kalau kosong, SobatLokal memakai gaya yang kamu pilih di langkah 1.</p>
                                </div>
                            </details>
                        </section>

                        {{-- Step 3: caption --}}
                        <section class="ps-step" data-step="3" hidden>
                            <div class="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <h2 class="font-display text-lg font-bold">Poster siap dilihat pembeli</h2>
                                    <p class="mt-1 text-xs leading-relaxed text-muted">Cek pratinjau di samping, lalu pilih caption yang paling pas.</p>
                                </div>
                                <span id="ps-caption-source" class="badge bg-canvas text-muted">Caption lokal</span>
                            </div>

                            <div class="mt-4 flex gap-1 rounded-lg bg-canvas p-1" role="tablist" aria-label="Jenis caption">
                                @foreach (['whatsapp' => 'WhatsApp', 'instagram' => 'Instagram', 'tiktok' => 'TikTok'] as $key => $label)
                                    <button type="button" data-cap-tab="{{ $key }}" class="flex-1 rounded-md px-2 py-2 text-[11px] font-semibold transition" role="tab" aria-selected="{{ $loop->first ? 'true' : 'false' }}">{{ $label }}</button>
                                @endforeach
                            </div>

                            <div class="mt-3 rounded-xl border border-line bg-canvas/60 p-3">
                                <pre id="ps-caption-preview" class="scroll-thin max-h-56 overflow-y-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-ink-soft"></pre>
                            </div>

                            <div class="mt-3 flex items-center justify-between gap-3">
                                <p class="text-[11px] leading-relaxed text-muted">Caption bisa kamu sunting di langkah berikutnya sebelum terbit.</p>
                                <button type="button" id="ps-copy-caption" class="btn btn-outline btn-sm shrink-0">
                                    <x-icon name="copy" class="h-3.5 w-3.5" />
                                    <span>Salin</span>
                                </button>
                            </div>

                            <div id="ps-ai-note" class="mt-4 flex items-start gap-2.5 rounded-xl border border-line bg-white px-3.5 py-3 text-[11px] leading-relaxed text-muted"></div>
                        </section>
                    </form>

                    {{-- Step 4: terbitkan --}}
                    <section class="ps-step p-5 pt-0" data-step="4" hidden>
                        <h2 class="font-display text-lg font-bold">Terbitkan ke etalase</h2>
                        <p class="mt-1 text-xs leading-relaxed text-muted">Poster akan muncul di galeri tokomu. Pembeli bisa membuka poster dan menyalin captionnya.</p>

                        <form id="publish-form" action="{{ route('poster.publish') }}" method="POST" class="mt-4 space-y-4">
                            @csrf
                            <input type="hidden" name="poster_image" id="publish-image">
                            <input type="hidden" name="captions_json" id="publish-captions">

                            <div>
                                <label for="publish-title" class="label">Judul poster</label>
                                <input id="publish-title" name="title" type="text" maxlength="150" required class="field" placeholder="Promo kopi susu gula aren">
                            </div>

                            <div>
                                <label for="publish-caption" class="label">Caption terpilih</label>
                                <textarea id="publish-caption" name="caption" rows="7" maxlength="2000" required class="field resize-none"></textarea>
                                <p class="hint">Ini caption yang tampil paling dulu saat pembeli membuka poster. Tab WhatsApp, Instagram, dan TikTok tetap tersimpan.</p>
                            </div>

                            <div class="rounded-xl border border-line bg-canvas/60 p-3">
                                <div class="flex items-center justify-between gap-3">
                                    <div class="flex items-center gap-2 text-xs font-medium text-ink-soft">
                                        <x-icon name="image" class="h-4 w-4 text-muted" />
                                        poster-{{ \Illuminate\Support\Str::slug($profile->shop_name) }}.jpg
                                    </div>
                                    <button type="button" id="download-poster" class="btn btn-outline btn-sm">
                                        <x-icon name="download" class="h-3.5 w-3.5" />
                                        Unduh
                                    </button>
                                </div>
                                <p class="mt-1.5 text-[11px] leading-relaxed text-muted">Simpan dulu kalau mau dipakai manual di status WhatsApp atau feed. Poster tetap terbit di etalase.</p>
                            </div>

                            <button type="submit" class="btn btn-primary w-full">
                                <x-icon name="sparkles" class="h-4 w-4" />
                                Terbitkan poster
                            </button>
                        </form>
                    </section>

                    <div id="ps-error" class="mx-5 mb-4 hidden items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-800" role="alert">
                        <x-icon name="alert" class="mt-0.5 h-4 w-4 shrink-0" />
                        <span data-error-text></span>
                    </div>

                    <div class="flex items-center gap-3 border-t border-line bg-white px-5 py-4">
                        <button type="button" id="ps-back" class="btn btn-outline btn-sm" hidden>
                            <x-icon name="arrow-left" class="h-3.5 w-3.5" />
                            Kembali
                        </button>
                        <div class="ml-auto flex items-center gap-2">
                            <span id="ps-status" class="hidden text-[11px] text-muted" role="status" aria-live="polite"></span>
                            <button type="button" id="ps-next" class="btn btn-primary btn-sm">
                                <span data-next-label>Lanjut pilih foto</span>
                                <x-icon name="arrow-right" class="h-3.5 w-3.5" />
                            </button>
                        </div>
                    </div>
                </div>

                <p class="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-muted">
                    <x-icon name="shield" class="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                    Foto hanya dipakai untuk poster tokomu. Tidak ditampilkan di direktori sampai kamu menerbitkannya.
                </p>
            </div>

            <div class="order-1 lg:order-2">
                <div class="lg:sticky lg:top-24">
                    <div class="overflow-hidden rounded-2xl border border-line bg-ink p-3 shadow-lift">
                        <div id="ps-canvas-frame" class="relative flex aspect-[4/5] items-center justify-center overflow-hidden rounded-xl bg-zinc-900">
                            <canvas id="poster-canvas" width="1080" height="1350" class="hidden h-full w-full object-contain"></canvas>
                            <div id="ps-placeholder" class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 p-8 text-center">
                                <span class="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/70">
                                    <x-icon name="sparkles" class="h-5 w-5" />
                                </span>
                                <p class="font-display text-sm font-bold text-white/90">Pratinjau poster</p>
                                <p class="max-w-[220px] text-[11px] leading-relaxed text-white/50">Pilih gaya dan masukkan foto produk. Hasilnya akan tampil di sini sebelum diterbitkan.</p>
                            </div>
                        </div>
                        <div class="mt-2 flex items-center justify-between px-1 pb-0.5">
                            <span class="text-[10px] font-medium uppercase tracking-[0.14em] text-white/40">1080 × 1350 px</span>
                            <button type="button" id="download-poster-preview" class="hidden items-center gap-1.5 text-[11px] font-semibold text-white/80 hover:text-white">
                                <x-icon name="download" class="h-3.5 w-3.5" />
                                Unduh JPG
                            </button>
                        </div>
                    </div>

                    <div class="mt-3 rounded-xl border border-line bg-white p-4">
                        <div class="flex items-start gap-2.5">
                            <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                                <x-icon name="info" class="h-4 w-4" />
                            </span>
                            <div>
                                <p class="text-xs font-semibold">Captions siap pakai</p>
                                <p class="mt-1 text-[11px] leading-relaxed text-muted">Setiap poster membawa 3 versi caption: singkat untuk WhatsApp, bercerita untuk Instagram, dan ringkas untuk TikTok.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        @if ($posters->isNotEmpty())
            <section class="mt-10">
                <div class="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p class="eyebrow">Galeri</p>
                        <h2 class="mt-2 font-display text-2xl font-bold">Poster yang sudah terbit</h2>
                    </div>
                    <a href="{{ route('storefront', $profile) }}#poster" target="_blank" rel="noopener" class="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink">
                        Lihat di etalase
                        <x-icon name="external" class="h-3.5 w-3.5" />
                    </a>
                </div>

                <div class="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                    @foreach ($posters as $poster)
                        <div class="group" x-data="{ confirm: false }">
                            <div class="overflow-hidden rounded-xl border border-line bg-white">
                                <img src="{{ $poster->image_url }}" alt="Poster {{ $poster->title }}" class="aspect-[4/5] w-full object-cover">
                            </div>
                            <div class="mt-2 flex items-start justify-between gap-2">
                                <div class="min-w-0">
                                    <p class="line-clamp-2 text-xs font-semibold leading-snug">{{ $poster->title }}</p>
                                    <p class="mt-0.5 text-[10px] text-muted">{{ $poster->created_at->translatedFormat('j M Y') }}</p>
                                </div>
                                <div class="shrink-0">
                                    <button type="button" @click="confirm = true" x-show="!confirm" class="text-[10px] font-medium text-muted hover:text-red-600">Hapus</button>
                                    <div x-show="confirm" x-cloak class="flex items-center gap-1">
                                        <form action="{{ route('poster.destroy', $poster) }}" method="POST">
                                            @csrf
                                            @method('DELETE')
                                            <button type="submit" class="rounded bg-red-600 px-1.5 py-1 text-[10px] font-semibold text-white hover:bg-red-700">Ya</button>
                                        </form>
                                        <button type="button" @click="confirm = false" class="rounded border border-line px-1.5 py-1 text-[10px] font-medium text-muted">Batal</button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    @endforeach
                </div>
            </section>
        @endif
    </div>
@endsection
