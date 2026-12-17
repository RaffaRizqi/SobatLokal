import { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowDown,
    ArrowUp,
    Check,
    ExternalLink,
    Eye,
    EyeOff,
    Info,
    KeyRound,
    MapPin,
    QrCode,
    Trash2,
    UserPlus,
    Users,
} from 'lucide-react';
import DashboardLayout from '../../Components/DashboardLayout';
import ImageDropzone from '../../Components/ImageDropzone';
import LeafletMap from '../../Components/LeafletMap';
import { rupiah } from '../../lib/format';

const DEFAULT_SECTION_ORDER = ['katalog', 'poster', 'ulasan', 'lokasi'];

const SECTION_LABELS = {
    katalog: 'Katalog Produk',
    poster: 'Galeri Poster',
    ulasan: 'Ulasan Pembeli',
    lokasi: 'Lokasi & Jam Buka',
};

const HERO_LAYOUTS = [
    { value: 'split', label: 'Split' },
    { value: 'centered', label: 'Centered' },
    { value: 'banner', label: 'Banner' },
];

const CATALOG_LAYOUTS = [
    { value: 'grid', label: 'Grid' },
    { value: 'list', label: 'List' },
];

function normalizeLayoutConfig(raw) {
    const cfg = raw && typeof raw === 'object' ? raw : {};
    const hero_layout = ['split', 'centered', 'banner'].includes(cfg.hero_layout)
        ? cfg.hero_layout
        : 'split';
    const catalog_layout = ['grid', 'list'].includes(cfg.catalog_layout)
        ? cfg.catalog_layout
        : 'grid';

    const seen = new Set();
    const section_order = [];
    if (Array.isArray(cfg.section_order)) {
        for (const key of cfg.section_order) {
            if (DEFAULT_SECTION_ORDER.includes(key) && !seen.has(key)) {
                seen.add(key);
                section_order.push(key);
            }
        }
    }
    for (const key of DEFAULT_SECTION_ORDER) {
        if (!seen.has(key)) {
            section_order.push(key);
        }
    }

    const hidden_sections = Array.isArray(cfg.hidden_sections)
        ? cfg.hidden_sections.filter((key) => DEFAULT_SECTION_ORDER.includes(key))
        : [];

    return {
        hero_layout,
        catalog_layout,
        section_order,
        hidden_sections,
        tagline: typeof cfg.tagline === 'string' ? cfg.tagline : '',
        cta_label: typeof cfg.cta_label === 'string' ? cfg.cta_label : '',
    };
}

