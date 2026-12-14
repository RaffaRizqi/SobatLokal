@extends('layouts.dashboard')

@section('title', 'Ubah produk — SobatLokal')
@section('page', 'Produk & promo')

@section('content')
    <div>
        <a href="{{ route('products.index') }}" class="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink">
            <x-icon name="arrow-left" class="h-3.5 w-3.5" />
            Kembali ke produk
        </a>
        <h1 class="mt-3 font-display text-3xl font-extrabold tracking-[-0.035em]">Ubah produk</h1>
        <p class="mt-2 max-w-xl text-sm text-muted">Perubahan langsung terlihat di etalase setelah disimpan.</p>
    </div>

    @include('dashboard.products._form', [
        'action' => route('products.update', $product),
        'submitLabel' => 'Simpan perubahan',
    ])

    <div x-data="{ confirm: false }" class="mt-8 rounded-2xl border border-red-200 bg-red-50/50 p-5">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
                <h2 class="font-display text-sm font-bold text-red-900">Hapus produk ini</h2>
                <p class="mt-1 text-xs leading-relaxed text-red-800/75">Produk akan hilang dari etalase. Tindakan ini tidak bisa dibatalkan.</p>
            </div>
            <button type="button" @click="confirm = true" x-show="!confirm" class="btn btn-sm shrink-0 border border-red-300 bg-white text-red-700 hover:bg-red-100">Hapus produk</button>
            <div x-show="confirm" x-cloak class="flex shrink-0 items-center gap-2">
                <form action="{{ route('products.destroy', $product) }}" method="POST">
                    @csrf
                    @method('DELETE')
                    <button type="submit" class="btn btn-sm bg-red-600 text-white hover:bg-red-700">Ya, hapus</button>
                </form>
                <button type="button" @click="confirm = false" class="btn btn-sm border border-line bg-white">Batal</button>
            </div>
        </div>
    </div>
@endsection
