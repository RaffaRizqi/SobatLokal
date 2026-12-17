import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { ExternalLink, Search, ShieldCheck, Store, User } from 'lucide-react';
import DeveloperLayout from '../../Components/DeveloperLayout';
import {
    DataField,
    DataFields,
    DataList,
    DataRow,
    DataTable,
    DataTableBody,
    DataTableHead,
} from '../../Components/DataList';
import { initials } from '../../lib/format';

const ROLE_META = {
    umkm: {
        label: 'Pemilik UMKM',
        badgeClass: 'border-brand/20 bg-brand-soft text-brand-dark',
    },
    pembeli: {
        label: 'Pembeli',
        badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
    },
    developer: {
        label: 'Developer',
        badgeClass: 'border-line-strong bg-ink text-white',
    },
};

export default function DeveloperUsers({
    users = { data: [], links: [], last_page: 1 },
    roleCounts = { all: 0, umkm: 0, pembeli: 0, developer: 0 },
    filters = { search: '', role: '' },
}) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [role, setRole] = useState(filters.role ?? '');

    const userList = Array.isArray(users) ? users : users.data ?? [];
    const paginationLinks = Array.isArray(users) ? [] : users.links ?? [];
    const hasPages = !Array.isArray(users) && (users.last_page ?? 1) > 1;
    const hasActiveFilter = Boolean(filters.search || filters.role);

    const formatCount = (value) => Number(value ?? 0).toLocaleString('id-ID');

    const applyFilters = (nextSearch, nextRole) => {
        const params = {};
        if (nextSearch.trim()) params.q = nextSearch.trim();
        if (nextRole) params.role = nextRole;

        router.get('/developer/pengguna', params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const handleFilterSubmit = (e) => {
        e.preventDefault();
        applyFilters(search, role);
    };

    const handleRoleTab = (nextRole) => {
        setRole(nextRole);
        applyFilters(search, nextRole);
    };

    const handleReset = () => {
        setSearch('');
        setRole('');
        router.get('/developer/pengguna', {}, { preserveState: true, replace: true });
    };

    const roleTabs = [
        { key: '', label: 'Semua Pengguna', count: roleCounts.all },
        { key: 'umkm', label: 'Pemilik UMKM', count: roleCounts.umkm },
        { key: 'pembeli', label: 'Pembeli', count: roleCounts.pembeli },
        { key: 'developer', label: 'Developer', count: roleCounts.developer },
    ];

    return (
        <DeveloperLayout pageTitle="Pengguna">
            <Head title="Pengguna · Panel Developer" />

            <div>
                <div className="border-b border-line pb-6">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand">
                        Manajemen Akun
                    </p>
                    <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                        Daftar Pengguna Platform
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm text-muted">
                        Pantau akun pemilik UMKM, pembeli, dan developer yang terdaftar di SobatLokal.
                    </p>
                </div>

                {/* Ringkasan Peran */}
                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {roleTabs.map((tab) => {
                        const active = (filters.role ?? '') === tab.key;
                        return (
                            <button
                                key={tab.key || 'all'}
                                type="button"
                                onClick={() => handleRoleTab(tab.key)}
                                className={`min-h-[44px] rounded-2xl border p-4 text-left transition-colors ${
                                    active
                                        ? 'border-brand bg-brand-soft/60'
                                        : 'border-line bg-white hover:border-line-strong'
                                }`}
                            >
                                <p className="text-xs font-medium text-muted">{tab.label}</p>
                                <p className="mt-2 font-display text-2xl font-bold text-ink">
                                    {formatCount(tab.count)}
                                </p>
                            </button>
                        );
                    })}
                </div>

                {/* Filter & Pencarian */}
                <div className="mt-6 rounded-2xl border border-line bg-white p-4 sm:p-5">
                    <form
                        onSubmit={handleFilterSubmit}
                        className="grid gap-3 md:grid-cols-[1fr_200px_auto]"
                    >
                        <div className="relative">
                            <label htmlFor="user-search" className="sr-only">
                                Cari pengguna atau toko
                            </label>
                            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                            <input
                                id="user-search"
                                type="search"
                                name="q"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nama, email, nama toko, atau kota..."
                                className="min-h-[44px] w-full rounded-xl border border-line-strong bg-canvas py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-muted focus:border-brand focus:bg-white focus:outline-none"
                            />
                        </div>

                        <div>
                            <label htmlFor="user-role" className="sr-only">
                                Filter peran
                            </label>
                            <select
                                id="user-role"
                                name="role"
                                value={role}
                                onChange={(e) => setRole(e.target.value)}
                                className="min-h-[44px] w-full rounded-xl border border-line-strong bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
                            >
                                <option value="">Semua Peran</option>
                                <option value="umkm">Pemilik UMKM</option>
                                <option value="pembeli">Pembeli</option>
                                <option value="developer">Developer</option>
                            </select>
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                type="submit"
                                className="btn btn-primary min-h-[44px] flex-1 md:flex-none"
                            >
                                Terapkan
                            </button>
                            {hasActiveFilter ? (
                                <button
                                    type="button"
                                    onClick={handleReset}
                                    className="btn btn-outline min-h-[44px]"
                                >
                                    Reset
                                </button>
                            ) : null}
                        </div>
                    </form>
                </div>

                {/* Daftar Pengguna */}
                <div className="mt-6">
                    {userList.length === 0 ? (
                        <div className="rounded-2xl border border-line bg-white p-8 text-center">
                            <p className="font-display text-base font-semibold text-ink">
                                Tidak ada pengguna yang cocok
                            </p>
                            <p className="mt-1 text-sm text-muted">
                                Coba ubah kata kunci pencarian atau pilih peran lain.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Tampilan Mobile (daftar baris) */}
                            <DataList>
                                {userList.map((item) => {
                                    const meta = ROLE_META[item.role] ?? {
                                        label: item.role,
                                        badgeClass: 'border-line bg-canvas text-ink-soft',
                                    };
                                    return (
                                        <DataRow key={item.id}>
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex min-w-0 items-center gap-3">
                                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-canvas text-xs font-bold text-ink">
                                                        {initials(item.name)}
                                                    </span>
                                                    <div className="min-w-0">
                                                        <p className="truncate font-display text-base font-bold text-ink">
                                                            {item.name}
                                                        </p>
                                                        <p className="truncate text-xs text-muted">
                                                            {item.email}
                                                        </p>
                                                    </div>
                                                </div>
                                                <span
                                                    className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${meta.badgeClass}`}
                                                >
                                                    {meta.label}
                                                </span>
                                            </div>

                                            <DataFields>
                                                <DataField label="Terdaftar">
                                                    <span className="font-medium text-ink">
                                                        {item.created_label}
                                                    </span>
                                                </DataField>
                                                <DataField label="Etalase">
                                                    {item.shop ? (
                                                        <span className="font-medium text-ink">
                                                            {item.shop.shop_name}
                                                            <span className="font-normal text-muted">
                                                                {' '}
                                                                · {item.shop.city}
                                                            </span>
                                                        </span>
                                                    ) : (
                                                        <span className="text-muted">
                                                            Tidak memiliki etalase
                                                        </span>
                                                    )}
                                                </DataField>
                                                {item.shop ? (
                                                    <DataField label="Aksi">
                                                        <a
                                                            href={item.shop.storefront_url}
                                                            className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-brand hover:underline"
                                                        >
                                                            Buka etalase
                                                            <ExternalLink className="h-3.5 w-3.5" />
                                                        </a>
                                                    </DataField>
                                                ) : null}
                                            </DataFields>
                                        </DataRow>
                                    );
                                })}
                            </DataList>

                            {/* Tampilan Desktop (Tabel) */}
                            <DataTable label="Daftar pengguna">
                                    <DataTableHead>
                                            <tr>
                                                <th className="px-5 py-3.5">Pengguna</th>
                                                <th className="px-5 py-3.5">Peran</th>
                                                <th className="px-5 py-3.5">Etalase UMKM</th>
                                                <th className="px-5 py-3.5">Terdaftar</th>
                                                <th className="px-5 py-3.5 text-right">Aksi</th>
                                            </tr>
                                        </DataTableHead>
                                        <DataTableBody>
                                            {userList.map((item) => {
                                                const meta = ROLE_META[item.role] ?? {
                                                    label: item.role,
                                                    badgeClass: 'border-line bg-canvas text-ink-soft',
                                                };
                                                return (
                                                    <tr
                                                        key={item.id}
                                                        className="transition-colors hover:bg-canvas/60"
                                                    >
                                                        <td className="px-5 py-4">
                                                            <div className="flex items-center gap-3">
                                                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-canvas text-xs font-bold text-ink">
                                                                    {initials(item.name)}
                                                                </span>
                                                                <div className="min-w-0">
                                                                    <p className="font-display font-bold text-ink">
                                                                        {item.name}
                                                                    </p>
                                                                    <p className="text-xs text-muted">
                                                                        {item.email}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-5 py-4">
                                                            <span
                                                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
                                                            >
                                                                {item.role === 'developer' ? (
                                                                    <ShieldCheck className="h-3.5 w-3.5" />
                                                                ) : item.role === 'umkm' ? (
                                                                    <Store className="h-3.5 w-3.5" />
                                                                ) : (
                                                                    <User className="h-3.5 w-3.5" />
                                                                )}
                                                                <span>{meta.label}</span>
                                                            </span>
                                                        </td>
                                                        <td className="px-5 py-4">
                                                            {item.shop ? (
                                                                <div>
                                                                    <p className="font-medium text-ink">
                                                                        {item.shop.shop_name}
                                                                    </p>
                                                                    <p className="text-xs text-muted">
                                                                        {item.shop.city} ·{' '}
                                                                        {item.shop.is_open
                                                                            ? 'Sedang Buka'
                                                                            : 'Tutup'}
                                                                    </p>
                                                                </div>
                                                            ) : (
                                                                <span className="text-xs text-muted">
                                                                    -
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="px-5 py-4 text-xs text-ink-soft">
                                                            {item.created_label}
                                                        </td>
                                                        <td className="px-5 py-4 text-right">
                                                            {item.shop ? (
                                                                <a
                                                                    href={item.shop.storefront_url}
                                                                    className="btn btn-outline min-h-[44px]"
                                                                >
                                                                    <ExternalLink className="h-3.5 w-3.5" />
                                                                    Lihat Etalase
                                                                </a>
                                                            ) : (
                                                                <span className="text-xs text-muted">
                                                                    Tidak ada toko
                                                                </span>
                                                            )}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </DataTableBody>
                            </DataTable>

                            {hasPages ? (
                                <nav
                                    aria-label="Navigasi halaman pengguna"
                                    className="mt-6 flex flex-wrap items-center justify-center gap-1.5"
                                >
                                    {paginationLinks.map((link, index) => {
                                        const label = link.label
                                            .replace(/&laquo;/g, '«')
                                            .replace(/&raquo;/g, '»')
                                            .replace(/<[^>]*>/g, '');
                                        if (!link.url) {
                                            return (
                                                <span
                                                    key={`${label}-${index}`}
                                                    className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-line bg-white px-3 text-xs text-muted opacity-60"
                                                >
                                                    {label}
                                                </span>
                                            );
                                        }
                                        return (
                                            <Link
                                                key={`${label}-${index}`}
                                                href={link.url}
                                                preserveState
                                                className={`inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border px-3 text-xs font-medium transition-colors ${
                                                    link.active
                                                        ? 'border-brand bg-brand text-white'
                                                        : 'border-line bg-white text-ink hover:border-line-strong'
                                                }`}
                                            >
                                                {label}
                                            </Link>
                                        );
                                    })}
                                </nav>
                            ) : null}
                        </>
                    )}
                </div>
            </div>
        </DeveloperLayout>
    );
}
