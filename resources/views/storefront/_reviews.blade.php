@php
    $variant = $variant ?? 'minimalis';
    $accent = $umkm->accent_color;
    $submitClasses = match ($variant) {
        'hangat' => 'bg-[#EA580C] text-white hover:bg-[#C2410C]',
        'modern' => 'bg-[#0D9488] text-white hover:bg-[#0F766E]',
        default => 'bg-brand text-white hover:bg-brand-dark',
    };
    $avg = $umkm->reviews_avg_rating ? round((float) $umkm->reviews_avg_rating, 1) : null;
    $reviewCount = $umkm->reviews->count();
@endphp

<section id="ulasan" class="scroll-mt-24">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
            <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Ulasan pembeli</p>
            <h2 class="mt-2 font-display text-2xl font-bold md:text-3xl">Kata yang sudah mampir</h2>
        </div>
        @if ($avg)
            <div class="flex items-center gap-3 rounded-xl border border-line bg-white px-4 py-2.5">
                <span class="font-display text-2xl font-extrabold tabular-nums">{{ number_format($avg, 1, ',', '.') }}</span>
                <div>
                    <div class="flex gap-0.5">
                        @for ($i = 1; $i <= 5; $i++)
                            <x-icon name="star" class="h-3 w-3 {{ $i <= round($avg) ? 'text-amber-500' : 'text-line-strong' }}" />
                        @endfor
                    </div>
                    <p class="mt-1 text-[11px] text-muted">{{ $reviewCount }} ulasan</p>
                </div>
            </div>
        @endif
    </div>

    @if (session('review_status'))
        <div class="mt-5 flex items-start gap-2.5 rounded-xl border border-jade/20 bg-jade-soft px-4 py-3 text-sm text-jade">
            <x-icon name="check-circle" class="mt-0.5 h-4 w-4 shrink-0" />
            <span>{{ session('review_status') }}</span>
        </div>
        @push('scripts')
            <script>try { localStorage.setItem('sl_review_{{ $umkm->slug }}', String(Date.now())); } catch (e) {}</script>
        @endpush
    @endif

    <div class="mt-6 grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
        <div class="space-y-3">
            @forelse ($umkm->reviews as $review)
                <article class="rounded-2xl border border-line bg-white p-4">
                    <div class="flex items-start justify-between gap-3">
                        <div class="flex items-center gap-2.5">
                            <span class="flex h-8 w-8 items-center justify-center rounded-full bg-canvas text-[10px] font-bold text-ink-soft">{{ initials($review->reviewer_name) }}</span>
                            <div>
                                <p class="text-sm font-semibold leading-tight">{{ $review->reviewer_name }}</p>
                                <div class="mt-1 flex items-center gap-0.5">
                                    @for ($i = 1; $i <= 5; $i++)
                                        <x-icon name="star" class="h-3 w-3 {{ $i <= $review->rating ? 'text-amber-500' : 'text-line-strong' }}" />
                                    @endfor
                                    <span class="ml-1.5 text-[10px] text-muted">{{ $review->created_at->translatedFormat('j M Y') }}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                    <p class="mt-3 text-sm leading-relaxed text-ink-soft">{{ $review->comment }}</p>
                    @if ($review->seller_reply)
                        <div class="mt-3 rounded-lg border-l-2 border-jade/40 bg-canvas px-3.5 py-2.5">
                            <p class="text-[10px] font-semibold uppercase tracking-[0.1em] text-jade">Balasan pemilik toko</p>
                            <p class="mt-1 text-xs leading-relaxed text-ink-soft">{{ $review->seller_reply }}</p>
                        </div>
                    @endif
                </article>
            @empty
                <div class="rounded-2xl border border-dashed border-line-strong bg-white/60 px-5 py-10 text-center">
                    <span class="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-canvas text-muted">
                        <x-icon name="message" class="h-4 w-4" />
                    </span>
                    <p class="mt-3 text-sm font-semibold">Belum ada ulasan</p>
                    <p class="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-muted">Jadi yang pertama memberi tahu pembeli lain bagaimana rasa dan pelayanannya.</p>
                </div>
            @endforelse
        </div>

        <div x-data="reviewGuard('{{ $umkm->slug }}')" class="rounded-2xl border border-line bg-white p-5">
            <div x-show="alreadyReviewed" x-cloak>
                <span class="flex h-9 w-9 items-center justify-center rounded-full bg-jade-soft text-jade">
                    <x-icon name="check" class="h-4 w-4" />
                </span>
                <h3 class="mt-3 font-display text-base font-bold">Ulasanmu sudah terkirim</h3>
                <p class="mt-1 text-xs leading-relaxed text-muted">Satu ulasan per perangkat supaya penilaian tetap jujur. Terima kasih sudah membantu UMKM ini.</p>
            </div>

            <div x-show="!alreadyReviewed">
                <h3 class="font-display text-base font-bold">Bagikan pengalamanmu</h3>
                <p class="mt-1 text-xs leading-relaxed text-muted">Ulasan singkat sangat membantu pembeli berikutnya.</p>

                @if ($errors->any())
                    <div class="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{{ $errors->first() }}</div>
                @endif

                <form action="{{ route('reviews.store', $umkm) }}" method="POST" class="mt-4 space-y-4" @submit="markReviewed()">
                    @csrf
                    <div>
                        <label for="reviewer_name" class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Nama kamu</label>
                        <input id="reviewer_name" name="reviewer_name" type="text" value="{{ old('reviewer_name') }}" required maxlength="60" class="field" placeholder="Nama panggilan">
                    </div>

                    <div x-data="{ rating: {{ (int) old('rating', 5) }}, hover: 0 }">
                        <span class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Penilaian</span>
                        <div class="flex items-center gap-1">
                            @for ($i = 1; $i <= 5; $i++)
                                <button
                                    type="button"
                                    @click="rating = {{ $i }}"
                                    @mouseenter="hover = {{ $i }}"
                                    @mouseleave="hover = 0"
                                    class="p-0.5"
                                    :aria-label="'Beri {{ $i }} bintang'"
                                >
                                    <span :class="(hover || rating) >= {{ $i }} ? 'text-amber-500' : 'text-line-strong'">
                                        <x-icon name="star" class="h-6 w-6" />
                                    </span>
                                </button>
                            @endfor
                            <span class="ml-2 text-xs text-muted" x-text="rating + ' dari 5'"></span>
                        </div>
                        <input type="hidden" name="rating" :value="rating">
                    </div>

                    <div>
                        <label for="comment" class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Ulasan</label>
                        <textarea id="comment" name="comment" rows="3" required maxlength="500" class="field resize-none" placeholder="Contoh: Baksonya kenyal, kuahnya hangat. Pelayanannya ramah.">{{ old('comment') }}</textarea>
                    </div>

                    <button type="submit" class="btn w-full {{ $submitClasses }}">Kirim ulasan</button>
                    <p class="text-center text-[10px] leading-relaxed text-muted">Ulasan tampil setelah dikirim. Satu ulasan per perangkat.</p>
                </form>
            </div>
        </div>
    </div>
</section>
