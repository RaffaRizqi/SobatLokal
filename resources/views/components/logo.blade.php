@props(['variant' => 'brand'])

@php
    $isWhite = $variant === 'white';
    $background = $isWhite ? '#FFFFFF' : '#D92332';
    $mark = $isWhite ? '#D92332' : '#FFFFFF';
@endphp

<svg {{ $attributes }} viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <rect width="40" height="40" rx="12" fill="{{ $background }}" />
    <g
        transform="translate(8 8)"
        stroke="{{ $mark }}"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
    >
        <path d="M6 7h12l1 13H5L6 7z" fill="{{ $mark }}" fill-opacity="0.15" />
        <path d="M9 7V5a3 3 0 0 1 6 0v2" />
        <path d="M9 12h6M10 15h4" />
    </g>
</svg>
