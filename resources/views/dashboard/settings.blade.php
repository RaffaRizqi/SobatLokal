@extends('layouts.dashboard')

@section('title', 'Pengaturan toko — SobatLokal')
@section('page', 'Pengaturan toko')

@section('content')
    @php
        $selectedTheme = old('theme_preset', $profile->theme_preset);
        $selectedAccent = old('accent_color', $profile->accent_color);
    @endphp

    <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
            <p class="eyebrow">Pengaturan</p>
            <h1 class="mt-2 font-display text-3xl font-extrabold tracking-[-0.035em]">Atur toko &amp; tampilannya</h1>
            <p class="mt-2 max-w-xl text-sm text-muted">Data di sini dipakai di etalase, tombol WhatsApp, dan kartu QR. Isi yang perlu saja, sisanya bisa menyusul.</p>
        </div>
        <a href="{{ route('settings.qr') }}" class="btn btn-outline shrink-0">
            <x-icon name="qr" class="h-4 w-4" />
            Kartu QR
        </a>
    </div>

    @if ($errors->any())
        <div class="mt-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <x-icon name="alert" class="mt-0.5 h-4 w-4 shrink-0" />
            <div>
                <p class="font-semibold">Ada isian yang perlu diperiksa.</p>
                <ul class="mt-1 list-inside list-disc text-xs">
                    @foreach ($errors->all() as $error)
                        <li>{{ $error }}</li>
                    @endforeach
                </ul>
            </div>
        </div>
    @endif

    <form action="{{ route('settings.update') }}" method="POST" class="mt-7 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        @csrf
        @method('PUT')

        <div class="space-y-5">
            <div class="card p-5">
                <h2 class="font-display text-base font-bold">Profil usaha</h2>
                <p class="mt-0.5 text-xs text-muted">Nama ini yang muncul di direktori dan etalase.</p>

                <div class="mt-4 space-y-4">
                    <div>
                        <label for="shop_name" class="label">Nama usaha</label>
                        <input id="shop_name" name="shop_name" type="text" value="{{ old('shop_name', $profile->shop_name) }}" required maxlength="100" class="field @error('shop_name') field-error @enderror">
                        @error('shop_name')<p class="mt-1.5 text-xs font-medium text-red-600">{{ $message }}</p>@enderror
                    </div>

                    <div class="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label for="category" class="label">Kategori</label>
                            <select id="category" name="category" class="field @error('category') field-error @enderror">
                                @foreach (config('umkm.categories') as $key => $item)
                                    <option value="{{ $key }}" @selected(old('category', $profile->category) === $key)>{{ $item['label'] }}</option>
                                @endforeach
                            </select>
                        </div>
                        <div>
                            <label for="open_hours" class="label">Jam buka</label>
                            <input id="open_hours" name="open_hours" type="text" value="{{ old('open_hours', $profile->open_hours) }}" maxlength="100" class="field" placeholder="08.00 – 20.00">
                        </div>
                    </div>

                    <div>
                        <label for="description" class="label">Tentang usaha</label>
                        <textarea id="description" name="description" rows="3" maxlength="600" class="field resize-none @error('description') field-error @enderror" placeholder="Ceritakan singkat apa yang kamu jual dan apa yang membuatnya berbeda.">{{ old('description', $profile->description) }}</textarea>
                        <p class="hint">Maksimal 600 karakter. Kalimat sederhana lebih enak dibaca.</p>
                    </div>

                    <div>
                        <label for="address" class="label">Alamat</label>
                        <input id="address" name="address" type="text" value="{{ old('address', $profile->address) }}" maxlength="200" class="field" placeholder="Jl. Contoh No. 12, Kota Anda">
                    </div>
                </div>
            </div>

            <div class="card p-5">
                <h2 class="font-display text-base font-bold">Kontak &amp; pemesanan</h2>
                <p class="mt-0.5 text-xs text-muted">Pembeli akan diarahkan ke WhatsApp dengan pesan yang sudah terisi.</p>

                <div class="mt-4 space-y-4">
                    <div>
                        <label for="wa_number" class="label">Nomor WhatsApp</label>
                        <input id="wa_number" name="wa_number" type="tel" value="{{ old('wa_number', $profile->wa_number) }}" required maxlength="20" class="field @error('wa_number') field-error @enderror" placeholder="081234567890">
                        @error('wa_number')<p class="mt-1.5 text-xs font-medium text-red-600">{{ $message }}</p>@enderror
                        <p class="hint">Boleh diawali 08 atau 62. Nomor ini tidak ditampilkan mentah di etalase.</p>
                    </div>

                    <div>
                        <label for="external_order_url" class="label">Tautan pemesanan lain <span class="font-normal normal-case tracking-normal text-muted">(opsional)</span></label>
                        <input id="external_order_url" name="external_order_url" type="url" value="{{ old('external_order_url', $profile->external_order_url) }}" maxlength="255" class="field" placeholder="https://linktr.ee/namatoko">
                        <p class="hint">Misalnya tautan GoFood atau form pesanan. Kosongkan bila semua pesanan lewat WhatsApp.</p>
                    </div>
                </div>
            </div>

            <div class="card p-5">
                <h2 class="font-display text-base font-bold">Lokasi &amp; peta</h2>
                <p class="mt-0.5 text-xs text-muted">Koordinat dipakai untuk menghitung jarak pembeli dan tombol rute Maps.</p>

                <div class="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                        <label for="lat" class="label">Latitude</label>
                        <input id="lat" name="lat" type="text" inputmode="decimal" value="{{ old('lat', $profile->lat) }}" class="field tabular-nums" placeholder="-6.917500">
                    </div>
                    <div>
                        <label for="lng" class="label">Longitude</label>
                        <input id="lng" name="lng" type="text" inputmode="decimal" value="{{ old('lng', $profile->lng) }}" class="field tabular-nums" placeholder="107.619100">
                    </div>
                </div>

                <div x-data="{ busy: false, message: '' }" class="mt-3 flex flex-wrap items-center gap-3">
                    <button
                        type="button"
                        @click="
                            if (!navigator.geolocation) { message = 'Perangkat ini belum mendukung lokasi.'; return; }
                            busy = true; message = '';
                            navigator.geolocation.getCurrentPosition(
                                (position) => {
                                    document.getElementById('lat').value = position.coords.latitude.toFixed(6);
                                    document.getElementById('lng').value = position.coords.longitude.toFixed(6);
                                    busy = false; message = 'Koordinat terisi dari lokasi saat ini.';
                                },
                                () => { busy = false; message = 'Lokasi tidak bisa dibaca. Isi manual saja.'; },
                                { timeout: 8000 }
                            );
                        "
                        :disabled="busy"
                        class="btn btn-outline btn-sm disabled:opacity-60"
                    >
                        <x-icon name="map-pin" class="h-3.5 w-3.5 text-brand" />
                        <span x-text="busy ? 'Membaca lokasi…' : 'Gunakan lokasi saya'"></span>
                    </button>
                    <a href="https://www.google.com/maps" target="_blank" rel="noopener" class="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-ink">
                        Cari koordinat di Google Maps
                        <x-icon name="external" class="h-3 w-3" />
                    </a>
                    <span class="text-xs text-brand" x-show="message" x-text="message" x-cloak></span>
                </div>

                <div class="mt-4">
                    <label for="maps_embed_url" class="label">Tautan embed peta <span class="font-normal normal-case tracking-normal text-muted">(opsional)</span></label>
                    <input id="maps_embed_url" name="maps_embed_url" type="url" value="{{ old('maps_embed_url', $profile->maps_embed_url) }}" maxlength="500" class="field @error('maps_embed_url') field-error @enderror" placeholder="https://www.google.com/maps/embed?pb=...">
                    <p class="hint">Kosongkan saja bila ingin peta otomatis mengikuti koordinat di atas.</p>
                </div>
            </div>
        </div>

        <div class="space-y-5">
            <div id="tampilan" class="card scroll-mt-24 p-5" x-data="themePicker('{{ $selectedTheme }}')">
                <h2 class="font-display text-base font-bold">Tampilan etalase</h2>
                <p class="mt-0.5 text-xs text-muted">Pilih karakter yang paling cocok. Bisa diganti kapan saja.</p>

                <div class="mt-4 space-y-2.5">
                    @foreach (config('umkm.themes') as $key => $theme)
                        <label class="relative flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition" :class="selected === '{{ $key }}' ? 'border-ink bg-canvas' : 'border-line hover:border-ink/25'">
                            <input type="radio" name="theme_preset" value="{{ $key }}" x-model="selected" class="mt-0.5 h-4 w-4 border-line-strong text-brand focus:ring-brand/20" @checked($selectedTheme === $key)>
                            <span class="min-w-0 flex-1">
                                <span class="block text-sm font-semibold">{{ $theme['label'] }}</span>
                                <span class="mt-0.5 block text-xs leading-relaxed text-muted">{{ $theme['desc'] }}</span>
                                <span class="mt-2 flex gap-1.5">
                                    @foreach ($theme['swatch'] as $color)
                                        <span class="h-4 w-7 rounded border border-black/10" style="background: {{ $color }}"></span>
                                    @endforeach
                                </span>
                            </span>
                            <span class="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border" :class="selected === '{{ $key }}' ? 'border-ink bg-ink text-white' : 'border-line-strong text-transparent'">
                                <x-icon name="check" class="h-3 w-3" />
                            </span>
                        </label>
                    @endforeach
                </div>

                <div class="mt-5">
                    <label for="accent_color" class="label">Warna aksen</label>
                    <div class="flex flex-wrap items-center gap-2">
                        @foreach (config('umkm.accents') as $hex => $label)
                            <button type="button" class="h-8 w-8 rounded-full border-2 border-white shadow-sm ring-1 ring-line-strong" style="background: {{ $hex }}" title="{{ $label }}" onclick="document.getElementById('accent_color').value = '{{ $hex }}'; document.getElementById('accent-swatch').style.background = '{{ $hex }}';"></button>
                        @endforeach
                        <label class="ml-1 flex cursor-pointer items-center gap-2 rounded-lg border border-line px-2.5 py-1.5 text-xs text-muted">
                            <span id="accent-swatch" class="h-5 w-5 rounded-full ring-1 ring-black/10" style="background: {{ $selectedAccent }}"></span>
                            Pilih sendiri
                            <input id="accent_color" name="accent_color" type="color" value="{{ $selectedAccent }}" class="sr-only" onchange="document.getElementById('accent-swatch').style.background = this.value;">
                        </label>
                    </div>
                </div>

                <div class="mt-5 overflow-hidden rounded-xl border border-line">
                    <div class="flex items-center justify-between px-3.5 py-2.5" :class="selected === 'modern' ? 'bg-[#0F172A] text-white' : selected === 'hangat' ? 'bg-[#FFFBF5] text-[#111827]' : 'bg-white text-[#18181B]'">
                        <div>
                            <p class="text-[9px] uppercase tracking-[0.14em] opacity-60">Pratinjau</p>
                            <p class="mt-0.5 font-display text-sm font-bold">{{ $profile->shop_name }}</p>
                        </div>
                        <span class="rounded-full px-2 py-0.5 text-[9px] font-semibold" :class="selected === 'modern' ? 'bg-white/15' : 'bg-brand-soft text-brand'">Buka</span>
                    </div>
                    <div class="grid grid-cols-2 gap-2 p-3" :class="selected === 'hangat' ? 'bg-[#FFFBF5]' : selected === 'modern' ? 'bg-[#0F172A]' : 'bg-white'">
                        <div class="overflow-hidden rounded-lg" :class="selected === 'modern' ? 'bg-white/10' : 'border border-line bg-white'">
                            <div class="h-12" :class="selected === 'hangat' ? 'bg-[#FFD60A]/30' : selected === 'modern' ? 'bg-brand/40' : 'bg-[#FEF2F2]'"></div>
                            <div class="space-y-1 p-1.5">
                                <div class="h-1.5 w-3/4 rounded-full" :class="selected === 'modern' ? 'bg-white/30' : 'bg-line'"></div>
                                <div class="h-1.5 w-1/2 rounded-full" :class="selected === 'modern' ? 'bg-white/20' : 'bg-line'"></div>
                            </div>
                        </div>
                        <div class="overflow-hidden rounded-lg" :class="selected === 'modern' ? 'bg-white/10' : 'border border-line bg-white'">
                            <div class="h-12" :class="selected === 'hangat' ? 'bg-[#F97316]/25' : selected === 'modern' ? 'bg-[#FACC15]/30' : 'bg-[#FEF2F2]'"></div>
                            <div class="space-y-1 p-1.5">
                                <div class="h-1.5 w-2/3 rounded-full" :class="selected === 'modern' ? 'bg-white/30' : 'bg-line'"></div>
                                <div class="h-1.5 w-1/3 rounded-full" :class="selected === 'modern' ? 'bg-white/20' : 'bg-line'"></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="card p-5">
                <div class="flex items-start gap-3">
                    <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                        <x-icon name="info" class="h-4 w-4" />
                    </span>
                    <div>
                        <p class="text-sm font-semibold">Nama tautan tokomu</p>
                        <p class="mt-1 break-all text-xs leading-relaxed text-muted">sobatlokal.id/toko/{{ $profile->slug }}</p>
                        <a href="{{ route('storefront', $profile) }}" target="_blank" rel="noopener" class="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-ink hover:text-brand">
                            Buka etalase
                            <x-icon name="external" class="h-3 w-3" />
                        </a>
                    </div>
                </div>
            </div>

            <div class="sticky bottom-5 space-y-2">
                <button type="submit" class="btn btn-primary w-full shadow-lift">Simpan pengaturan</button>
                <p class="text-center text-[11px] text-muted">Perubahan langsung tampil setelah disimpan.</p>
            </div>
        </div>
    </form>
@endsection
