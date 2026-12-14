@php
    $message = session('status') ?? session('review_status');
@endphp

@if ($message)
    <div
        x-data="toast"
        x-show="visible"
        x-transition:enter="transition ease-out duration-300"
        x-transition:enter-start="opacity-0 translate-y-3"
        x-transition:enter-end="opacity-100 translate-y-0"
        x-transition:leave="transition ease-in duration-200"
        x-transition:leave-start="opacity-100"
        x-transition:leave-end="opacity-0"
        class="fixed inset-x-4 bottom-24 z-[70] mx-auto flex max-w-lg items-start gap-3 rounded-2xl border border-line bg-white px-4 py-3.5 shadow-lift md:bottom-6"
        role="status"
    >
        <span class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
            <x-icon name="check" class="h-3.5 w-3.5" />
        </span>
        <p class="flex-1 text-sm leading-relaxed text-ink-soft">{{ $message }}</p>
        <button type="button" @click="close()" class="-mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted hover:bg-canvas hover:text-ink" aria-label="Tutup notifikasi">
            <x-icon name="x" class="h-4 w-4" />
        </button>
    </div>
@endif
