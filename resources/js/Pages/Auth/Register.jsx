import { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeft,
    ArrowRight,
    Eye,
    EyeOff,
    ShoppingBag,
    Store,
} from 'lucide-react';
import BrandLogo from '../../Components/BrandLogo';

export default function Register({ categories = {} }) {
    const categoryEntries = Object.entries(categories);
    const defaultCategory = categoryEntries[0]?.[0] || 'kuliner';

    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        shop_name: '',
        category: defaultCategory,
        wa_number: '',
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    const firstError = Object.values(errors)[0];

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/daftar', {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <>
            <Head title="Daftar" />

            <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[1.02fr_1fr]">
                <aside className="relative hidden overflow-hidden bg-ink lg:block">
                    <img
                        src="/images/seed/hero-warung.jpg"
                        alt=""
                        className="absolute inset-0 h-full w-full object-cover opacity-55"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-ink/20" />
                    <div className="relative flex h-full flex-col justify-between p-10 text-white">
                        <Link href="/" className="flex items-center gap-2.5">
                            <BrandLogo
                                accent="text-rose-300"
                                wordmarkClassName="text-lg text-white"
                            />
                        </Link>

                        <div className="max-w-md">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/50">
                                Mulai gratis
                            </p>
                            <p className="mt-4 font-display text-[2rem] font-bold leading-[1.15] tracking-[-0.03em]">
                                Tiga menit, etalase usahamu siap dibagikan.
                            </p>
                            <p className="mt-4 text-sm leading-relaxed text-white/60">
                                Isi profil singkat, tambah satu produk, lalu buat poster. Kartu QR
                                dan tautan WhatsApp otomatis ikut jadi.
                            </p>
                        </div>

                        <div className="flex items-center gap-3 text-xs text-white/50">
                            <span className="inline-flex items-center rounded-full border border-white/15 px-3 py-1.5">
                                Kelola etalase, kasir, dan promo dalam satu tempat
                            </span>
                            <span>Techcomfest 2027</span>
                        </div>
                    </div>
                </aside>

                <main className="animate-page-enter flex min-h-screen flex-col px-5 py-8 sm:px-10">
                    <div className="flex items-center justify-between lg:justify-end">
                        <Link href="/" className="flex items-center gap-2 lg:hidden">
                            <BrandLogo
                                iconClassName="h-8 w-8 shrink-0"
                                wordmarkClassName="text-base"
                            />
                        </Link>
                        <Link
                            href="/"
                            className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-muted hover:text-ink"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Kembali ke direktori
                        </Link>
                    </div>

                    <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-10">
                        <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-2xl border border-line bg-white p-1.5 shadow-sm">
                            <Link
                                href="/daftar/pelanggan"
                                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-muted transition-colors hover:bg-canvas hover:text-ink"
                            >
                                <ShoppingBag className="h-3.5 w-3.5" />
                                Daftar Pelanggan
                            </Link>
                            <Link
                                href="/daftar"
                                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-brand px-3 py-2 text-xs font-semibold text-white shadow-sm transition-colors"
                                aria-current="page"
                            >
                                <Store className="h-3.5 w-3.5" />
                                Daftar UMKM
                            </Link>
                        </div>

                        <div>
                            <p className="eyebrow">Daftar penjual</p>
                            <h1 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.035em] text-ink">
                                Buat etalase pertamamu.
                            </h1>
                            <p className="mt-2 text-sm text-muted">
                                Gratis. Tidak perlu kartu kredit atau aplikasi tambahan.
                            </p>
                        </div>

                        {firstError ? (
                            <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                                <span>{firstError}</span>
                            </div>
                        ) : null}

                        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                            <div>
                                <label htmlFor="shop_name" className="label">
                                    Nama usaha
                                </label>
                                <input
                                    id="shop_name"
                                    name="shop_name"
                                    type="text"
                                    value={data.shop_name}
                                    onChange={(e) => setData('shop_name', e.target.value)}
                                    required
                                    autoFocus
                                    className={`field ${errors.shop_name ? 'field-error' : ''}`}
                                    placeholder="Contoh: Kopi Sudut Gang"
                                />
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
                                        {categoryEntries.map(([key, item]) => (
                                            <option key={key} value={key}>
                                                {item.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="wa_number" className="label">
                                        Nomor WhatsApp
                                    </label>
                                    <input
                                        id="wa_number"
                                        name="wa_number"
                                        type="tel"
                                        value={data.wa_number}
                                        onChange={(e) => setData('wa_number', e.target.value)}
                                        required
                                        className={`field ${errors.wa_number ? 'field-error' : ''}`}
                                        placeholder="081234567890"
                                    />
                                </div>
                            </div>

                            <div className="border-t border-line pt-4">
                                <label htmlFor="name" className="label">
                                    Nama kamu
                                </label>
                                <input
                                    id="name"
                                    name="name"
                                    type="text"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    required
                                    autoComplete="name"
                                    className={`field ${errors.name ? 'field-error' : ''}`}
                                    placeholder="Nama pemilik usaha"
                                />
                            </div>

                            <div>
                                <label htmlFor="email" className="label">
                                    Email
                                </label>
                                <input
                                    id="email"
                                    name="email"
                                    type="email"
                                    value={data.email}
                                    onChange={(e) => setData('email', e.target.value)}
                                    required
                                    autoComplete="email"
                                    className={`field ${errors.email ? 'field-error' : ''}`}
                                    placeholder="nama@email.com"
                                />
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label htmlFor="password" className="label">
                                        Kata sandi
                                    </label>
                                    <div className="relative">
                                        <input
                                            id="password"
                                            name="password"
                                            type={showPassword ? 'text' : 'password'}
                                            value={data.password}
                                            onChange={(e) => setData('password', e.target.value)}
                                            required
                                            autoComplete="new-password"
                                            className={`field pr-11 ${errors.password ? 'field-error' : ''}`}
                                            placeholder="Min. 8 karakter"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword((prev) => !prev)}
                                            className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted hover:text-ink"
                                            aria-label={
                                                showPassword
                                                    ? 'Sembunyikan kata sandi'
                                                    : 'Tampilkan kata sandi'
                                            }
                                        >
                                            {showPassword ? (
                                                <EyeOff className="h-4 w-4" />
                                            ) : (
                                                <Eye className="h-4 w-4" />
                                            )}
                                        </button>
                                    </div>
                                </div>
                                <div>
                                    <label htmlFor="password_confirmation" className="label">
                                        Ulangi kata sandi
                                    </label>
                                    <input
                                        id="password_confirmation"
                                        name="password_confirmation"
                                        type={showPassword ? 'text' : 'password'}
                                        value={data.password_confirmation}
                                        onChange={(e) =>
                                            setData('password_confirmation', e.target.value)
                                        }
                                        required
                                        autoComplete="new-password"
                                        className="field"
                                        placeholder="Ulangi kata sandi"
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={processing}
                                className="btn btn-primary !mt-6 min-h-[44px] w-full disabled:opacity-60"
                            >
                                {processing ? 'Membuat akun...' : 'Buat akun & mulai'}
                                <ArrowRight className="h-4 w-4" />
                            </button>
                        </form>

                        <p className="mt-6 text-center text-sm text-muted">
                            Sudah punya akun?{' '}
                            <Link
                                href="/masuk"
                                className="font-semibold text-ink underline decoration-line-strong decoration-2 underline-offset-4 hover:decoration-brand"
                            >
                                Masuk di sini
                            </Link>
                        </p>
                    </div>

                    <p className="mx-auto w-full max-w-[420px] text-center text-[11px] leading-relaxed text-muted">
                        Dengan melanjutkan, kamu setuju menggunakan layanan ini dengan wajar dan
                        menjaga data pelanggan tetap sopan.
                    </p>
                </main>
            </div>
        </>
    );
}
