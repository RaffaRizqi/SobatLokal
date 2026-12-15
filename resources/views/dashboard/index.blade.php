@extends('layouts.dashboard')

@section('title', 'Ringkasan — SobatLokal')
@section('page', 'Ringkasan')

@section('content')
    @php
        $firstName = explode(' ', trim(auth()->user()->name))[0];
        $waRate = $profile->views_count > 0 ? round($profile->wa_clicks / $profile->views_count * 100) : 0;
        $allDone = $doneSteps === count($steps);
    @endphp

    <div class="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
        <div>
            <p class="eyebrow">Ringkasan toko</p>
            <h1 class="mt-2 font-display text-3xl font-extrabold tracking-[-0.035em] md:text-4xl">Halo, {{ $firstName }}.</h1>
            <p class="mt-2 max-w-xl text-sm leading-relaxed text-muted">
                Ini kondisi {{ $profile->shop_name }} hari ini. Semua perubahan di sini langsung tampil di etalase.
            </p>
        </div>

        <form action="{{ route('dashboard.toggle') }}" method="POST" class="shrink-0">
            @csrf
            @method('PATCH')
            <button type="submit" class="group flex items-center gap-3 rounded-full border border-line bg-white py-1.5 pl-1.5 pr-4 shadow-soft transition hover:border-ink/25" title="Klik untuk mengubah status toko">
                <span class="relative h-7 w-11 rounded-full transition-colors {{ $profile->is_open ? 'bg-emerald-600' : 'bg-line-strong' }}">
                    <span class="absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-all {{ $profile->is_open ? 'left-[22px]' : 'left-1' }}"></span>
                </span>
                <span class="text-xs font-semibold {{ $profile->is_open ? 'text-emerald-700' : 'text-red-600' }}">{{ $profile->is_open ? 'Sedang buka' : 'Tutup sementara' }}</span>
            </button>
        </form>
    </div>

    @if (! $allDone)
        <div class="mt-7 overflow-hidden rounded-2xl border border-line bg-white">
            <div class="flex flex-col gap-4 border-b border-line bg-canvas/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <p class="font-display text-base font-bold">Siapkan etalase dalam 3 langkah</p>
                    <p class="mt-0.5 text-xs text-muted">{{ $doneSteps }} dari {{ count($steps) }} selesai. Setelah lengkap, tokomu bertanda Toko Aktif.</p>
                </div>
                <div class="flex items-center gap-3">
                    <div class="h-1.5 w-28 overflow-hidden rounded-full bg-line">
                        <div class="h-full rounded-full bg-brand transition-all" style="width: {{ (int) ($doneSteps / count($steps) * 100) }}%"></div>
                    </div>
                    <span class="text-xs font-semibold tabular-nums">{{ (int) ($doneSteps / count($steps) * 100) }}%</span>
                </div>
            </div>
            <ol class="divide-y divide-line">
                @foreach ($steps as $index => $step)
                    <li class="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <div class="flex items-start gap-3.5">
                            <span class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold {{ $step['done'] ? 'bg-brand text-white' : 'border border-line-strong text-muted' }}">
                                @if ($step['done'])
                                    <x-icon name="check" class="h-3.5 w-3.5" />
                                @else
                                    {{ $index + 1 }}
                                @endif
                            </span>
                            <div>
                                <p class="text-sm font-semibold {{ $step['done'] ? 'text-muted line-through decoration-line-strong' : '' }}">{{ $step['label'] }}</p>
                                <p class="mt-0.5 text-xs text-muted">{{ $step['hint'] }}</p>
                            </div>
                        </div>
                        @if (! $step['done'])
                            <a href="{{ $step['url'] }}" class="btn btn-outline btn-sm shrink-0 sm:ml-4">{{ $step['action'] }}</a>
                        @endif
                    </li>
                @endforeach
            </ol>
        </div>
    @else
        <div class="mt-7 flex items-center gap-3 rounded-2xl border border-brand/20 bg-brand-soft px-5 py-4">
            <span class="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-white">
                <x-icon name="check" class="h-4 w-4" />
            </span>
            <div>
                <p class="text-sm font-semibold text-brand">Toko Aktif — semua langkah awal sudah beres.</p>
                <p class="text-xs text-brand/80">Tinggal rutin perbarui promo dan balas ulasan supaya pembeli makin percaya.</p>
            </div>
        </div>
    @endif

    <div class="mt-7 grid gap-4 sm:grid-cols-3">
        <div class="card p-5">
            <div class="flex items-center justify-between">
                <p class="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Total dilihat</p>
                <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-canvas text-muted">
                    <x-icon name="eye" class="h-4 w-4" />
                </span>
            </div>
            <p class="mt-3 font-display text-[2rem] font-extrabold leading-none tabular-nums">{{ number_format($profile->views_count, 0, ',', '.') }}</p>
            <p class="mt-2 text-xs text-muted">Kunjungan ke halaman etalase.</p>
        </div>
        <div class="card p-5">
            <div class="flex items-center justify-between">
                <p class="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Klik pesan WA</p>
                <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand">
                    <x-icon name="whatsapp" class="h-4 w-4" />
                </span>
            </div>
            <p class="mt-3 font-display text-[2rem] font-extrabold leading-none tabular-nums">{{ number_format($profile->wa_clicks, 0, ',', '.') }}</p>
            <p class="mt-2 text-xs text-muted">{{ $waRate }}% pengunjung lanjut menghubungi.</p>
        </div>
        <div class="card p-5">
            <div class="flex items-center justify-between">
                <p class="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Klik rute Maps</p>
                <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand">
                    <x-icon name="navigation" class="h-4 w-4" />
                </span>
            </div>
            <p class="mt-3 font-display text-[2rem] font-extrabold leading-none tabular-nums">{{ number_format($profile->maps_clicks, 0, ',', '.') }}</p>
            <p class="mt-2 text-xs text-muted">Pembeli yang membuka rute ke toko.</p>
        </div>
    </div>

    <div class="mt-7 grid gap-5 lg:grid-cols-[1.35fr_0.85fr]">
        <div class="card">
            <div class="flex items-center justify-between border-b border-line px-5 py-4">
                <div>
                    <h2 class="font-display text-base font-bold">Ulasan terakhir</h2>
                    <p class="mt-0.5 text-xs text-muted">
                        @if ($average)
                            Rata-rata {{ number_format((float) $average, 1, ',', '.') }} dari {{ $profile->reviews()->count() }} ulasan.
                        @else
                            Belum ada ulasan. Bagikan kartu QR agar pembeli mampir.
                        @endif
                    </p>
                </div>
                <a href="{{ route('reviews.index') }}" class="inline-flex items-center gap-1 text-xs font-semibold text-ink hover:text-brand">
                    Kelola
                    <x-icon name="arrow-right" class="h-3.5 w-3.5" />
                </a>
            </div>

            @if ($reviews->isEmpty())
                <div class="px-5 py-12 text-center">
                    <span class="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-canvas text-muted">
                        <x-icon name="message" class="h-5 w-5" />
                    </span>
                    <p class="mt-3 text-sm font-semibold">Belum ada ulasan masuk</p>
                    <p class="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-muted">Tempel kartu QR di meja atau minta pembeli membuka tautan etalase setelah memesan.</p>
                    <a href="{{ route('settings.qr') }}" class="btn btn-outline btn-sm mt-4">Unduh kartu QR</a>
                </div>
            @else
                <ul class="divide-y divide-line">
                    @foreach ($reviews as $review)
                        <li class="px-5 py-4">
                            <div class="flex items-start justify-between gap-3">
                                <div class="flex items-center gap-2.5">
                                    <span class="flex h-8 w-8 items-center justify-center rounded-full bg-canvas text-[10px] font-bold text-ink-soft">{{ initials($review->reviewer_name) }}</span>
                                    <div>
                                        <p class="text-sm font-semibold leading-tight">{{ $review->reviewer_name }}</p>
                                        <div class="mt-1 flex items-center gap-1">
                                            @for ($i = 1; $i <= 5; $i++)
                                                <x-icon name="star" class="h-3 w-3 {{ $i <= $review->rating ? 'text-amber-500' : 'text-line-strong' }}" />
                                            @endfor
                                            <span class="ml-1 text-[10px] text-muted">{{ $review->created_at->translatedFormat('j M Y') }}</span>
                                        </div>
                                    </div>
                                </div>
                                <span class="badge {{ $review->seller_reply ? 'bg-brand-soft text-brand' : 'bg-promo-soft text-promo' }}">
                                    {{ $review->seller_reply ? 'Sudah dibalas' : 'Perlu balasan' }}
                                </span>
                            </div>
                            <p class="mt-2.5 line-clamp-2 text-sm leading-relaxed text-ink-soft">{{ $review->comment }}</p>
                            @if ($review->seller_reply)
                                <p class="mt-2.5 line-clamp-1 border-l-2 border-brand/30 pl-3 text-xs text-muted">
                                    <span class="font-semibold text-brand">Balasanmu:</span> {{ $review->seller_reply }}
                                </p>
                            @endif
                        </li>
                    @endforeach
                </ul>
            @endif
        </div>

        <div class="space-y-5">
            <div class="card p-5">
                <h2 class="font-display text-base font-bold">Langkah cepat</h2>
                <div class="mt-3 space-y-1">
                    <a href="{{ route('products.create') }}" class="flex items-center gap-3 rounded-xl px-2 py-2.5 text-sm font-medium text-ink-soft hover:bg-canvas hover:text-ink">
                        <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand"><x-icon name="plus" class="h-4 w-4" /></span>
                        Tambah produk
                        <x-icon name="chevron-right" class="ml-auto h-4 w-4 text-muted" />
                    </a>
                    <a href="{{ route('poster.index') }}" class="flex items-center gap-3 rounded-xl px-2 py-2.5 text-sm font-medium text-ink-soft hover:bg-canvas hover:text-ink">
                        <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-canvas text-ink"><x-icon name="sparkles" class="h-4 w-4" /></span>
                        Buat poster promosi
                        <x-icon name="chevron-right" class="ml-auto h-4 w-4 text-muted" />
                    </a>
                    <a href="{{ route('settings.edit') }}" class="flex items-center gap-3 rounded-xl px-2 py-2.5 text-sm font-medium text-ink-soft hover:bg-canvas hover:text-ink">
                        <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-canvas text-ink"><x-icon name="layout" class="h-4 w-4" /></span>
                        Ganti tampilan toko
                        <x-icon name="chevron-right" class="ml-auto h-4 w-4 text-muted" />
                    </a>
                    <a href="{{ route('settings.qr') }}" class="flex items-center gap-3 rounded-xl px-2 py-2.5 text-sm font-medium text-ink-soft hover:bg-canvas hover:text-ink">
                        <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-canvas text-ink"><x-icon name="qr" class="h-4 w-4" /></span>
                        Unduh kartu QR
                        <x-icon name="chevron-right" class="ml-auto h-4 w-4 text-muted" />
                    </a>
                </div>
            </div>

            <div class="rounded-2xl border border-line bg-canvas px-5 py-5">
                <p class="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Tampilan etalase</p>
                <p class="mt-2 font-display text-lg font-bold">{{ config('umkm.themes')[$profile->theme_preset]['label'] ?? 'Minimalis Bersih' }}</p>
                <p class="mt-1 text-xs leading-relaxed text-muted">{{ config('umkm.themes')[$profile->theme_preset]['desc'] ?? '' }}</p>
                <div class="mt-3 flex gap-1.5">
                    @foreach (config('umkm.themes')[$profile->theme_preset]['swatch'] ?? [] as $color)
                        <span class="h-5 w-8 rounded-md border border-black/5" style="background: {{ $color }}"></span>
                    @endforeach
                </div>
                <a href="{{ route('settings.edit') }}#tampilan" class="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-ink hover:text-brand">
                    Ganti tampilan
                    <x-icon name="arrow-right" class="h-3.5 w-3.5" />
                </a>
            </div>

            <div class="rounded-2xl border border-line bg-white p-5">
                <p class="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Catatan kecil</p>
                <p class="mt-2 text-sm leading-relaxed text-ink-soft">
                    Toko yang rutin membalas ulasan biasanya lebih dipercaya pembeli baru. Sempatkan cek satu-dua ulasan setiap hari.
                </p>
            </div>
        </div>
    </div>
@endsection
