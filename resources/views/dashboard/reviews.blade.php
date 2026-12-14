@extends('layouts.dashboard')

@section('title', 'Ulasan pembeli — SobatLokal')
@section('page', 'Ulasan pembeli')

@section('content')
    <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
            <p class="eyebrow">Ulasan</p>
            <h1 class="mt-2 font-display text-3xl font-extrabold tracking-[-0.035em]">Kata pembeli</h1>
            <p class="mt-2 max-w-xl text-sm text-muted">Balasan yang ramah membuat calon pembeli lebih yakin. Tidak perlu panjang, yang penting sopan dan jelas.</p>
        </div>
        <div class="flex gap-3">
            <div class="rounded-xl border border-line bg-white px-4 py-3">
                <p class="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">Rata-rata</p>
                <p class="mt-1 font-display text-xl font-bold tabular-nums">{{ $average ? number_format((float) $average, 1, ',', '.') : '—' }}</p>
            </div>
            <div class="rounded-xl border border-line bg-white px-4 py-3">
                <p class="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">Perlu balasan</p>
                <p class="mt-1 font-display text-xl font-bold tabular-nums">{{ $unanswered }}</p>
            </div>
        </div>
    </div>

    @if ($reviews->isEmpty())
        <div class="mt-7 rounded-2xl border border-dashed border-line-strong bg-white px-6 py-16 text-center">
            <span class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-canvas text-muted">
                <x-icon name="message" class="h-5 w-5" />
            </span>
            <h2 class="mt-4 font-display text-lg font-bold">Belum ada ulasan</h2>
            <p class="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-muted">Minta pembeli membuka etalase setelah memesan, atau tempel kartu QR di dekat kasir.</p>
            <a href="{{ route('settings.qr') }}" class="btn btn-outline mt-5">Buat kartu QR</a>
        </div>
    @else
        <div class="mt-7 space-y-4">
            @foreach ($reviews as $review)
                <article class="card p-5">
                    <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div class="flex items-center gap-3">
                            <span class="flex h-10 w-10 items-center justify-center rounded-full bg-canvas text-xs font-bold text-ink-soft">{{ initials($review->reviewer_name) }}</span>
                            <div>
                                <p class="text-sm font-semibold">{{ $review->reviewer_name }}</p>
                                <div class="mt-1 flex items-center gap-1">
                                    @for ($i = 1; $i <= 5; $i++)
                                        <x-icon name="star" class="h-3.5 w-3.5 {{ $i <= $review->rating ? 'text-amber-500' : 'text-line-strong' }}" />
                                    @endfor
                                    <span class="ml-1.5 text-[11px] text-muted">{{ $review->created_at->translatedFormat('j F Y') }}</span>
                                </div>
                            </div>
                        </div>
                        <span class="badge w-fit {{ $review->seller_reply ? 'bg-brand-soft text-brand' : 'bg-promo-soft text-promo' }}">
                            {{ $review->seller_reply ? 'Sudah dibalas' : 'Belum dibalas' }}
                        </span>
                    </div>

                    <p class="mt-4 text-sm leading-relaxed text-ink-soft">{{ $review->comment }}</p>

                    @if ($review->seller_reply)
                        <div class="mt-4 rounded-xl border border-brand/15 bg-brand-soft/60 px-4 py-3">
                            <p class="text-[10px] font-semibold uppercase tracking-[0.12em] text-brand">Balasan toko · {{ $review->replied_at?->translatedFormat('j M Y') }}</p>
                            <p class="mt-1.5 text-sm leading-relaxed text-ink-soft">{{ $review->seller_reply }}</p>
                        </div>
                    @else
                        <form action="{{ route('reviews.reply', $review) }}" method="POST" class="mt-4">
                            @csrf
                            @method('PATCH')
                            <label for="reply-{{ $review->id }}" class="label">Balas sebagai pemilik toko</label>
                            <textarea id="reply-{{ $review->id }}" name="seller_reply" rows="2" maxlength="500" required class="field resize-none" placeholder="Contoh: Terima kasih sudah mampir, kak. Kami tunggu lagi ya."></textarea>
                            @error('seller_reply')<p class="mt-1.5 text-xs font-medium text-red-600">{{ $message }}</p>@enderror
                            <div class="mt-2.5 flex justify-end">
                                <button type="submit" class="btn btn-primary btn-sm">Kirim balasan</button>
                            </div>
                        </form>
                    @endif
                </article>
            @endforeach
        </div>

        @if ($reviews->hasPages())
            <div class="mt-6">{{ $reviews->links() }}</div>
        @endif
    @endif
@endsection
