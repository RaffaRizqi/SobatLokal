import { useState } from 'react';
import { Head, useForm, usePage } from '@inertiajs/react';
import { Eye, EyeOff, KeyRound, ShieldCheck, User } from 'lucide-react';
import AppLayout from '../../Components/AppLayout';
import DashboardLayout from '../../Components/DashboardLayout';
import DeveloperLayout from '../../Components/DeveloperLayout';
import ImageDropzone from '../../Components/ImageDropzone';

const ROLE_LABELS = {
    developer: 'Developer',
    umkm: 'Pemilik UMKM',
    pembeli: 'Pembeli',
};

export default function Profile({ user: initialUser }) {
    const { props } = usePage();
    const user = initialUser ?? props.auth?.user ?? { name: '', email: '', role: 'pembeli' };
    const role = user.role || 'pembeli';

    const profileForm = useForm({
        name: user.name ?? '',
        email: user.email ?? '',
        avatar: null,
        remove_avatar: false,
    });

    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);

    const submitProfile = (e) => {
        e.preventDefault();
        profileForm.put('/akun/profil', {
            preserveScroll: true,
            forceFormData: Boolean(profileForm.data.avatar),
            onSuccess: () => {
                profileForm.setData((prev) => ({
                    ...prev,
                    avatar: null,
                    remove_avatar: false,
                }));
            },
        });
    };

    const submitPassword = (e) => {
        e.preventDefault();
        passwordForm.put('/akun/sandi', {
            preserveScroll: true,
            onSuccess: () => passwordForm.reset(),
        });
    };

    const content = (
        <>
            <Head title="Profil & Sandi" />

            <div className={role === 'pembeli' ? 'section py-8 md:py-12' : ''}>
                <div className="border-b border-line pb-6">
                    <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand">
                            Pengaturan Akun
                        </p>
                        <span className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2.5 py-0.5 text-[11px] font-semibold text-ink-soft">
                            <ShieldCheck className="h-3 w-3 text-brand" />
                            {ROLE_LABELS[role] ?? 'Pengguna'}
                        </span>
                    </div>
                    <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                        Profil &amp; Kata Sandi
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm text-muted">
                        Perbarui nama, alamat email yang digunakan untuk masuk, atau ganti kata
                        sandi akun kamu kapan saja.
                    </p>
                </div>

                <div className="mt-6 grid gap-6 lg:grid-cols-2">
                    {/* Kartu 1: Profil Akun */}
                    <section className="card p-5 sm:p-6" aria-labelledby="profil-akun-heading">
                        <div className="flex items-start gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                                <User className="h-5 w-5" />
                            </span>
                            <div>
                                <h2
                                    id="profil-akun-heading"
                                    className="font-display text-lg font-bold text-ink"
                                >
                                    Profil Akun
                                </h2>
                                <p className="mt-0.5 text-xs text-muted">
                                    Informasi dasar yang tampil pada sesi login kamu.
                                </p>
                            </div>
                        </div>

                        <form onSubmit={submitProfile} className="mt-6 space-y-4">
                            <ImageDropzone
                                id="avatar"
                                label="Foto profil"
                                description="Ditampilkan di menu akun. Gambar persegi paling rapi."
                                aspect="square"
                                initials={user.initials}
                                currentUrl={profileForm.data.remove_avatar ? null : user.avatar_url}
                                file={profileForm.data.avatar}
                                error={profileForm.errors.avatar}
                                removeRequested={profileForm.data.remove_avatar}
                                onSelect={(file) =>
                                    profileForm.setData((prev) => ({
                                        ...prev,
                                        avatar: file,
                                        remove_avatar: false,
                                    }))
                                }
                                onRemove={() =>
                                    profileForm.setData((prev) => ({
                                        ...prev,
                                        avatar: null,
                                        remove_avatar: Boolean(user.avatar_url),
                                    }))
                                }
                            />

                            <div>
                                <label
                                    htmlFor="profile-name"
                                    className="mb-1.5 block text-xs font-semibold text-ink-soft"
                                >
                                    Nama Lengkap
                                </label>
                                <input
                                    id="profile-name"
                                    type="text"
                                    value={profileForm.data.name}
                                    onChange={(e) => profileForm.setData('name', e.target.value)}
                                    maxLength={100}
                                    required
                                    autoComplete="name"
                                    className="min-h-[44px] w-full rounded-xl border border-line-strong bg-canvas px-4 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:bg-white focus:outline-none"
                                    placeholder="Nama lengkap kamu"
                                />
                                {profileForm.errors.name ? (
                                    <p className="mt-1.5 text-xs font-medium text-brand">
                                        {profileForm.errors.name}
                                    </p>
                                ) : null}
                            </div>

                            <div>
                                <label
                                    htmlFor="profile-email"
                                    className="mb-1.5 block text-xs font-semibold text-ink-soft"
                                >
                                    Alamat Email
                                </label>
                                <input
                                    id="profile-email"
                                    type="email"
                                    value={profileForm.data.email}
                                    onChange={(e) => profileForm.setData('email', e.target.value)}
                                    maxLength={150}
                                    required
                                    autoComplete="email"
                                    className="min-h-[44px] w-full rounded-xl border border-line-strong bg-canvas px-4 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:bg-white focus:outline-none"
                                    placeholder="nama@email.com"
                                />
                                {profileForm.errors.email ? (
                                    <p className="mt-1.5 text-xs font-medium text-brand">
                                        {profileForm.errors.email}
                                    </p>
                                ) : null}
                            </div>

                            <div className="pt-2">
                                <button
                                    type="submit"
                                    disabled={profileForm.processing}
                                    className="btn btn-primary min-h-[44px] w-full sm:w-auto"
                                >
                                    {profileForm.processing ? 'Menyimpan...' : 'Simpan Profil'}
                                </button>
                            </div>
                        </form>
                    </section>

                    {/* Kartu 2: Ubah Kata Sandi */}
                    <section className="card p-5 sm:p-6" aria-labelledby="ubah-sandi-heading">
                        <div className="flex items-start gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-canvas text-ink">
                                <KeyRound className="h-5 w-5" />
                            </span>
                            <div>
                                <h2
                                    id="ubah-sandi-heading"
                                    className="font-display text-lg font-bold text-ink"
                                >
                                    Ubah Kata Sandi
                                </h2>
                                <p className="mt-0.5 text-xs text-muted">
                                    Gunakan minimal 8 karakter agar akun tetap aman.
                                </p>
                            </div>
                        </div>

                        <form onSubmit={submitPassword} className="mt-6 space-y-4">
                            <div>
                                <label
                                    htmlFor="current-password"
                                    className="mb-1.5 block text-xs font-semibold text-ink-soft"
                                >
                                    Kata Sandi Saat Ini
                                </label>
                                <div className="relative">
                                    <input
                                        id="current-password"
                                        type={showCurrentPassword ? 'text' : 'password'}
                                        value={passwordForm.data.current_password}
                                        onChange={(e) =>
                                            passwordForm.setData('current_password', e.target.value)
                                        }
                                        required
                                        autoComplete="current-password"
                                        className="min-h-[44px] w-full rounded-xl border border-line-strong bg-canvas py-2.5 pl-4 pr-12 text-sm text-ink placeholder:text-muted focus:border-brand focus:bg-white focus:outline-none"
                                        placeholder="Masukkan kata sandi sekarang"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowCurrentPassword((prev) => !prev)}
                                        className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:text-ink"
                                        aria-label={
                                            showCurrentPassword
                                                ? 'Sembunyikan kata sandi saat ini'
                                                : 'Tampilkan kata sandi saat ini'
                                        }
                                    >
                                        {showCurrentPassword ? (
                                            <EyeOff className="h-4 w-4" />
                                        ) : (
                                            <Eye className="h-4 w-4" />
                                        )}
                                    </button>
                                </div>
                                {passwordForm.errors.current_password ? (
                                    <p className="mt-1.5 text-xs font-medium text-brand">
                                        {passwordForm.errors.current_password}
                                    </p>
                                ) : null}
                            </div>

                            <div>
                                <label
                                    htmlFor="new-password"
                                    className="mb-1.5 block text-xs font-semibold text-ink-soft"
                                >
                                    Kata Sandi Baru
                                </label>
                                <div className="relative">
                                    <input
                                        id="new-password"
                                        type={showNewPassword ? 'text' : 'password'}
                                        value={passwordForm.data.password}
                                        onChange={(e) =>
                                            passwordForm.setData('password', e.target.value)
                                        }
                                        minLength={8}
                                        required
                                        autoComplete="new-password"
                                        className="min-h-[44px] w-full rounded-xl border border-line-strong bg-canvas py-2.5 pl-4 pr-12 text-sm text-ink placeholder:text-muted focus:border-brand focus:bg-white focus:outline-none"
                                        placeholder="Minimal 8 karakter"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowNewPassword((prev) => !prev)}
                                        className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:text-ink"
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
                                {passwordForm.errors.password ? (
                                    <p className="mt-1.5 text-xs font-medium text-brand">
                                        {passwordForm.errors.password}
                                    </p>
                                ) : null}
                            </div>

                            <div>
                                <label
                                    htmlFor="confirm-password"
                                    className="mb-1.5 block text-xs font-semibold text-ink-soft"
                                >
                                    Konfirmasi Kata Sandi Baru
                                </label>
                                <input
                                    id="confirm-password"
                                    type={showNewPassword ? 'text' : 'password'}
                                    value={passwordForm.data.password_confirmation}
                                    onChange={(e) =>
                                        passwordForm.setData(
                                            'password_confirmation',
                                            e.target.value
                                        )
                                    }
                                    minLength={8}
                                    required
                                    autoComplete="new-password"
                                    className="min-h-[44px] w-full rounded-xl border border-line-strong bg-canvas px-4 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:bg-white focus:outline-none"
                                    placeholder="Ulangi kata sandi baru"
                                />
                                {passwordForm.errors.password_confirmation ? (
                                    <p className="mt-1.5 text-xs font-medium text-brand">
                                        {passwordForm.errors.password_confirmation}
                                    </p>
                                ) : null}
                            </div>

                            <div className="pt-2">
                                <button
                                    type="submit"
                                    disabled={passwordForm.processing}
                                    className="btn btn-dark min-h-[44px] w-full sm:w-auto"
                                >
                                    {passwordForm.processing
                                        ? 'Memperbarui...'
                                        : 'Perbarui Kata Sandi'}
                                </button>
                            </div>
                        </form>
                    </section>
                </div>
            </div>
        </>
    );

    if (role === 'developer') {
        return <DeveloperLayout pageTitle="Profil & Sandi">{content}</DeveloperLayout>;
    }

    if (role === 'umkm') {
        return <DashboardLayout pageTitle="Profil & Sandi">{content}</DashboardLayout>;
    }

    return <AppLayout>{content}</AppLayout>;
}