export default function Settings({
    profile,
    categories = {},
    themes = {},
    accents = {},
    kasirAccounts = [],
}) {
    const [geoBusy, setGeoBusy] = useState(false);
    const [geoMessage, setGeoMessage] = useState('');

    const { data, setData, put, processing, errors } = useForm({
        shop_name: profile.shop_name ?? '',
        category: profile.category ?? Object.keys(categories)[0] ?? 'kuliner',
        open_hours: profile.open_hours ?? '',
        description: profile.description ?? '',
        address: profile.address ?? '',
        street_address: profile.street_address ?? '',
        district: profile.district ?? '',
        city: profile.city ?? '',
        province: profile.province ?? '',
        wa_number: profile.wa_number ?? '',
        external_order_url: profile.external_order_url ?? '',
        lat: profile.lat ?? '',
        lng: profile.lng ?? '',
        maps_embed_url: profile.maps_embed_url ?? '',
        theme_preset: profile.theme_preset ?? 'minimalis',
        accent_color: profile.accent_color ?? '#D92332',
        layout_config: normalizeLayoutConfig(profile.layout_config),
        logo: null,
        cover: null,
        qris_image: null,
        remove_logo: false,
        remove_cover: false,
        remove_qris: false,
    });

    const errorList = Object.values(errors).flat().filter(Boolean);

    const parsedLat = Number(data.lat);
    const parsedLng = Number(data.lng);
    const hasPickerCoords =
        data.lat !== '' &&
        data.lat !== null &&
        data.lat !== undefined &&
        data.lng !== '' &&
        data.lng !== null &&
        data.lng !== undefined &&
        Number.isFinite(parsedLat) &&
        Number.isFinite(parsedLng);
    const pickerCenter = hasPickerCoords ? { lat: parsedLat, lng: parsedLng } : null;

    const handleGeolocate = () => {
        if (!navigator.geolocation) {
            setGeoMessage('Perangkat ini belum mendukung lokasi.');
            return;
        }
        setGeoBusy(true);
        setGeoMessage('');
        navigator.geolocation.getCurrentPosition(
            (position) => {
                setData((prev) => ({
                    ...prev,
                    lat: position.coords.latitude.toFixed(6),
                    lng: position.coords.longitude.toFixed(6),
                }));
                setGeoBusy(false);
                setGeoMessage('Koordinat terisi dari lokasi saat ini.');
            },
            () => {
                setGeoBusy(false);
                setGeoMessage('Lokasi tidak bisa dibaca. Isi manual saja.');
            },
            { timeout: 8000 },
        );
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        put('/dashboard/pengaturan', {
            preserveScroll: true,
            forceFormData: Boolean(data.logo || data.cover || data.qris_image),
            onSuccess: () => {
                setData((prev) => ({
                    ...prev,
                    logo: null,
                    cover: null,
                    qris_image: null,
                    remove_logo: false,
                    remove_cover: false,
                    remove_qris: false,
                }));
            },
            onError: () => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            },
        });
    };

    const updateLayout = (updater) => {
        setData((prev) => ({
            ...prev,
            layout_config: {
                ...prev.layout_config,
                ...(typeof updater === 'function' ? updater(prev.layout_config) : updater),
            },
        }));
    };

    const moveSection = (index, direction) => {
        updateLayout((cfg) => {
            const nextOrder = [...cfg.section_order];
            const target = index + direction;
            if (target < 0 || target >= nextOrder.length) {
                return {};
            }
            [nextOrder[index], nextOrder[target]] = [nextOrder[target], nextOrder[index]];
            return { section_order: nextOrder };
        });
    };

    const toggleSectionVisibility = (key) => {
        updateLayout((cfg) => {
            const hidden = cfg.hidden_sections || [];
            const isHidden = hidden.includes(key);
            return {
                hidden_sections: isHidden
                    ? hidden.filter((item) => item !== key)
                    : [...hidden, key],
            };
        });
    };

    const selected = data.theme_preset;
    const layout = data.layout_config;

    return (
        <DashboardLayout pageTitle="Pengaturan toko" profile={profile}>
            <Head title="Pengaturan toko" />

            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="eyebrow">Pengaturan</p>
                    <h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.035em]">
                        Atur toko &amp; tampilannya
                    </h1>
                    <p className="mt-2 max-w-xl text-sm text-muted">
                        Data di sini dipakai di etalase, tombol WhatsApp, dan kartu QR. Isi yang
                        perlu saja, sisanya bisa menyusul.
                    </p>
                </div>
                <Link
                    href="/dashboard/pengaturan/kartu-qr"
                    className="btn btn-outline min-h-[44px] shrink-0 self-start sm:self-auto"
                >
                    <QrCode className="h-4 w-4" />
                    Kartu QR
                </Link>
            </div>

            {errorList.length > 0 ? (
                <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                        <p className="font-semibold">Ada isian yang perlu diperiksa.</p>
                        <ul className="mt-1 list-inside list-disc text-xs">
                            {errorList.map((err, idx) => (
                                <li key={idx}>{err}</li>
                            ))}
                        </ul>
                    </div>
                </div>
            ) : null}

            <form onSubmit={handleSubmit} className="mt-7 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                <div className="min-w-0 space-y-5">
                    <div className="card p-5">
                        <h2 className="font-display text-base font-bold">Profil usaha</h2>
                        <p className="mt-0.5 text-xs text-muted">
                            Nama ini yang muncul di direktori dan etalase.
                        </p>

                        <div className="mt-4 space-y-4">
                            <div>
                                <label htmlFor="shop_name" className="label">
                                    Nama usaha
                                </label>
                                <input
                                    id="shop_name"
                                    name="shop_name"
                                    type="text"
                                    required
                                    maxLength={100}
                                    value={data.shop_name}
                                    onChange={(e) => setData('shop_name', e.target.value)}
                                    className={`field ${errors.shop_name ? 'field-error' : ''}`}
                                />
                                {errors.shop_name ? (
                                    <p className="mt-1.5 text-xs font-medium text-red-600">
                                        {errors.shop_name}
                                    </p>
                                ) : null}
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label htmlFor="category" className="label">
                                        Kategori
                                    </label>
                                    <select
                                        id="category"
                                        name="category"
                                        value={data.category}
                                        onChange={(e) => setData('category', e.target.value)}
                                        className={`field ${errors.category ? 'field-error' : ''}`}
                                    >
                                        {Object.entries(categories).map(([key, item]) => (
                                            <option key={key} value={key}>
                                                {item.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="open_hours" className="label">
                                        Jam buka
                                    </label>
                                    <input
                                        id="open_hours"
                                        name="open_hours"
                                        type="text"
                                        maxLength={100}
                                        value={data.open_hours}
                                        onChange={(e) => setData('open_hours', e.target.value)}
                                        className={`field ${errors.open_hours ? 'field-error' : ''}`}
                                        placeholder="08.00 – 20.00"
                                    />
                                    {errors.open_hours ? (
                                        <p className="mt-1.5 text-xs font-medium text-red-600">
                                            {errors.open_hours}
                                        </p>
                                    ) : null}
                                </div>
                            </div>

                            <div>
                                <label htmlFor="description" className="label">
                                    Tentang usaha
                                </label>
                                <textarea
                                    id="description"
                                    name="description"
                                    rows={3}
                                    maxLength={600}
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                    className={`field resize-none ${
                                        errors.description ? 'field-error' : ''
                                    }`}
                                    placeholder="Ceritakan singkat apa yang kamu jual dan apa yang membuatnya berbeda."
                                />
                                {errors.description ? (
                                    <p className="mt-1.5 text-xs font-medium text-red-600">
                                        {errors.description}
                                    </p>
                                ) : null}
                                <p className="hint">
                                    Maksimal 600 karakter. Kalimat sederhana lebih enak dibaca.
                                </p>
                            </div>

                            <div>
                                <label htmlFor="address" className="label">
                                    Alamat
                                </label>
                                <input
                                    id="address"
                                    name="address"
                                    type="text"
                                    maxLength={255}
                                    value={data.address}
                                    onChange={(e) => setData('address', e.target.value)}
                                    className="field"
                                    placeholder="Jl. Contoh No. 12, Kota Anda"
                                />
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label htmlFor="city" className="label">
                                        Kota / Kabupaten
                                    </label>
                                    <input
                                        id="city"
                                        name="city"
                                        type="text"
                                        maxLength={80}
                                        value={data.city}
                                        onChange={(e) => setData('city', e.target.value)}
                                        className={`field ${errors.city ? 'field-error' : ''}`}
                                        placeholder="Bandung"
                                    />
                                    {errors.city ? (
                                        <p className="mt-1.5 text-xs font-medium text-red-600">
                                            {errors.city}
                                        </p>
                                    ) : null}
                                </div>
                                <div>
                                    <label htmlFor="province" className="label">
                                        Provinsi
                                    </label>
                                    <input
                                        id="province"
                                        name="province"
                                        type="text"
                                        maxLength={80}
                                        value={data.province}
                                        onChange={(e) => setData('province', e.target.value)}
                                        className={`field ${errors.province ? 'field-error' : ''}`}
                                        placeholder="Jawa Barat"
                                    />
                                    {errors.province ? (
                                        <p className="mt-1.5 text-xs font-medium text-red-600">
                                            {errors.province}
                                        </p>
                                    ) : null}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="card p-5">
                        <h2 className="font-display text-base font-bold">Kontak &amp; pemesanan</h2>
                        <p className="mt-0.5 text-xs text-muted">
                            Pembeli akan diarahkan ke WhatsApp dengan pesan yang sudah terisi.
                        </p>

                        <div className="mt-4 space-y-4">
                            <div>
                                <label htmlFor="wa_number" className="label">
                                    Nomor WhatsApp
                                </label>
                                <input
                                    id="wa_number"
                                    name="wa_number"
                                    type="tel"
                                    required
                                    maxLength={20}
                                    value={data.wa_number}
                                    onChange={(e) => setData('wa_number', e.target.value)}
                                    className={`field ${errors.wa_number ? 'field-error' : ''}`}
                                    placeholder="081234567890"
                                />
                                {errors.wa_number ? (
                                    <p className="mt-1.5 text-xs font-medium text-red-600">
                                        {errors.wa_number}
                                    </p>
                                ) : null}
                                <p className="hint">
                                    Boleh diawali 08 atau 62. Nomor ini tidak ditampilkan mentah di
                                    etalase.
                                </p>
                            </div>

                            <div>
                                <label htmlFor="external_order_url" className="label">
                                    Tautan pemesanan lain{' '}
                                    <span className="font-normal normal-case tracking-normal text-muted">
                                        (opsional)
                                    </span>
                                </label>
                                <input
                                    id="external_order_url"
                                    name="external_order_url"
                                    type="url"
                                    maxLength={255}
                                    value={data.external_order_url}
                                    onChange={(e) => setData('external_order_url', e.target.value)}
                                    placeholder="https://linktr.ee/namatoko"
                                    className={`field ${
                                        errors.external_order_url ? 'field-error' : ''
                                    }`}
                                />
                                {errors.external_order_url ? (
                                    <p className="mt-1.5 text-xs font-medium text-red-600">
                                        {errors.external_order_url}
                                    </p>
                                ) : null}
                                <p className="hint">
                                    Misalnya tautan GoFood atau form pesanan. Kosongkan bila semua
                                    pesanan lewat WhatsApp.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="card p-5">
                        <h2 className="font-display text-base font-bold">Logo &amp; sampul toko</h2>
                        <p className="mt-0.5 text-xs text-muted">
                            Logo tampil di etalase dan menu dashboard. Sampul menjadi gambar utama
                            kartu direktori.
                        </p>

                        <div className="mt-4 space-y-4">
                            <ImageDropzone
                                id="logo"
                                label="Logo toko"
                                description="Gunakan gambar persegi agar tidak terpotong."
                                aspect="square"
                                initials={profile.shop_initials}
                                currentUrl={data.remove_logo ? null : profile.logo_url}
                                file={data.logo}
                                error={errors.logo}
                                removeRequested={data.remove_logo}
                                onSelect={(file) => {
                                    setData((prev) => ({
                                        ...prev,
                                        logo: file,
                                        remove_logo: false,
                                    }));
                                }}
                                onRemove={() => {
                                    setData((prev) => ({
                                        ...prev,
                                        logo: null,
                                        remove_logo: Boolean(profile.logo_url),
                                    }));
                                }}
                            />

                            <ImageDropzone
                                id="cover"
                                label="Sampul toko"
                                description="Rasio 16:9, tampil sebagai gambar utama di kartu direktori dan header etalase."
                                aspect="wide"
                                currentUrl={data.remove_cover ? null : profile.cover_url}
                                file={data.cover}
                                error={errors.cover}
                                removeRequested={data.remove_cover}
                                onSelect={(file) => {
                                    setData((prev) => ({
                                        ...prev,
                                        cover: file,
                                        remove_cover: false,
                                    }));
                                }}
                                onRemove={() => {
                                    setData((prev) => ({
                                        ...prev,
                                        cover: null,
                                        remove_cover: Boolean(profile.cover_url),
                                    }));
                                }}
                            />

                            <ImageDropzone
                                id="qris_image"
                                label="Gambar QRIS (untuk kasir)"
                                description="Opsional. Ditampilkan di layar pembayaran kasir agar pembeli bisa memindai."
                                aspect="square"
                                currentUrl={data.remove_qris ? null : profile.qris_url}
                                file={data.qris_image}
                                error={errors.qris_image}
                                removeRequested={data.remove_qris}
                                onSelect={(file) => {
                                    setData((prev) => ({
                                        ...prev,
                                        qris_image: file,
                                        remove_qris: false,
                                    }));
                                }}
                                onRemove={() => {
                                    setData((prev) => ({
                                        ...prev,
                                        qris_image: null,
                                        remove_qris: Boolean(profile.qris_url),
                                    }));
                                }}
                            />
                        </div>

                        {processing ? (
                            <div
                                className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-line"
                                role="status"
                                aria-label="Menyimpan pengaturan"
                            >
                                <div className="h-full w-1/2 animate-pulse rounded-full bg-brand" />
                            </div>
                        ) : null}
                    </div>

                    <div className="card p-5">
                        <h2 className="font-display text-base font-bold">Lokasi &amp; peta</h2>
                        <p className="mt-0.5 text-xs text-muted">
                            Koordinat dipakai untuk menghitung jarak pembeli dan tombol rute Maps.
                        </p>

                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="lat" className="label">
                                    Latitude
                                </label>
                                <input
                                    id="lat"
                                    name="lat"
                                    type="text"
                                    inputMode="decimal"
                                    value={data.lat}
                                    onChange={(e) => setData('lat', e.target.value)}
                                    className={`field tabular-nums ${errors.lat ? 'field-error' : ''}`}
                                    placeholder="-6.917500"
                                />
                                {errors.lat ? (
                                    <p className="mt-1.5 text-xs font-medium text-red-600">
                                        {errors.lat}
                                    </p>
                                ) : null}
                            </div>
                            <div>
                                <label htmlFor="lng" className="label">
                                    Longitude
                                </label>
                                <input
                                    id="lng"
                                    name="lng"
                                    type="text"
                                    inputMode="decimal"
                                    value={data.lng}
                                    onChange={(e) => setData('lng', e.target.value)}
                                    className={`field tabular-nums ${errors.lng ? 'field-error' : ''}`}
                                    placeholder="107.619100"
                                />
                                {errors.lng ? (
                                    <p className="mt-1.5 text-xs font-medium text-red-600">
                                        {errors.lng}
                                    </p>
                                ) : null}
                            </div>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-2.5">
                            <button
                                type="button"
                                onClick={handleGeolocate}
                                disabled={geoBusy}
                                className="btn btn-outline btn-sm min-h-[44px] disabled:opacity-60"
                            >
                                <MapPin className="h-3.5 w-3.5 text-brand" />
                                <span>{geoBusy ? 'Membaca lokasi…' : 'Gunakan lokasi saya'}</span>
                            </button>
                            <a
                                href="https://www.google.com/maps"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[44px] items-center gap-1.5 px-1 text-xs font-medium text-muted hover:text-ink"
                            >
                                Cari koordinat di Google Maps
                                <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                            {geoMessage ? (
                                <span className="text-xs text-brand">{geoMessage}</span>
                            ) : null}
                        </div>

                        <div className="mt-4">
                            <label htmlFor="maps_embed_url" className="label">
                                Tautan embed peta{' '}
                                <span className="font-normal normal-case tracking-normal text-muted">
                                    (opsional)
                                </span>
                            </label>
                            <input
                                id="maps_embed_url"
                                name="maps_embed_url"
                                type="url"
                                maxLength={500}
                                value={data.maps_embed_url}
                                onChange={(e) => setData('maps_embed_url', e.target.value)}
                                className={`field ${errors.maps_embed_url ? 'field-error' : ''}`}
                                placeholder="https://www.google.com/maps/embed?pb=..."
                            />
                            {errors.maps_embed_url ? (
                                <p className="mt-1.5 text-xs font-medium text-red-600">
                                    {errors.maps_embed_url}
                                </p>
                            ) : null}
                            <p className="hint">
                                Kosongkan saja bila ingin peta otomatis mengikuti koordinat di atas.
                            </p>
                        </div>

                        <div className="mt-4">
                            <p className="label">Pilih titik lokasi di peta</p>
                            <div className="overflow-hidden rounded-xl border border-line">
                                <LeafletMap
                                    center={pickerCenter}
                                    zoom={hasPickerCoords ? 15 : 5}
                                    selectable
                                    onPick={({ lat: pickedLat, lng: pickedLng }) => {
                                        setData((prev) => ({
                                            ...prev,
                                            lat: Number(pickedLat).toFixed(6),
                                            lng: Number(pickedLng).toFixed(6),
                                        }));
                                        setGeoMessage('Koordinat diperbarui dari peta.');
                                    }}
                                    aspectClassName="aspect-[16/10] md:aspect-[16/9]"
                                />
                            </div>
                            <p className="hint">
                                Klik di peta atau geser pin merah untuk mengatur koordinat toko
                                secara langsung, lalu simpan untuk memperbarui peta di etalase.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="min-w-0 space-y-5">
                    <div id="tampilan" className="card scroll-mt-24 p-5">
                        <h2 className="font-display text-base font-bold">Tampilan etalase</h2>
                        <p className="mt-0.5 text-xs text-muted">
                            Atur tema, warna aksen, tata letak hero, hingga urutan bagian etalase.
                        </p>

                        {/* 1. Template Landing Page */}
                        <div className="mt-4">
                            <p className="label">Template Landing Page</p>
                            <div className="mt-1.5 space-y-2.5">
                                {Object.entries(themes).map(([key, theme]) => {
                                    const isSelected = selected === key;
                                    return (
                                        <label
                                            key={key}
                                            className={`relative flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                                                isSelected
                                                    ? 'border-ink bg-canvas'
                                                    : 'border-line hover:border-ink/25'
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name="theme_preset"
                                                value={key}
                                                checked={isSelected}
                                                onChange={() => setData('theme_preset', key)}
                                                className="mt-0.5 h-4 w-4 border-line-strong text-brand focus:ring-brand/20"
                                            />
                                            <span className="min-w-0 flex-1">
                                                <span className="block text-sm font-semibold">
                                                    {theme.label}
                                                </span>
                                                <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                                                    {theme.desc}
                                                </span>
                                                <span className="mt-2 flex gap-1.5">
                                                    {(theme.swatch || []).map((color) => (
                                                        <span
                                                            key={color}
                                                            className="h-4 w-7 rounded border border-black/10"
                                                            style={{ background: color }}
                                                        />
                                                    ))}
                                                </span>
                                            </span>
                                            <span
                                                className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                                                    isSelected
                                                        ? 'border-ink bg-ink text-white'
                                                        : 'border-line-strong text-transparent'
                                                }`}
                                            >
                                                <Check className="h-3 w-3" />
                                            </span>
                                        </label>
                                    );
                                })}
                            </div>
                        </div>

                        {/* 2. Warna Aksen */}
                        <div className="mt-5">
                            <label htmlFor="accent_color" className="label">
                                Warna Aksen
                            </label>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                {Object.entries(accents).map(([hex, label]) => (
                                    <button
                                        key={hex}
                                        type="button"
                                        onClick={() => setData('accent_color', hex)}
                                        className={`h-11 w-11 rounded-full border-2 border-white shadow-sm ring-1 transition ${
                                            data.accent_color.toUpperCase() === hex.toUpperCase()
                                                ? 'scale-105 ring-2 ring-ink'
                                                : 'ring-line-strong hover:scale-105'
                                        }`}
                                        style={{ background: hex }}
                                        title={label}
                                        aria-label={`Pilih warna ${label}`}
                                    />
                                ))}
                                <label className="ml-1 flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-medium text-ink transition hover:border-ink/30">
                                    <span
                                        className="h-5 w-5 shrink-0 rounded-full ring-1 ring-black/15"
                                        style={{ background: data.accent_color }}
                                    />
                                    <span>Pilih sendiri</span>
                                    <span className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[11px] font-semibold uppercase text-muted">
                                        {data.accent_color}
                                    </span>
                                    <input
                                        id="accent_color"
                                        name="accent_color"
                                        type="color"
                                        value={data.accent_color}
                                        onChange={(e) => setData('accent_color', e.target.value)}
                                        className="sr-only"
                                    />
                                </label>
                            </div>
                        </div>

                        {/* 3. Gaya Hero & Tampilan Katalog */}
                        <div className="mt-5 grid gap-4 sm:grid-cols-2">
                            <div>
                                <p className="label">Gaya Hero</p>
                                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                                    {HERO_LAYOUTS.map((opt) => {
                                        const active = layout.hero_layout === opt.value;
                                        return (
                                            <button
                                                key={opt.value}
                                                type="button"
                                                onClick={() =>
                                                    updateLayout({ hero_layout: opt.value })
                                                }
                                                aria-pressed={active}
                                                className={`min-h-[44px] rounded-xl border px-2.5 text-xs font-semibold transition ${
                                                    active
                                                        ? 'border-ink bg-ink text-white'
                                                        : 'border-line bg-white text-ink hover:border-ink/30'
                                                }`}
                                            >
                                                {opt.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div>
                                <p className="label">Tampilan Katalog</p>
                                <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                                    {CATALOG_LAYOUTS.map((opt) => {
                                        const active = layout.catalog_layout === opt.value;
                                        return (
                                            <button
                                                key={opt.value}
                                                type="button"
                                                onClick={() =>
                                                    updateLayout({ catalog_layout: opt.value })
                                                }
                                                aria-pressed={active}
                                                className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition ${
                                                    active
                                                        ? 'border-ink bg-ink text-white'
                                                        : 'border-line bg-white text-ink hover:border-ink/30'
                                                }`}
                                            >
                                                {opt.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* 4. Tagline Hero & Teks Tombol Utama */}
                        <div className="mt-5 space-y-3.5">
                            <div>
                                <div className="flex items-center justify-between">
                                    <label htmlFor="layout_tagline" className="label">
                                        Tagline Hero
                                    </label>
                                    <span className="text-[11px] tabular-nums text-muted">
                                        {layout.tagline.length}/120
                                    </span>
                                </div>
                                <input
                                    id="layout_tagline"
                                    type="text"
                                    maxLength={120}
                                    value={layout.tagline}
                                    onChange={(e) => updateLayout({ tagline: e.target.value })}
                                    className={`field ${
                                        errors['layout_config.tagline'] ? 'field-error' : ''
                                    }`}
                                    placeholder="Contoh: Kopi seduh manual & camilan hangat tiap hari"
                                />
                                {errors['layout_config.tagline'] ? (
                                    <p className="mt-1.5 text-xs font-medium text-red-600">
                                        {errors['layout_config.tagline']}
                                    </p>
                                ) : null}
                            </div>

                            <div>
                                <div className="flex items-center justify-between">
                                    <label htmlFor="layout_cta_label" className="label">
                                        Teks Tombol Utama
                                    </label>
                                    <span className="text-[11px] tabular-nums text-muted">
                                        {layout.cta_label.length}/40
                                    </span>
                                </div>
                                <input
                                    id="layout_cta_label"
                                    type="text"
                                    maxLength={40}
                                    value={layout.cta_label}
                                    onChange={(e) => updateLayout({ cta_label: e.target.value })}
                                    className={`field ${
                                        errors['layout_config.cta_label'] ? 'field-error' : ''
                                    }`}
                                    placeholder="Pesan via WhatsApp"
                                />
                                {errors['layout_config.cta_label'] ? (
                                    <p className="mt-1.5 text-xs font-medium text-red-600">
                                        {errors['layout_config.cta_label']}
                                    </p>
                                ) : (
                                    <p className="hint">
                                        Kosongkan untuk pakai teks bawaan: Pesan via WhatsApp.
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* 5. Urutan & Visibilitas Bagian */}
                        <div className="mt-5">
                            <p className="label">Urutan &amp; Visibilitas Bagian</p>
                            <p className="mt-0.5 text-xs text-muted">
                                Atur urutan tampil di etalase atau sembunyikan bagian yang belum
                                diperlukan.
                            </p>
                            <div className="mt-2.5 space-y-2">
                                {layout.section_order.map((sectionKey, idx) => {
                                    const isHidden = (layout.hidden_sections || []).includes(
                                        sectionKey,
                                    );
                                    const label = SECTION_LABELS[sectionKey] || sectionKey;
                                    return (
                                        <div
                                            key={sectionKey}
                                            className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-1.5 transition ${
                                                isHidden
                                                    ? 'border-line bg-canvas/70 opacity-65'
                                                    : 'border-line bg-white'
                                            }`}
                                        >
                                            <div className="flex min-w-0 items-center gap-2.5">
                                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-canvas text-[11px] font-bold tabular-nums text-muted">
                                                    {idx + 1}
                                                </span>
                                                <div className="min-w-0">
                                                    <p
                                                        className={`truncate text-xs font-semibold ${
                                                            isHidden
                                                                ? 'line-through text-muted'
                                                                : 'text-ink'
                                                        }`}
                                                    >
                                                        {label}
                                                    </p>
                                                    {isHidden ? (
                                                        <p className="text-[10px] text-muted">
                                                            Disembunyikan
                                                        </p>
                                                    ) : null}
                                                </div>
                                            </div>

                                            <div className="flex shrink-0 items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => moveSection(idx, -1)}
                                                    disabled={idx === 0}
                                                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-muted transition hover:bg-canvas hover:text-ink disabled:pointer-events-none disabled:opacity-30"
                                                    aria-label={`Naikkan ${label}`}
                                                    title="Naikkan"
                                                >
                                                    <ArrowUp className="h-4 w-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => moveSection(idx, 1)}
                                                    disabled={
                                                        idx === layout.section_order.length - 1
                                                    }
                                                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-muted transition hover:bg-canvas hover:text-ink disabled:pointer-events-none disabled:opacity-30"
                                                    aria-label={`Turunkan ${label}`}
                                                    title="Turunkan"
                                                >
                                                    <ArrowDown className="h-4 w-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        toggleSectionVisibility(sectionKey)
                                                    }
                                                    aria-pressed={!isHidden}
                                                    className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg transition ${
                                                        isHidden
                                                            ? 'text-muted hover:bg-canvas hover:text-ink'
                                                            : 'text-ink hover:bg-canvas'
                                                    }`}
                                                    aria-label={
                                                        isHidden
                                                            ? `Tampilkan ${label}`
                                                            : `Sembunyikan ${label}`
                                                    }
                                                    title={isHidden ? 'Tampilkan' : 'Sembunyikan'}
                                                >
                                                    {isHidden ? (
                                                        <EyeOff className="h-4 w-4" />
                                                    ) : (
                                                        <Eye className="h-4 w-4" />
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* 6. Live Preview Card */}
                        <div className="mt-5 overflow-hidden rounded-xl border border-line">
                            <div
                                className={`px-3.5 py-3 transition-colors ${
                                    selected === 'modern'
                                        ? 'bg-[#0F172A] text-white'
                                        : selected === 'hangat'
                                          ? 'bg-[#FFFBF5] text-[#111827]'
                                          : selected === 'editorial'
                                            ? 'bg-[#FAF9F6] text-[#18181B]'
                                            : 'bg-white text-[#18181B]'
                                }`}
                                style={
                                    layout.hero_layout === 'banner'
                                        ? {
                                              background:
                                                  selected === 'modern'
                                                      ? '#0F172A'
                                                      : data.accent_color,
                                              color: '#FFFFFF',
                                          }
                                        : undefined
                                }
                            >
                                {layout.hero_layout === 'centered' ? (
                                    <div className="text-center">
                                        <span className="inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-semibold text-emerald-700">
                                            Buka
                                        </span>
                                        <p className="mt-1.5 font-display text-sm font-bold">
                                            {data.shop_name || profile.shop_name}
                                        </p>
                                        <p className="mx-auto mt-0.5 max-w-[220px] truncate text-[11px] opacity-75">
                                            {layout.tagline ||
                                                data.description ||
                                                'Etalase UMKM terpercaya'}
                                        </p>
                                        <span
                                            className="mt-2 inline-block rounded-full px-2.5 py-1 text-[10px] font-semibold text-white"
                                            style={{ background: data.accent_color }}
                                        >
                                            {layout.cta_label || 'Pesan via WhatsApp'}
                                        </span>
                                    </div>
                                ) : layout.hero_layout === 'banner' ? (
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="text-[9px] uppercase tracking-[0.14em] opacity-75">
                                                Pratinjau · Banner
                                            </p>
                                            <p className="mt-0.5 truncate font-display text-sm font-bold">
                                                {data.shop_name || profile.shop_name}
                                            </p>
                                            <p className="mt-0.5 truncate text-[11px] opacity-85">
                                                {layout.tagline ||
                                                    data.description ||
                                                    'Etalase UMKM terpercaya'}
                                            </p>
                                        </div>
                                        <span className="shrink-0 rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-semibold text-white">
                                            {layout.cta_label || 'Pesan via WhatsApp'}
                                        </span>
                                    </div>
                                ) : (
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-1.5">
                                                <p className="text-[9px] uppercase tracking-[0.14em] opacity-60">
                                                    Pratinjau
                                                </p>
                                                <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[8px] font-semibold text-emerald-700">
                                                    Buka
                                                </span>
                                            </div>
                                            <p className="mt-0.5 truncate font-display text-sm font-bold">
                                                {data.shop_name || profile.shop_name}
                                            </p>
                                            <p className="mt-0.5 truncate text-[11px] opacity-75">
                                                {layout.tagline ||
                                                    data.description ||
                                                    'Etalase UMKM terpercaya'}
                                            </p>
                                            <span
                                                className="mt-2 inline-block rounded-full px-2.5 py-0.5 text-[9px] font-semibold text-white"
                                                style={{ background: data.accent_color }}
                                            >
                                                {layout.cta_label || 'Pesan via WhatsApp'}
                                            </span>
                                        </div>
                                        <div
                                            className="h-14 w-14 shrink-0 rounded-lg border border-black/10"
                                            style={{
                                                background: `${data.accent_color}22`,
                                            }}
                                        />
                                    </div>
                                )}
                            </div>

                            <div
                                className={`p-3 ${
                                    selected === 'hangat'
                                        ? 'bg-[#FFFBF5]'
                                        : selected === 'modern'
                                          ? 'bg-[#0F172A]'
                                          : selected === 'editorial'
                                            ? 'bg-[#FAF9F6]'
                                            : 'bg-white'
                                }`}
                            >
                                <div
                                    className={
                                        layout.catalog_layout === 'list'
                                            ? 'space-y-2'
                                            : 'grid grid-cols-2 gap-2'
                                    }
                                >
                                    {[0, 1].map((item) => (
                                        <div
                                            key={item}
                                            className={`overflow-hidden rounded-lg ${
                                                selected === 'modern'
                                                    ? 'bg-white/10'
                                                    : 'border border-line bg-white'
                                            } ${
                                                layout.catalog_layout === 'list'
                                                    ? 'flex items-center gap-2 p-1.5'
                                                    : ''
                                            }`}
                                        >
                                            <div
                                                className={
                                                    layout.catalog_layout === 'list'
                                                        ? 'h-9 w-9 shrink-0 rounded-md'
                                                        : 'h-11 w-full'
                                                }
                                                style={{
                                                    background:
                                                        item === 0
                                                            ? `${data.accent_color}33`
                                                            : `${data.accent_color}1F`,
                                                }}
                                            />
                                            <div
                                                className={`min-w-0 flex-1 space-y-1 ${
                                                    layout.catalog_layout === 'list' ? '' : 'p-1.5'
                                                }`}
                                            >
                                                <div
                                                    className={`h-1.5 w-3/4 rounded-full ${
                                                        selected === 'modern'
                                                            ? 'bg-white/30'
                                                            : 'bg-line'
                                                    }`}
                                                />
                                                <div
                                                    className={`h-1.5 w-1/2 rounded-full ${
                                                        selected === 'modern'
                                                            ? 'bg-white/20'
                                                            : 'bg-line'
                                                    }`}
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="card p-5">
                        <div className="flex items-start gap-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                                <Info className="h-4 w-4" />
                            </span>
                            <div>
                                <p className="text-sm font-semibold">Nama tautan tokomu</p>
                                <p className="mt-1 break-all text-xs leading-relaxed text-muted">
                                    sobatlokal.id/toko/{profile.slug}
                                </p>
                                {profile.storefront_url ? (
                                    <a
                                        href={profile.storefront_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="mt-1 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-ink hover:text-brand"
                                    >
                                        Buka etalase
                                        <ExternalLink className="h-3.5 w-3.5" />
                                    </a>
                                ) : null}
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2 pt-2">
                        <button
                            type="submit"
                            disabled={processing}
                            className="btn btn-primary w-full shadow-lift"
                        >
                            {processing ? 'Menyimpan…' : 'Simpan pengaturan'}
                        </button>
                        <p className="text-center text-[11px] text-muted">
                            Perubahan langsung tampil setelah disimpan.
                        </p>
                    </div>
                </div>
            </form>

            <KasirAccountsCard kasirAccounts={kasirAccounts} />
        </DashboardLayout>
    );
}

function formatKasirLastSale(value) {
    if (!value) return 'Belum ada transaksi';
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return 'Belum ada transaksi';
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
    }).format(parsed);
}

function KasirAccountRow({ account, onDelete }) {
    const [editingPassword, setEditingPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const { data, setData, patch, processing, errors, reset, clearErrors } = useForm({
        password: '',
    });

    const salesCount = Number(account.sales_count ?? 0);
    const salesTotal = Number(account.sales_sum_total ?? 0);

    const handleToggle = () => {
        if (editingPassword) {
            setEditingPassword(false);
            reset();
            clearErrors();
        } else {
            setEditingPassword(true);
        }
    };

    const handlePasswordSubmit = (e) => {
        e.preventDefault();
        patch(`/dashboard/kasir-akun/${account.id}/password`, {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setEditingPassword(false);
                setShowNewPassword(false);
            },
        });
    };

    return (
        <li className="px-4 py-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{account.name}</p>
                    <p className="truncate text-xs text-muted">{account.email}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-soft">
                        <span className="font-semibold tabular-nums">
                            {salesCount.toLocaleString('id-ID')} transaksi
                        </span>
                        <span className="text-line-strong" aria-hidden="true">
                            ·
                        </span>
                        <span className="font-semibold tabular-nums text-ink">
                            {rupiah(salesTotal)}
                        </span>
                        <span className="text-line-strong" aria-hidden="true">
                            ·
                        </span>
                        <span className="text-muted">
                            Terakhir: {formatKasirLastSale(account.last_sale_at)}
                        </span>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                    <button
                        type="button"
                        onClick={handleToggle}
                        className="inline-flex h-11 min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-line px-3.5 text-xs font-semibold text-ink-soft transition-colors hover:border-ink/30 hover:bg-canvas hover:text-ink active:scale-[0.98] sm:flex-initial"
                        aria-expanded={editingPassword}
                        aria-label={`Ganti sandi kasir ${account.name}`}
                    >
                        <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{editingPassword ? 'Batal' : 'Ganti sandi'}</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => onDelete(account)}
                        className="inline-flex h-11 min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg border border-line px-3.5 text-xs font-semibold text-muted transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 active:scale-[0.98]"
                        aria-label={`Hapus akun kasir ${account.name}`}
                    >
                        <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Hapus</span>
                    </button>
                </div>
            </div>

            {editingPassword ? (
                <form
                    onSubmit={handlePasswordSubmit}
                    className="mt-3 flex flex-col gap-2 border-t border-line pt-3 sm:flex-row sm:items-start"
                >
                    <div className="min-w-0 flex-1">
                        <label htmlFor={`kasir_new_password_${account.id}`} className="sr-only">
                            Kata sandi baru untuk {account.name}
                        </label>
                        <div className="relative">
                            <input
                                id={`kasir_new_password_${account.id}`}
                                name="password"
                                type={showNewPassword ? 'text' : 'password'}
                                required
                                minLength={8}
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                className={`field h-11 min-h-11 pr-11 ${
                                    errors.password ? 'field-error' : ''
                                }`}
                                placeholder="Kata sandi baru (min. 8 karakter)"
                            />
                            <button
                                type="button"
                                onClick={() => setShowNewPassword((prev) => !prev)}
                                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted hover:text-ink"
                                aria-label={
                                    showNewPassword
                                        ? 'Sembunyikan kata sandi baru'
                                        : 'Tampilkan kata sandi baru'
                                }
                            >
                                {showNewPassword ? (
                                    <EyeOff className="h-4 w-4" />
                                ) : (
                                    <Eye className="h-4 w-4" />
                                )}
                            </button>
                        </div>
                        {errors.password ? (
                            <p className="mt-1 text-xs font-medium text-red-600">
                                {errors.password}
                            </p>
                        ) : null}
                    </div>
                    <button
                        type="submit"
                        disabled={processing}
                        className="btn btn-primary h-11 min-h-11 shrink-0 px-4"
                    >
                        {processing ? 'Menyimpan…' : 'Simpan sandi'}
                    </button>
                </form>
            ) : null}
        </li>
    );
}

function KasirAccountsCard({ kasirAccounts = [] }) {
    const [showPassword, setShowPassword] = useState(false);
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        password: '',
    });

    const handleAddKasir = (e) => {
        e.preventDefault();
        post('/dashboard/kasir-akun', {
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    const handleDeleteKasir = (account) => {
        if (window.confirm(`Hapus akun kasir ${account.name} (${account.email})?`)) {
            router.delete(`/dashboard/kasir-akun/${account.id}`, {
                preserveScroll: true,
            });
        }
    };

    return (
        <section id="akun-kasir" className="card mt-6 scroll-mt-24 p-5" aria-label="Akun Kasir Toko">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                        <Users className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                        <h2 className="font-display text-base font-bold text-ink">
                            Akun Kasir Toko
                        </h2>
                        <p className="mt-0.5 text-xs text-muted">
                            Tambahkan akun khusus kasir agar pegawai bisa mencatat penjualan di{' '}
                            <Link href="/kasir" className="font-semibold text-brand hover:underline">
                                /kasir
                            </Link>{' '}
                            tanpa mengakses pengaturan tokomu.
                        </p>
                    </div>
                </div>
                <span className="rounded-full border border-line bg-canvas px-3 py-1 text-[11px] font-semibold tabular-nums text-muted">
                    {kasirAccounts.length} akun
                </span>
            </div>

            <div className="mt-5 grid gap-6 lg:grid-cols-2">
                <form onSubmit={handleAddKasir} className="space-y-3.5">
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                        Tambah akun kasir baru
                    </p>

                    <div>
                        <label htmlFor="kasir_name" className="label">
                            Nama kasir
                        </label>
                        <input
                            id="kasir_name"
                            name="name"
                            type="text"
                            required
                            maxLength={100}
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            className={`field h-11 min-h-11 ${errors.name ? 'field-error' : ''}`}
                            placeholder="Contoh: Budi Kasir"
                        />
                        {errors.name ? (
                            <p className="mt-1 text-xs font-medium text-red-600">{errors.name}</p>
                        ) : null}
                    </div>

                    <div>
                        <label htmlFor="kasir_email" className="label">
                            Email kasir
                        </label>
                        <input
                            id="kasir_email"
                            name="email"
                            type="email"
                            required
                            maxLength={120}
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            className={`field h-11 min-h-11 ${errors.email ? 'field-error' : ''}`}
                            placeholder="kasir.toko@email.com"
                        />
                        {errors.email ? (
                            <p className="mt-1 text-xs font-medium text-red-600">{errors.email}</p>
                        ) : null}
                    </div>

                    <div>
                        <label htmlFor="kasir_password" className="label">
                            Kata sandi awal
                        </label>
                        <div className="relative">
                            <input
                                id="kasir_password"
                                name="password"
                                type={showPassword ? 'text' : 'password'}
                                required
                                minLength={8}
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                className={`field h-11 min-h-11 pr-12 ${
                                    errors.password ? 'field-error' : ''
                                }`}
                                placeholder="Minimal 8 karakter"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted hover:text-ink"
                                aria-label={
                                    showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
                                }
                            >
                                {showPassword ? (
                                    <EyeOff className="h-4 w-4" />
                                ) : (
                                    <Eye className="h-4 w-4" />
                                )}
                            </button>
                        </div>
                        {errors.password ? (
                            <p className="mt-1 text-xs font-medium text-red-600">
                                {errors.password}
                            </p>
                        ) : null}
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="btn btn-primary h-11 min-h-[44px] w-full sm:w-auto"
                    >
                        <UserPlus className="h-4 w-4" aria-hidden="true" />
                        <span>{processing ? 'Menambahkan…' : 'Tambah akun kasir'}</span>
                    </button>
                </form>

                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                        Daftar akun kasir aktif
                    </p>

                    {kasirAccounts.length === 0 ? (
                        <div className="mt-2.5 rounded-xl border border-dashed border-line-strong bg-canvas/60 px-4 py-8 text-center">
                            <p className="text-sm font-semibold text-ink">
                                Belum ada akun kasir
                            </p>
                            <p className="mt-1 text-xs text-muted">
                                Kamu tetap bisa membuka kasir sendiri, atau tambahkan akun pegawai
                                di sebelah.
                            </p>
                        </div>
                    ) : (
                        <ul className="mt-2.5 divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
                            {kasirAccounts.map((account) => (
                                <KasirAccountRow
                                    key={account.id}
                                    account={account}
                                    onDelete={handleDeleteKasir}
                                />
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </section>
    );
}
