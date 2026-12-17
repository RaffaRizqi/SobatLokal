import { useEffect, useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, Camera, MessageCircle } from 'lucide-react';
import DashboardLayout from '../../../Components/DashboardLayout';
import { rupiah } from '../../../lib/format';

export default function ProductForm({ profile, product = null }) {
    const editing = Boolean(product?.id);
    const [previewUrl, setPreviewUrl] = useState(product?.image_url ?? null);
    const [objectUrl, setObjectUrl] = useState(null);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        ...(editing ? { _method: 'PUT' } : {}),
        name: product?.name ?? '',
        price: product?.price ?? '',
        is_promo: Boolean(product?.is_promo),
        discount_price: product?.discount_price ?? '',
        description: product?.description ?? '',
        stock: product?.stock ?? '',
        sku: product?.sku ?? '',
        unit: product?.unit ?? '',
        image: null,
    });

    useEffect(() => {
        return () => {
            if (objectUrl) {
                URL.revokeObjectURL(objectUrl);
            }
        };
    }, [objectUrl]);

    const handleImageChange = (e) => {
        const file = e.target.files?.[0] ?? null;
        setData('image', file);
        if (objectUrl) {
            URL.revokeObjectURL(objectUrl);
            setObjectUrl(null);
        }
        if (file) {
            const url = URL.createObjectURL(file);
            setObjectUrl(url);
            setPreviewUrl(url);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const url = editing ? `/dashboard/produk/${product.id}` : '/dashboard/produk';
        post(url, {
            forceFormData: true,
        });
    };

    const handleDelete = () => {
        if (!editing || deleting) return;
        setDeleting(true);
        router.delete(`/dashboard/produk/${product.id}`, {
            onFinish: () => setDeleting(false),
        });
    };

    const priceNum = Number(data.price) || 0;
    const discountNum = Number(data.discount_price) || 0;
    const displayFinalPrice = data.is_promo && discountNum > 0 ? discountNum : priceNum;

    return (
        <DashboardLayout pageTitle="Produk & promo" profile={profile}>
            <Head title={editing ? 'Ubah produk' : 'Tambah produk'} />

            <div>
                <Link
                    href="/dashboard/produk"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Kembali ke produk
                </Link>
                <h1 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.035em]">
                    {editing ? 'Ubah produk' : 'Tambah produk baru'}
                </h1>
                <p className="mt-2 max-w-xl text-sm text-muted">
                    {editing
                        ? 'Perubahan langsung terlihat di etalase setelah disimpan.'
                        : 'Cukup satu foto yang terang dan nama yang jelas. Deskripsi bisa menyusul nanti.'}
                </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-7 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
                <div className="space-y-5">
                    <div className="card p-5">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="font-display text-base font-bold">Foto produk</h2>
                                <p className="mt-0.5 text-xs text-muted">
                                    JPG, PNG, atau WEBP. Maksimal 5 MB.
                                </p>
                            </div>
                            <span className="badge bg-canvas text-muted">
                                {editing ? 'Opsional' : 'Wajib'}
                            </span>
                        </div>

                        <div className="mt-4">
                            <label
                                htmlFor="image"
                                className="group relative block cursor-pointer overflow-hidden rounded-xl border border-dashed border-line-strong bg-canvas/60 transition hover:border-brand/40"
                            >
                                <input
                                    id="image"
                                    name="image"
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    className="sr-only"
                                    onChange={handleImageChange}
                                />
                                <div className="aspect-[16/9] w-full">
                                    {previewUrl ? (
                                        <img
                                            src={previewUrl}
                                            alt="Pratinjau foto produk"
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-full flex-col items-center justify-center gap-2 px-6 py-10 text-center">
                                            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-muted shadow-sm">
                                                <Camera className="h-5 w-5" />
                                            </span>
                                            <p className="text-sm font-semibold">
                                                Pilih foto produk
                                            </p>
                                            <p className="text-xs text-muted">
                                                Ambil dari kamera HP atau pilih dari galeri.
                                            </p>
                                        </div>
                                    )}
                                </div>
                                <span className="absolute right-3 top-3 rounded-lg bg-white/95 px-2.5 py-1.5 text-[11px] font-semibold shadow-sm">
                                    Ganti foto
                                </span>
                            </label>
                            {errors.image ? (
                                <p className="mt-2 text-xs font-medium text-red-600">
                                    {errors.image}
                                </p>
                            ) : null}
                        </div>
                    </div>

                    <div className="card p-5">
                        <h2 className="font-display text-base font-bold">Informasi produk</h2>

                        <div className="mt-4 space-y-4">
                            <div>
                                <label htmlFor="name" className="label">
                                    Nama produk
                                </label>
                                <input
                                    id="name"
                                    name="name"
                                    type="text"
                                    required
                                    maxLength={120}
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    className={`field ${errors.name ? 'field-error' : ''}`}
                                    placeholder="Contoh: Es Kopi Susu Gula Aren"
                                />
                                {errors.name ? (
                                    <p className="mt-1.5 text-xs font-medium text-red-600">
                                        {errors.name}
                                    </p>
                                ) : null}
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label htmlFor="price" className="label">
                                        Harga normal
                                    </label>
                                    <div className="relative">
                                        <span className="absolute inset-y-0 left-3.5 flex items-center text-sm text-muted">
                                            Rp
                                        </span>
                                        <input
                                            id="price"
                                            name="price"
                                            type="number"
                                            inputMode="numeric"
                                            min={500}
                                            step={1}
                                            required
                                            value={data.price}
                                            onChange={(e) => setData('price', e.target.value)}
                                            className={`field pl-9 tabular-nums ${
                                                errors.price ? 'field-error' : ''
                                            }`}
                                            placeholder="18000"
                                        />
                                    </div>
                                    {errors.price ? (
                                        <p className="mt-1.5 text-xs font-medium text-red-600">
                                            {errors.price}
                                        </p>
                                    ) : null}
                                </div>

                                <div>
                                    <span className="label">Harga promo</span>
                                    <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line px-3.5 py-2.5 text-sm">
                                        <input
                                            type="checkbox"
                                            name="is_promo"
                                            checked={data.is_promo}
                                            onChange={(e) => setData('is_promo', e.target.checked)}
                                            className="h-4 w-4 rounded border-line-strong text-brand focus:ring-brand/20"
                                        />
                                        Sedang promo
                                    </label>
                                    {data.is_promo ? (
                                        <div className="mt-3">
                                            <label htmlFor="discount_price" className="sr-only">
                                                Nominal harga promo
                                            </label>
                                            <div className="relative">
                                                <span className="absolute inset-y-0 left-3.5 flex items-center text-sm text-muted">
                                                    Rp
                                                </span>
                                                <input
                                                    id="discount_price"
                                                    name="discount_price"
                                                    type="number"
                                                    inputMode="numeric"
                                                    min={100}
                                                    step={1}
                                                    aria-label="Nominal harga promo"
                                                    value={data.discount_price}
                                                    onChange={(e) =>
                                                        setData('discount_price', e.target.value)
                                                    }
                                                    className={`field pl-9 tabular-nums ${
                                                        errors.discount_price ? 'field-error' : ''
                                                    }`}
                                                    placeholder="12000"
                                                />
                                            </div>
                                            {errors.discount_price ? (
                                                <p className="mt-1.5 text-xs font-medium text-red-600">
                                                    {errors.discount_price}
                                                </p>
                                            ) : null}
                                            <p className="hint">
                                                Harga promo harus lebih murah dari harga normal.
                                            </p>
                                        </div>
                                    ) : null}
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-3">
                                <div>
                                    <label htmlFor="stock" className="label">
                                        Stok (opsional)
                                    </label>
                                    <input
                                        id="stock"
                                        name="stock"
                                        type="number"
                                        inputMode="numeric"
                                        min={0}
                                        step={1}
                                        value={data.stock ?? ''}
                                        onChange={(e) => setData('stock', e.target.value)}
                                        className={`field tabular-nums ${
                                            errors.stock ? 'field-error' : ''
                                        }`}
                                        placeholder="Kosongkan bila tak dilacak"
                                    />
                                    {errors.stock ? (
                                        <p className="mt-1.5 text-xs font-medium text-red-600">
                                            {errors.stock}
                                        </p>
                                    ) : (
                                        <p className="hint">Dipakai kasir untuk cegah stok minus.</p>
                                    )}
                                </div>

                                <div>
                                    <label htmlFor="sku" className="label">
                                        Kode / SKU
                                    </label>
                                    <input
                                        id="sku"
                                        name="sku"
                                        type="text"
                                        maxLength={64}
                                        value={data.sku ?? ''}
                                        onChange={(e) => setData('sku', e.target.value)}
                                        className={`field ${errors.sku ? 'field-error' : ''}`}
                                        placeholder="KOPI-01"
                                    />
                                    {errors.sku ? (
                                        <p className="mt-1.5 text-xs font-medium text-red-600">
                                            {errors.sku}
                                        </p>
                                    ) : null}
                                </div>

                                <div>
                                    <label htmlFor="unit" className="label">
                                        Satuan
                                    </label>
                                    <input
                                        id="unit"
                                        name="unit"
                                        type="text"
                                        maxLength={20}
                                        value={data.unit ?? ''}
                                        onChange={(e) => setData('unit', e.target.value)}
                                        className={`field ${errors.unit ? 'field-error' : ''}`}
                                        placeholder="porsi / pcs"
                                    />
                                    {errors.unit ? (
                                        <p className="mt-1.5 text-xs font-medium text-red-600">
                                            {errors.unit}
                                        </p>
                                    ) : null}
                                </div>
                            </div>

                            <div>
                                <label htmlFor="description" className="label">
                                    Deskripsi singkat
                                </label>
                                <textarea
                                    id="description"
                                    name="description"
                                    rows={3}
                                    maxLength={300}
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                    className={`field resize-none ${
                                        errors.description ? 'field-error' : ''
                                    }`}
                                    placeholder="Bahan, porsi, atau keunggulan singkat produk."
                                />
                                {errors.description ? (
                                    <p className="mt-1.5 text-xs font-medium text-red-600">
                                        {errors.description}
                                    </p>
                                ) : null}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="space-y-5">
                    <div className="card p-5">
                        <h2 className="font-display text-base font-bold">Pratinjau di etalase</h2>
                        <p className="mt-0.5 text-xs text-muted">
                            Begini kira-kira produk ini tampil untuk pembeli.
                        </p>

                        <div className="mt-4 overflow-hidden rounded-xl border border-line">
                            <img
                                src={previewUrl || '/images/seed/hero-warung.jpg'}
                                alt="Pratinjau kartu produk"
                                className="aspect-[4/3] w-full object-cover"
                            />
                            <div className="p-3.5">
                                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                                    {profile.category_label || 'Produk'}
                                </p>
                                <p className="mt-1 text-sm font-semibold">
                                    {data.name || 'Nama produk kamu'}
                                </p>
                                <div className="mt-2 flex items-baseline gap-2">
                                    <span className="text-sm font-bold tabular-nums">
                                        {rupiah(displayFinalPrice)}
                                    </span>
                                    {data.is_promo && discountNum > 0 && priceNum > 0 ? (
                                        <span className="text-[11px] text-muted line-through tabular-nums">
                                            {rupiah(priceNum)}
                                        </span>
                                    ) : null}
                                </div>
                                <div className="mt-3 flex gap-2">
                                    <span className="btn btn-wa btn-sm flex-1 !min-h-8">
                                        <MessageCircle className="h-3.5 w-3.5" />
                                        Pesan
                                    </span>
                                </div>
                            </div>
                        </div>
                        <p className="mt-3 text-[11px] leading-relaxed text-muted">
                            Tampilan asli mengikuti tema etalase yang kamu pilih di Pengaturan toko.
                        </p>
                    </div>

                    <div className="flex flex-col gap-2">
                        <button type="submit" disabled={processing} className="btn btn-primary w-full">
                            {processing
                                ? 'Menyimpan…'
                                : editing
                                  ? 'Simpan perubahan'
                                  : 'Simpan produk'}
                        </button>
                        <Link href="/dashboard/produk" className="btn btn-ghost w-full">
                            Batal dan kembali
                        </Link>
                    </div>
                </div>
            </form>

            {editing ? (
                <div className="mt-8 rounded-2xl border border-red-200 bg-red-50/50 p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="font-display text-sm font-bold text-red-900">
                                Hapus produk ini
                            </h2>
                            <p className="mt-1 text-xs leading-relaxed text-red-800/75">
                                Produk akan hilang dari etalase. Tindakan ini tidak bisa dibatalkan.
                            </p>
                        </div>
                        {!confirmDelete ? (
                            <button
                                type="button"
                                onClick={() => setConfirmDelete(true)}
                                className="btn btn-sm shrink-0 border border-red-300 bg-white text-red-700 hover:bg-red-100"
                            >
                                Hapus produk
                            </button>
                        ) : (
                            <div className="flex shrink-0 items-center gap-2">
                                <button
                                    type="button"
                                    disabled={deleting}
                                    onClick={handleDelete}
                                    className="btn btn-sm bg-red-600 text-white hover:bg-red-700"
                                >
                                    {deleting ? 'Menghapus…' : 'Ya, hapus'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setConfirmDelete(false)}
                                    className="btn btn-sm border border-line bg-white"
                                >
                                    Batal
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            ) : null}
        </DashboardLayout>
    );
}
