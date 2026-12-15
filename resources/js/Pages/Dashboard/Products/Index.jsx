import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Eye, Package, Pencil, Plus, Trash2 } from 'lucide-react';
import DashboardLayout from '../../../Components/DashboardLayout';
import { rupiah } from '../../../lib/format';

export default function ProductsIndex({ profile, products }) {
    const items = products?.data ?? [];
    const links = products?.links ?? [];
    const [confirmId, setConfirmId] = useState(null);
    const [deletingId, setDeletingId] = useState(null);

    const handleDelete = (productId) => {
        if (deletingId) return;
        setDeletingId(productId);
        router.delete(`/dashboard/produk/${productId}`, {
            preserveScroll: true,
            onFinish: () => {
                setDeletingId(null);
                setConfirmId(null);
            },
        });
    };

    return (
        <DashboardLayout pageTitle="Produk & promo" profile={profile}>
            <Head title="Produk & promo" />

            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="eyebrow">Katalog</p>
                    <h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.035em]">
                        Produk &amp; promo
                    </h1>
                    <p className="mt-2 max-w-xl text-sm text-muted">
                        Tampilkan produk andalan dengan foto dan harga yang jelas. Promo aktif akan
                        muncul lebih dulu di etalase.
                    </p>
                </div>
                <Link href="/dashboard/produk/tambah" className="btn btn-primary shrink-0">
                    <Plus className="h-4 w-4" />
                    Tambah produk
                </Link>
            </div>

            {items.length === 0 ? (
                <div className="mt-7 rounded-2xl border border-dashed border-line-strong bg-white px-6 py-16 text-center">
                    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-canvas text-muted">
                        <Package className="h-5 w-5" />
                    </span>
                    <h2 className="mt-4 font-display text-lg font-bold">Katalog masih kosong</h2>
                    <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-muted">
                        Mulai dari satu produk andalan. Foto dari HP dengan cahaya cukup sudah lebih
                        dari cukup.
                    </p>
                    <Link href="/dashboard/produk/tambah" className="btn btn-primary mt-5">
                        Tambah produk pertama
                    </Link>
                </div>
            ) : (
                <>
                    <div className="mt-7 overflow-hidden rounded-2xl border border-line bg-white">
                        <div className="hidden grid-cols-[minmax(0,1.6fr)_minmax(0,0.9fr)_minmax(0,0.8fr)_auto] gap-4 border-b border-line bg-canvas/60 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted md:grid">
                            <span>Produk</span>
                            <span>Harga</span>
                            <span>Status</span>
                            <span className="text-right">Aksi</span>
                        </div>

                        <ul className="divide-y divide-line">
                            {items.map((product) => {
                                const discount =
                                    product.is_promo && product.discount_price
                                        ? Math.round(
                                              (1 - product.discount_price / product.price) * 100,
                                          )
                                        : null;
                                const isConfirming = confirmId === product.id;

                                return (
                                    <li key={product.id} className="px-4 py-4 md:px-5">
                                        <div className="flex items-center gap-4 md:grid md:grid-cols-[minmax(0,1.6fr)_minmax(0,0.9fr)_minmax(0,0.8fr)_auto] md:gap-4">
                                            <div className="flex min-w-0 items-center gap-3">
                                                <img
                                                    src={product.image_url}
                                                    alt={product.name}
                                                    className="h-14 w-14 shrink-0 rounded-xl border border-line object-cover"
                                                    loading="lazy"
                                                />
                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-semibold">
                                                        {product.name}
                                                    </p>
                                                    <p className="mt-0.5 line-clamp-1 text-xs text-muted">
                                                        {product.description || 'Tanpa deskripsi'}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="hidden md:block">
                                                <p className="text-sm font-semibold tabular-nums">
                                                    {rupiah(product.final_price)}
                                                </p>
                                                {discount ? (
                                                    <p className="text-[11px] text-muted line-through tabular-nums">
                                                        {rupiah(product.price)}
                                                    </p>
                                                ) : null}
                                            </div>

                                            <div className="hidden md:block">
                                                {discount ? (
                                                    <span className="badge badge-promo">
                                                        Promo · -{discount}%
                                                    </span>
                                                ) : (
                                                    <span className="badge bg-canvas text-muted">
                                                        Harga normal
                                                    </span>
                                                )}
                                            </div>

                                            <div className="ml-auto flex shrink-0 items-center gap-2">
                                                {!isConfirming ? (
                                                    <>
                                                        {profile.storefront_url ? (
                                                            <a
                                                                href={`${profile.storefront_url}#produk`}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="hidden h-9 w-9 items-center justify-center rounded-lg border border-line text-muted hover:border-ink/25 hover:text-ink sm:flex"
                                                                title="Lihat di etalase"
                                                            >
                                                                <Eye className="h-4 w-4" />
                                                            </a>
                                                        ) : null}
                                                        <Link
                                                            href={`/dashboard/produk/${product.id}/ubah`}
                                                            className="btn btn-outline btn-sm"
                                                        >
                                                            <Pencil className="h-3.5 w-3.5" />
                                                            Ubah
                                                        </Link>
                                                        <button
                                                            type="button"
                                                            onClick={() => setConfirmId(product.id)}
                                                            className="flex h-11 w-11 items-center justify-center rounded-lg border border-line text-muted hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                                                            title="Hapus produk"
                                                            aria-label={`Hapus ${product.name}`}
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </button>
                                                    </>
                                                ) : (
                                                    <div className="flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            disabled={deletingId === product.id}
                                                            onClick={() => handleDelete(product.id)}
                                                            className="btn btn-sm bg-red-600 text-white hover:bg-red-700"
                                                        >
                                                            {deletingId === product.id
                                                                ? 'Menghapus…'
                                                                : 'Ya, hapus'}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setConfirmId(null)}
                                                            className="btn btn-outline btn-sm"
                                                        >
                                                            Batal
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div className="mt-2 flex items-center gap-3 text-xs md:hidden">
                                            <span className="font-semibold tabular-nums">
                                                {rupiah(product.final_price)}
                                            </span>
                                            {discount ? (
                                                <>
                                                    <span className="text-muted line-through tabular-nums">
                                                        {rupiah(product.price)}
                                                    </span>
                                                    <span className="badge badge-promo">
                                                        -{discount}%
                                                    </span>
                                                </>
                                            ) : null}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>

                    {links.length > 3 ? (
                        <nav
                            className="mt-6 flex flex-wrap items-center justify-center gap-1.5"
                            aria-label="Navigasi halaman produk"
                        >
                            {links.map((link, idx) =>
                                link.url ? (
                                    <Link
                                        key={idx}
                                        href={link.url}
                                        className={`min-h-11 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                                            link.active
                                                ? 'border-ink bg-ink text-white'
                                                : 'border-line bg-white text-ink-soft hover:border-ink/25'
                                        }`}
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                    />
                                ) : (
                                    <span
                                        key={idx}
                                        className="min-h-9 rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs text-muted opacity-60"
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                    />
                                ),
                            )}
                        </nav>
                    ) : null}
                </>
            )}
        </DashboardLayout>
    );
}
