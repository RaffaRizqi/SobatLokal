@php
    $posterItems = $umkm->posters->where('is_published', true);
@endphp

@if ($posterItems->isNotEmpty())
    <section id="poster" x-data="posterLightbox" class="scroll-mt-24">
        <div class="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
                <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Galeri</p>
                <h2 class="mt-2 font-display text-2xl font-bold md:text-3xl">Poster &amp; promo terbaru</h2>
            </div>
            <p class="text-xs text-muted">{{ $posterItems->count() }} poster diterbitkan pemilik toko.</p>
        </div>

        <div class="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            @foreach ($posterItems as $poster)
                @php
                    $captions = $poster->auto_captions_json ?: ['whatsapp' => $poster->caption, 'instagram' => $poster->caption, 'tiktok' => $poster->caption];
                    $payload = [
                        'image' => $poster->image_url,
                        'title' => $poster->title,
                        'date' => $poster->created_at->translatedFormat('j F Y'),
                        'caption' => $poster->caption,
                        'captions' => [
                            'whatsapp' => $captions['whatsapp'] ?? $poster->caption,
                            'instagram' => $captions['instagram'] ?? $poster->caption,
                            'tiktok' => $captions['tiktok'] ?? $poster->caption,
                        ],
                    ];
                @endphp
                <button type="button" data-poster="{{ json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) }}" @click="show(JSON.parse($el.dataset.poster))" class="group text-left">
                    <div class="overflow-hidden rounded-xl border border-line bg-white">
                        <img src="{{ $poster->image_url }}" alt="Poster {{ $poster->title }}" class="aspect-[4/5] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" loading="lazy">
                    </div>
                    <p class="mt-2 line-clamp-2 text-xs font-semibold leading-snug group-hover:text-brand">{{ $poster->title }}</p>
                    <p class="mt-0.5 text-[10px] text-muted">{{ $poster->created_at->translatedFormat('j M Y') }}</p>
                </button>
            @endforeach
        </div>

        <div x-show="open" x-cloak class="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-6" @keydown.escape.window="open = false">
            <div class="absolute inset-0 bg-ink/60 backdrop-blur-sm" @click="open = false"></div>
            <div class="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-lift sm:rounded-2xl md:grid md:grid-cols-[0.9fr_1.1fr]">
                <div class="bg-canvas p-3 md:p-4">
                    <img :src="poster?.image" :alt="poster?.title" class="mx-auto max-h-[38vh] w-full rounded-xl object-contain md:max-h-[70vh]">
                </div>
                <div class="flex min-h-0 flex-1 flex-col p-5">
                    <div class="flex items-start justify-between gap-3">
                        <div>
                            <p class="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Poster dipublikasikan</p>
                            <h3 class="mt-1 font-display text-lg font-bold leading-snug" x-text="poster?.title"></h3>
                            <p class="mt-0.5 text-[11px] text-muted" x-text="poster?.date"></p>
                        </div>
                        <button type="button" @click="open = false" class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line text-muted hover:text-ink" aria-label="Tutup poster">
                            <x-icon name="x" class="h-4 w-4" />
                        </button>
                    </div>

                    <div class="mt-4 flex gap-1 rounded-lg bg-canvas p-1">
                        @foreach (['whatsapp' => 'WhatsApp', 'instagram' => 'Instagram', 'tiktok' => 'TikTok'] as $key => $label)
                            <button type="button" @click="tab = '{{ $key }}'; copied = false" class="flex-1 rounded-md px-2 py-1.5 text-[11px] font-semibold transition" :class="tab === '{{ $key }}' ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'">{{ $label }}</button>
                        @endforeach
                    </div>

                    <div class="scroll-thin mt-3 min-h-0 flex-1 overflow-y-auto rounded-lg border border-line bg-canvas/60 p-3">
                        <pre class="whitespace-pre-wrap font-sans text-xs leading-relaxed text-ink-soft" x-text="poster?.captions?.[tab]"></pre>
                    </div>

                    <button type="button" @click="copy()" class="btn btn-dark mt-4 w-full">
                        <x-icon :name="'copy'" x-show="!copied" class="h-4 w-4" />
                        <span x-text="copied ? 'Caption tersalin' : 'Salin caption'">Salin caption</span>
                    </button>
                </div>
            </div>
        </div>
    </section>
@endif
