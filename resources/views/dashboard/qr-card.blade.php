@extends('layouts.dashboard')

@section('title', 'Kartu QR — SobatLokal')
@section('page', 'Kartu QR')

@push('head')
    <style>
        @media print {
            body * { visibility: hidden !important; }
            #qr-printable, #qr-printable * { visibility: visible !important; }
            #qr-printable {
                position: fixed !important;
                inset: 0 !important;
                margin: auto !important;
                width: 105mm !important;
                height: auto !important;
                box-shadow: none !important;
                border: 1px solid #e9e4da !important;
            }
            @page { size: A6 portrait; margin: 10mm; }
        }
    </style>
@endpush

@section('content')
    <div>
        <a href="{{ route('settings.edit') }}" class="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink">
            <x-icon name="arrow-left" class="h-3.5 w-3.5" />
            Kembali ke pengaturan
        </a>
        <h1 class="mt-3 font-display text-3xl font-extrabold tracking-[-0.035em]">Kartu QR siap cetak</h1>
        <p class="mt-2 max-w-xl text-sm leading-relaxed text-muted">Tempel di meja, gerobak, atau etalase. Pembeli tinggal scan untuk membuka katalog dan promo terbaru.</p>
    </div>

    <div class="mt-7 grid gap-8 lg:grid-cols-[1fr_0.8fr] lg:gap-12" data-qr-card>
        <div class="rounded-2xl border border-line bg-[#F3EFE7] p-5 md:p-8">
            <div id="qr-printable" class="mx-auto w-full max-w-[360px] overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
                <div class="relative bg-brand px-6 pb-7 pt-6 text-white">
                    <div class="flex items-center justify-between">
                        <div class="flex items-center gap-2">
                            <svg viewBox="0 0 36 36" class="h-7 w-7" aria-hidden="true">
                                <rect width="36" height="36" rx="11" fill="#fff" />
                                <path d="M10 15.2 11.5 10h13l1.5 5.2M11.5 15.2V26h13V15.2M15.2 26v-5.6h5.6V26" fill="none" stroke="#D92332" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
                            </svg>
                            <span class="font-display text-sm font-extrabold tracking-[-0.03em]">SobatLokal</span>
                        </div>
                        <span class="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/70">Etalase resmi</span>
                    </div>
                    <p class="mt-7 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/70">{{ config('umkm.categories')[$profile->category]['label'] ?? ucfirst($profile->category) }}</p>
                    <h2 class="mt-1.5 font-display text-[26px] font-extrabold leading-[1.1] tracking-[-0.03em]">{{ $profile->shop_name }}</h2>
                    <p class="mt-2 text-xs text-white/70">{{ $profile->open_hours ?: 'Jam buka fleksibel' }}</p>
                </div>

                <div class="px-6 py-6">
                    <div class="mx-auto w-fit rounded-xl border border-line bg-white p-3">
                        <div id="qr-svg" class="h-40 w-40 [&>svg]:h-full [&>svg]:w-full">
                            {!! $qrSvg !!}
                        </div>
                    </div>
                    <p class="mt-5 text-center text-[13px] font-semibold leading-snug">Scan untuk lihat katalog, promo, dan pesan langsung.</p>
                    <p class="mt-1 text-center text-[10px] leading-relaxed text-muted">Buka kamera HP, arahkan ke kode QR. Tidak perlu unduh aplikasi.</p>

                    <div class="mt-5 rounded-lg bg-canvas px-3 py-2.5 text-center">
                        <p class="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted">Alamat etalase</p>
                        <p class="mt-1 break-all text-[11px] font-medium text-ink-soft">{{ $url }}</p>
                    </div>
                </div>

                <div class="flex items-center justify-between border-t border-line px-6 py-3">
                    <span class="text-[9px] uppercase tracking-[0.14em] text-muted">{{ $profile->address ? \Illuminate\Support\Str::limit($profile->address, 34) : 'Bandung, Jawa Barat' }}</span>
                    <span class="text-[9px] font-semibold text-brand">sobatlokal.id</span>
                </div>
            </div>

            <p class="mt-4 text-center text-[11px] text-muted">Pratinjau. Ukuran cetak yang disarankan 6 × 9 cm.</p>
        </div>

        <div class="space-y-5">
            <div class="card p-5">
                <h2 class="font-display text-base font-bold">Cara pakai</h2>
                <ol class="mt-3 space-y-3">
                    <li class="flex gap-3 text-sm text-ink-soft">
                        <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-canvas text-[10px] font-bold">1</span>
                        Unduh gambar PNG, lalu cetak seukuran kartu nama atau sedikit lebih besar.
                    </li>
                    <li class="flex gap-3 text-sm text-ink-soft">
                        <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-canvas text-[10px] font-bold">2</span>
                        Tempel di meja kasir, gerobak, atau dekat tempat pembayaran.
                    </li>
                    <li class="flex gap-3 text-sm text-ink-soft">
                        <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-canvas text-[10px] font-bold">3</span>
                        Pembeli scan, melihat katalog, lalu memesan lewat WhatsApp.
                    </li>
                </ol>
            </div>

            <div class="space-y-2.5">
                <button type="button" id="qr-download" class="btn btn-primary w-full">
                    <x-icon name="download" class="h-4 w-4" />
                    Unduh kartu (PNG)
                </button>
                <button type="button" onclick="window.print()" class="btn btn-outline w-full">
                    <x-icon name="printer" class="h-4 w-4" />
                    Cetak langsung
                </button>
                <div x-data="copyText">
                    <button type="button" @click="copy(@js($url))" class="btn btn-outline w-full">
                        <x-icon name="copy" x-show="!copied" class="h-4 w-4" />
                        <x-icon name="check" x-show="copied" x-cloak class="h-4 w-4" />
                        <span x-text="copied ? 'Tautan tersalin' : 'Salin tautan etalase'">Salin tautan etalase</span>
                    </button>
                </div>
            </div>

            <div class="rounded-xl border border-line bg-canvas p-4" data-shop="{{ $profile->shop_name }}" data-category="{{ config('umkm.categories')[$profile->category]['label'] ?? ucfirst($profile->category) }}" data-url="{{ $url }}" data-hours="{{ $profile->open_hours }}" data-slug="{{ $profile->slug }}">
                <p class="text-xs leading-relaxed text-muted">Kartu QR ini otomatis mengarah ke etalase kamu. Jika katalog berubah, kartu yang sudah dicetak tetap berlaku.</p>
            </div>
        </div>
    </div>
@endsection
