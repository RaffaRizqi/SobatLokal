@props(['slug', 'name' => null])

@php
    $label = $name ?: 'toko ini';
@endphp

<button
    type="button"
    x-data
    @click.prevent.stop="$store.favorit.toggle(@js($slug))"
    :aria-pressed="$store.favorit.has(@js($slug)).toString()"
    :aria-label="$store.favorit.has(@js($slug)) ? @js('Hapus '.$label.' dari favorit') : @js('Simpan '.$label.' ke favorit')"
    :title="$store.favorit.has(@js($slug)) ? 'Hapus dari favorit' : 'Simpan ke favorit'"
    :class="$store.favorit.has(@js($slug)) ? 'favorit-btn-active' : ''"
    {{ $attributes->merge(['class' => 'favorit-btn']) }}
>
    <span x-show="!$store.favorit.has(@js($slug))">
        <x-icon name="heart" class="h-[18px] w-[18px]" />
    </span>
    <span x-show="$store.favorit.has(@js($slug))" x-cloak>
        <x-icon name="heart" class="h-[18px] w-[18px] fill-current" />
    </span>
</button>
