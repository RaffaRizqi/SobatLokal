@extends('layouts.auth')

@section('title', 'Masuk — SobatLokal')
@section('aside-title', 'Balik lagi untuk mengurus etalase?')
@section('aside-copy', 'Semua perubahan langsung tampil di halaman toko. Pembeli bisa melihat status buka dan promo terbaru tanpa perlu install apa pun.')
@section('aside-label', 'Dashboard penjual')

@section('form')
    <div>
        <p class="eyebrow">Masuk</p>
        <h1 class="mt-3 font-display text-3xl font-extrabold tracking-[-0.035em]">Selamat datang kembali.</h1>
        <p class="mt-2 text-sm text-muted">Masuk untuk mengatur katalog, promo, dan poster tokomu.</p>
    </div>

    @if ($errors->any())
        <div class="mt-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <x-icon name="alert" class="mt-0.5 h-4 w-4 shrink-0" />
            <span>{{ $errors->first() }}</span>
        </div>
    @endif

    <form action="{{ route('login.attempt') }}" method="POST" class="mt-7 space-y-5">
        @csrf
        <div>
            <label for="email" class="label">Email</label>
            <input id="email" name="email" type="email" value="{{ old('email') }}" required autofocus autocomplete="email" class="field @error('email') field-error @enderror" placeholder="nama@email.com">
        </div>

        <div x-data="{ show: false }">
            <div class="flex items-center justify-between">
                <label for="password" class="label">Kata sandi</label>
                <span class="mb-2 text-[11px] text-muted">Minimal 8 karakter</span>
            </div>
            <div class="relative">
                <input id="password" name="password" :type="show ? 'text' : 'password'" required autocomplete="current-password" class="field pr-12 @error('password') field-error @enderror" placeholder="••••••••">
                <button type="button" @click="show = !show" class="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted hover:text-ink" :aria-label="show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'">
                    <x-icon name="eye" class="h-4 w-4" />
                </button>
            </div>
        </div>

        <label class="flex items-center gap-2.5 text-sm text-ink-soft">
            <input type="checkbox" name="remember" value="1" class="h-4 w-4 rounded border-line-strong text-brand focus:ring-brand/20">
            Ingat saya di perangkat ini
        </label>

        <button type="submit" class="btn btn-primary w-full">Masuk ke dashboard</button>
    </form>

    <div class="my-6 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
        <span class="h-px flex-1 bg-line"></span>
        atau
        <span class="h-px flex-1 bg-line"></span>
    </div>

    <a href="{{ route('demo') }}" class="btn btn-outline w-full">
        <x-icon name="sparkles" class="h-4 w-4 text-brand" />
        Coba akun demo tanpa daftar
    </a>
    <p class="mt-2 text-center text-[11px] text-muted">Langsung masuk sebagai Kopi Sudut Gang dengan data contoh.</p>

    <p class="mt-8 text-center text-sm text-muted">
        Belum punya akun?
        <a href="{{ route('register') }}" class="font-semibold text-ink underline decoration-line-strong decoration-2 underline-offset-4 hover:decoration-brand">Daftar gratis</a>
    </p>
@endsection
