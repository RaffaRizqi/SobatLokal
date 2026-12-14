@props(['name', 'class' => 'h-5 w-5'])

@php
    $icons = require resource_path('icons/lucide.php');
    $icon = $icons[$name] ?? $icons['circle'];
    $isBrand = $icon['brand'] ?? false;
    $isFilled = $icon['filled'] ?? false;
@endphp

@if ($isBrand)
    <svg
        {{ $attributes->merge(['class' => $class]) }}
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
    >
        {!! $icon['body'] !!}
    </svg>
@else
    <svg
        {{ $attributes->merge(['class' => $class]) }}
        viewBox="0 0 24 24"
        fill="{{ $isFilled ? 'currentColor' : 'none' }}"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
    >
        {!! $icon['body'] !!}
    </svg>
@endif
