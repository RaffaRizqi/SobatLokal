@extends('layouts.dashboard')

@section('title', 'Tambah produk — SobatLokal')
@section('page', 'Produk & promo')

@section('content')
    <div>
        <a href="{{ route('products.index') }}" class="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink">
            <x-icon name="arrow-left" class="h-3.5 w-3.5" />
            Kembali ke produk
        </a>
        <h1 class="mt-3 font-display text-3xl font-extrabold tracking-[-0.035em]">Tambah produk baru</h1>
        <p class="mt-2 max-w-xl text-sm text-muted">Cukup satu foto yang terang dan nama yang jelas. Deskripsi bisa menyusul nanti.</p>
    </div>

    @include('dashboard.products._form', [
        'action' => route('products.store'),
        'submitLabel' => 'Simpan produk',
    ])
@endsection
