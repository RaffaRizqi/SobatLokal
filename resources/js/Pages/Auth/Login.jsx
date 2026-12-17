import { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { AlertCircle, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import BrandLogo from '../../Components/BrandLogo';

export default function Login() {
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const firstError = Object.values(errors)[0];

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/masuk', {
            onFinish: () => reset('password'),
        });
    };

    return (
        <>
            <Head title="Masuk" />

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
                                Dashboard penjual
                            </p>
                            <p className="mt-4 font-display text-[2rem] font-bold leading-[1.15] tracking-[-0.03em]">
                                Balik lagi untuk mengurus etalase?
                            </p>
                            <p className="mt-4 text-sm leading-relaxed text-white/60">
                                Semua perubahan langsung tampil di halaman toko. Pembeli bisa
                                melihat status buka dan promo terbaru tanpa perlu install apa pun.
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
                        <div>
                            <p className="eyebrow">Masuk</p>
                            <h1 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.035em] text-ink">
                                Selamat datang kembali.
                            </h1>
                            <p className="mt-2 text-sm text-muted">
                                Masuk untuk mengatur katalog, promo, dan poster tokomu.
                            </p>
                        </div>

                        {firstError ? (
                            <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                                <span>{firstError}</span>
                            </div>
                        ) : null}

                        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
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
                                    autoFocus
                                    autoComplete="email"
                                    className={`field ${errors.email ? 'field-error' : ''}`}
                                    placeholder="nama@email.com"
                                />
                            </div>

                            <div>
                                <div className="flex items-center justify-between">
                                    <label htmlFor="password" className="label">
                                        Kata sandi
                                    </label>
                                    <span className="mb-2 text-[11px] text-muted">
                                        Minimal 8 karakter
                                    </span>
                                </div>
                                <div className="relative">
                                    <input
                                        id="password"
                                        name="password"
                                        type={showPassword ? 'text' : 'password'}
                                        value={data.password}
                                        onChange={(e) => setData('password', e.target.value)}
                                        required
                                        autoComplete="current-password"
                                        className={`field pr-12 ${errors.password ? 'field-error' : ''}`}
                                        placeholder="••••••••"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted hover:text-ink"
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

                            <label className="flex items-center gap-2.5 text-sm text-ink-soft">
                                <input
                                    type="checkbox"
                                    name="remember"
                                    checked={data.remember}
                                    onChange={(e) => setData('remember', e.target.checked)}
                                    className="h-4 w-4 rounded border-line-strong text-brand focus:ring-brand/20"
                                />
                                Ingat saya di perangkat ini
                            </label>

                            <button
                                type="submit"
                                disabled={processing}
                                className="btn btn-primary min-h-[44px] w-full disabled:opacity-60"
                            >
                                {processing ? 'Memproses...' : 'Masuk ke dashboard'}
                            </button>
                        </form>

                        <div className="my-6 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
                            <span className="h-px flex-1 bg-line" />
                            atau
                            <span className="h-px flex-1 bg-line" />
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                            <a
                                href="/masuk-demo"
                                className="btn btn-outline min-h-[44px] w-full text-center"
                            >
                                Demo UMKM
                            </a>
                            <a
                                href="/masuk-demo-kasir"
                                className="btn btn-outline min-h-[44px] w-full text-center"
                            >
                                Demo Kasir
                            </a>
                            <a
                                href="/masuk-demo-user"
                                className="btn btn-outline min-h-[44px] w-full text-center"
                            >
                                Demo Pembeli
                            </a>
                        </div>
                        <p className="mt-2.5 text-center text-[11px] leading-relaxed text-muted">
                            UMKM: <span className="font-medium text-ink">demo@sobatlokal.id</span>{' '}
                            · Kasir: <span className="font-medium text-ink">kasir@sobatlokal.id</span>{' '}
                            · Pembeli:{' '}
                            <span className="font-medium text-ink">pembeli@sobatlokal.id</span>{' '}
                            (sandi: <span className="font-medium text-ink">demo1234</span>)
                        </p>

                        <div className="mt-8 text-center text-sm text-muted">
                            <span>Belum punya akun?</span>
                            <div className="mt-2 flex items-center justify-center gap-3">
                                <Link
                                    href="/daftar/pelanggan"
                                    className="inline-flex min-h-[44px] items-center font-semibold text-ink underline decoration-line-strong decoration-2 underline-offset-4 hover:decoration-brand"
                                >
                                    Daftar Pelanggan
                                </Link>
                                <span className="text-line-strong">·</span>
                                <Link
                                    href="/daftar"
                                    className="inline-flex min-h-[44px] items-center font-semibold text-ink underline decoration-line-strong decoration-2 underline-offset-4 hover:decoration-brand"
                                >
                                    Daftar UMKM
                                </Link>
                            </div>
                        </div>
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
