@extends('layouts.auth')

@section('title', 'Daftar — SobatLokal')
@section('aside-title', 'Tiga menit, etalase usahamu siap dibagikan.')
@section('aside-copy', 'Isi profil singkat, tambah satu produk, lalu buat poster. Kartu QR dan tautan WhatsApp otomatis ikut jadi.')
@section('aside-label', 'Mulai gratis')

@section('form')
    <div>
        <p class="eyebrow">Daftar penjual</p>
        <h1 class="mt-3 font-display text-3xl font-extrabold tracking-[-0.035em]">Buat etalase pertamamu.</h1>
        <p class="mt-2 text-sm text-muted">Gratis. Tidak perlu kartu kredit atau aplikasi tambahan.</p>
    </div>

    @if ($errors->any())
        <div class="mt-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <x-icon name="alert" class="mt-0.5 h-4 w-4 shrink-0" />
            <span>{{ $errors->first() }}</span>
        </div>
    @endif

    <form action="{{ route('register.store') }}" method="POST" class="mt-6 space-y-4">
        @csrf

        <div>
            <label for="shop_name" class="label">Nama usaha</label>
            <input id="shop_name" name="shop_name" type="text" value="{{ old('shop_name') }}" required autofocus class="field @error('shop_name') field-error @enderror" placeholder="Contoh: Kopi Sudut Gang">
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
            <div>
                <label for="category" class="label">Kategori</label>
                <select id="category" name="category" class="field @error('category') field-error @enderror">
                    @foreach (config('umkm.categories') as $key => $item)
                        <option value="{{ $key }}" @selected(old('category') === $key)>{{ $item['label'] }}</option>
                    @endforeach
                </select>
            </div>
            <div>
                <label for="wa_number" class="label">Nomor WhatsApp</label>
                <input id="wa_number" name="wa_number" type="tel" value="{{ old('wa_number') }}" required class="field @error('wa_number') field-error @enderror" placeholder="081234567890">
            </div>
        </div>

        <div class="border-t border-line pt-4">
            <label for="name" class="label">Nama kamu</label>
            <input id="name" name="name" type="text" value="{{ old('name') }}" required autocomplete="name" class="field @error('name') field-error @enderror" placeholder="Nama pemilik usaha">
        </div>

        <div>
            <label for="email" class="label">Email</label>
            <input id="email" name="email" type="email" value="{{ old('email') }}" required autocomplete="email" class="field @error('email') field-error @enderror" placeholder="nama@email.com">
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
            <div>
                <label for="password" class="label">Kata sandi</label>
                <input id="password" name="password" type="password" required autocomplete="new-password" class="field @error('password') field-error @enderror" placeholder="Min. 8 karakter">
            </div>
            <div>
                <label for="password_confirmation" class="label">Ulangi kata sandi</label>
                <input id="password_confirmation" name="password_confirmation" type="password" required autocomplete="new-password" class="field" placeholder="Ulangi kata sandi">
            </div>
        </div>

        <button type="submit" class="btn btn-primary w-full !mt-6">
            Buat akun &amp; mulai
            <x-icon name="arrow-right" class="h-4 w-4" />
        </button>
    </form>

    <p class="mt-6 text-center text-sm text-muted">
        Sudah punya akun?
        <a href="{{ route('login') }}" class="font-semibold text-ink underline decoration-line-strong decoration-2 underline-offset-4 hover:decoration-brand">Masuk di sini</a>
    </p>
@endsection
