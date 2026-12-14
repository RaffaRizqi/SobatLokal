@props(['variant' => 'brand'])

@php
    $isWhite = $variant === 'white';
    $background = $isWhite ? '#FFFFFF' : '#D92332';
    $mark = $isWhite ? '#D92332' : '#FFFFFF';
@endphp

<svg {{ $attributes }} viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <rect width="40" height="40" rx="12" fill="{{ $background }}" />
    <path d="M12.75 15.25h14.5l-1.4 13H14.15l-1.4-13Z" stroke="{{ $mark }}" stroke-width="2.3" stroke-linejoin="round" />
    <path d="M16.15 15.25v-2.7a3.85 3.85 0 0 1 7.7 0v2.7" stroke="{{ $mark }}" stroke-width="2.3" stroke-linecap="round" />
    <path d="M18.1 21.1h3.8" stroke="{{ $mark }}" stroke-width="2.3" stroke-linecap="round" opacity="0.75" />
</svg>
