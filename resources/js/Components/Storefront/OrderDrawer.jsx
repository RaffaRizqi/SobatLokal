import { useEffect, useMemo, useState } from 'react';
import { usePage } from '@inertiajs/react';
import {
    Bike,
    CheckCircle2,
    Crosshair,
    ExternalLink,
    Loader2,
    MapPin,
    Minus,
    Navigation,
    Plus,
    ShoppingBag,
    Store,
    Trash2,
    X,
} from 'lucide-react';
import { rupiah } from '../../lib/format';

const OJOL_FEE = 10000;

function getCsrfHeaders() {
    const xsrfCookie = document.cookie
        .split('; ')
        .find((row) => row.startsWith('XSRF-TOKEN='))
        ?.split('=')[1];
    const xsrfToken = xsrfCookie ? decodeURIComponent(xsrfCookie) : '';
    const csrf =
        document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') ?? '';

    const headers = {
        Accept: 'application/json',
        'Content-Type': 'application/json',
    };
    if (xsrfToken) {
        headers['X-XSRF-TOKEN'] = xsrfToken;
    } else if (csrf) {
        headers['X-CSRF-TOKEN'] = csrf;
    }
    return headers;
}

export default function OrderDrawer({
    open,
    onClose,
    umkm,
    items = [],
    onUpdateQuantity,
    onRemoveItem,
    onClearCart,
}) {
    const { auth } = usePage().props;
    const [deliveryType, setDeliveryType] = useState('takeaway');
    const [customerName, setCustomerName] = useState(auth?.user?.name || '');
    const [customerPhone, setCustomerPhone] = useState('');
    const [deliveryAddress, setDeliveryAddress] = useState('');
    const [deliveryLat, setDeliveryLat] = useState(null);
    const [deliveryLng, setDeliveryLng] = useState(null);
    const [notes, setNotes] = useState('');

    const [locating, setLocating] = useState(false);
    const [locationError, setLocationError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const [confirmedOrder, setConfirmedOrder] = useState(null);

    useEffect(() => {
        if (!open) return undefined;
        const onKeyDown = (event) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [open, onClose]);

    const subtotal = useMemo(
        () =>
            items.reduce(
                (sum, item) => sum + Number(item.product.final_price || 0) * item.quantity,
                0,
            ),
        [items],
    );
    const deliveryFee = deliveryType === 'ojol' && items.length > 0 ? OJOL_FEE : 0;
    const total = subtotal + deliveryFee;

    const handleUseGps = () => {
        setLocationError('');
        if (!navigator.geolocation) {
            setLocationError(
                'Browser tidak mendukung deteksi lokasi GPS. Silakan tulis alamat lengkap secara manual.',
            );
            return;
        }
        setLocating(true);
        navigator.geolocation.getCurrentPosition(
            (position) => {
                setDeliveryLat(Number(position.coords.latitude.toFixed(7)));
                setDeliveryLng(Number(position.coords.longitude.toFixed(7)));
                setLocating(false);
            },
            () => {
                setLocationError(
                    'Gagal mengambil titik GPS. Pastikan izin lokasi aktif atau isi alamat pengiriman secara manual.',
                );
                setLocating(false);
            },
            { enableHighAccuracy: true, timeout: 10000 },
        );
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (items.length === 0 || submitting) return;

        setSubmitError('');
        setFieldErrors({});
        setSubmitting(true);

        const isPathStorefront =
            typeof window !== 'undefined' && window.location.pathname.startsWith('/toko/');
        const orderUrl = isPathStorefront ? `/toko/${umkm.slug}/order` : '/order';

        try {
            const response = await fetch(orderUrl, {
                method: 'POST',
                headers: getCsrfHeaders(),
                credentials: 'same-origin',
                body: JSON.stringify({
                    customer_name: customerName.trim(),
                    customer_phone: customerPhone.trim(),
                    delivery_type: deliveryType,
                    delivery_address:
                        deliveryType === 'ojol' ? deliveryAddress.trim() : null,
                    delivery_lat: deliveryType === 'ojol' ? deliveryLat : null,
                    delivery_lng: deliveryType === 'ojol' ? deliveryLng : null,
                    notes: notes.trim() || null,
                    items: items.map((item) => ({
                        product_id: item.product.id,
                        quantity: item.quantity,
                    })),
                }),
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                if (response.status === 422 && data.errors) {
                    setFieldErrors(data.errors);
                }
                setSubmitError(
                    data.message || 'Pesanan belum bisa diproses. Periksa kembali data kamu.',
                );
                setSubmitting(false);
                return;
            }

            const order = data.order || data;
            setConfirmedOrder({
                ...order,
                fallbackItems: items.map((item) => ({
                    product_name: item.product.name,
                    quantity: item.quantity,
                    line_total: Number(item.product.final_price || 0) * item.quantity,
                })),
            });
            onClearCart?.();
        } catch {
            setSubmitError('Koneksi bermasalah. Coba kirim pesanan beberapa saat lagi.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleClose = () => {
        if (confirmedOrder) {
            setConfirmedOrder(null);
        }
        onClose();
    };

    if (!open) {
        return null;
    }

    const orderItems = confirmedOrder?.items?.length
        ? confirmedOrder.items
        : confirmedOrder?.fallbackItems || [];

    const waConfirmHref = (() => {
        if (!confirmedOrder) return umkm.wa_link;
        const deliveryLabel =
            confirmedOrder.delivery_type === 'ojol'
                ? 'Antar Ojol (Gojek / Grab / Kurir)'
                : 'Ambil Sendiri (Take Away)';
        const itemLines = orderItems
            .map((item) => `- ${item.quantity}x ${item.product_name} (${rupiah(item.line_total)})`)
            .join('\n');
        const message = [
            `Halo ${umkm.shop_name}, saya sudah membuat pesanan via web SobatLokal:`,
            `Kode Pesanan: ${confirmedOrder.order_code}`,
            `Nama: ${confirmedOrder.customer_name || customerName}`,
            `Pengambilan: ${deliveryLabel}`,
            itemLines,
            `Total: ${rupiah(confirmedOrder.total)}`,
            notes.trim() ? `Catatan: ${notes.trim()}` : null,
        ]
            .filter(Boolean)
            .join('\n');

        if (umkm.wa_number_clean) {
            return `https://wa.me/${umkm.wa_number_clean}?text=${encodeURIComponent(message)}`;
        }
        return umkm.wa_link;
    })();

    const mapPreviewHref =
        deliveryLat !== null && deliveryLng !== null
            ? `https://www.google.com/maps?q=${deliveryLat},${deliveryLng}`
            : null;

    return (
        <div
            className="fixed inset-0 z-[85] flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label="Keranjang dan checkout pesanan"
        >
            <div
                className="fixed inset-0 bg-ink/55 backdrop-blur-xs transition-opacity"
                onClick={handleClose}
            />

            <div className="relative flex h-full w-full max-w-md flex-col bg-white text-ink shadow-lift">
                <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                    <div className="flex items-center gap-2.5">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                            <ShoppingBag className="h-5 w-5" />
                        </span>
                        <div>
                            <h2 className="font-display text-base font-bold leading-tight">
                                {confirmedOrder ? 'Pesanan Diterima' : 'Keranjang Pesanan'}
                            </h2>
                            <p className="text-xs text-muted">{umkm.shop_name}</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line text-muted transition hover:border-ink/30 hover:text-ink"
                        aria-label="Tutup keranjang"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {confirmedOrder ? (
                    <div className="scroll-thin flex-1 overflow-y-auto px-5 py-6">
                        <div className="rounded-2xl border border-line bg-canvas p-5 text-center">
                            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">
                                <CheckCircle2 className="h-6 w-6" />
                            </span>
                            <p className="mt-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                                Pesanan berhasil dibuat
                            </p>
                            <p className="mt-1 font-display text-2xl font-extrabold tracking-tight text-ink">
                                {confirmedOrder.order_code}
                            </p>
                            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-ink shadow-xs">
                                {confirmedOrder.delivery_type === 'ojol' ? (
                                    <>
                                        <Bike className="h-3.5 w-3.5 text-brand" />
                                        Antar Ojol
                                    </>
                                ) : (
                                    <>
                                        <Store className="h-3.5 w-3.5 text-brand" />
                                        Take Away
                                    </>
                                )}
                            </div>
                        </div>

                        <div className="mt-5 rounded-2xl border border-line bg-white p-4">
                            <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
                                Rincian Pesanan
                            </p>
                            <ul className="mt-3 divide-y divide-line">
                                {orderItems.map((item, idx) => (
                                    <li
                                        key={`${item.product_name}-${idx}`}
                                        className="flex items-center justify-between gap-3 py-2.5 text-sm"
                                    >
                                        <span className="text-ink-soft">
                                            <strong className="font-semibold text-ink">
                                                {item.quantity}x
                                            </strong>{' '}
                                            {item.product_name}
                                        </span>
                                        <span className="shrink-0 font-semibold tabular-nums text-ink">
                                            {rupiah(item.line_total)}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                            <div className="mt-3 space-y-1.5 border-t border-line pt-3 text-xs text-muted">
                                <div className="flex justify-between">
                                    <span>Subtotal</span>
                                    <span className="tabular-nums text-ink">
                                        {rupiah(confirmedOrder.subtotal ?? subtotal)}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span>
                                        {confirmedOrder.delivery_type === 'ojol'
                                            ? 'Ongkos Antar Ojol'
                                            : 'Ambil Sendiri'}
                                    </span>
                                    <span className="tabular-nums text-ink">
                                        {rupiah(
                                            confirmedOrder.delivery_fee ??
                                                (confirmedOrder.delivery_type === 'ojol'
                                                    ? OJOL_FEE
                                                    : 0),
                                        )}
                                    </span>
                                </div>
                                <div className="flex justify-between pt-1.5 text-sm font-bold text-ink">
                                    <span>Total Pembayaran</span>
                                    <span className="tabular-nums text-brand">
                                        {rupiah(confirmedOrder.total)}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="mt-5 space-y-2.5">
                            <a
                                href={waConfirmHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-primary w-full whitespace-nowrap"
                            >
                                Kirim Info ke WhatsApp Toko
                                <ExternalLink className="h-4 w-4 shrink-0" />
                            </a>
                            <button
                                type="button"
                                onClick={handleClose}
                                className="btn btn-outline w-full whitespace-nowrap"
                            >
                                Kembali ke Etalase
                            </button>
                        </div>
                    </div>
                ) : items.length === 0 ? (
                    <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-canvas text-muted">
                            <ShoppingBag className="h-6 w-6" />
                        </span>
                        <h3 className="mt-4 font-display text-lg font-bold">
                            Keranjang masih kosong
                        </h3>
                        <p className="mt-1.5 max-w-xs text-sm text-muted">
                            Pilih produk dari katalog untuk langsung memesan secara online.
                        </p>
                        <button
                            type="button"
                            onClick={handleClose}
                            className="btn btn-outline mt-5 whitespace-nowrap"
                        >
                            Lihat Katalog
                        </button>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
                        <div className="scroll-thin flex-1 space-y-5 overflow-y-auto px-5 py-5">
                            <div>
                                <div className="flex items-center justify-between">
                                    <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
                                        Item Dipilih ({items.length})
                                    </h3>
                                </div>
                                <ul className="mt-2.5 divide-y divide-line rounded-2xl border border-line bg-white">
                                    {items.map(({ product, quantity }) => (
                                        <li
                                            key={product.id}
                                            className="flex items-center gap-3 p-3"
                                        >
                                            <img
                                                src={
                                                    product.image_url ||
                                                    '/images/seed/hero-warung.jpg'
                                                }
                                                alt={product.name}
                                                className="h-14 w-14 shrink-0 rounded-xl object-cover"
                                            />
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-semibold text-ink">
                                                    {product.name}
                                                </p>
                                                <p className="mt-0.5 text-xs font-bold tabular-nums text-brand">
                                                    {rupiah(product.final_price)}
                                                </p>
                                            </div>
                                            <div className="flex shrink-0 items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onUpdateQuantity(
                                                            product.id,
                                                            quantity - 1,
                                                        )
                                                    }
                                                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-line text-ink hover:bg-canvas"
                                                    aria-label={`Kurangi ${product.name}`}
                                                >
                                                    <Minus className="h-3.5 w-3.5" />
                                                </button>
                                                <span className="w-7 text-center text-sm font-bold tabular-nums">
                                                    {quantity}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onUpdateQuantity(
                                                            product.id,
                                                            quantity + 1,
                                                        )
                                                    }
                                                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-line text-ink hover:bg-canvas"
                                                    aria-label={`Tambah ${product.name}`}
                                                >
                                                    <Plus className="h-3.5 w-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => onRemoveItem(product.id)}
                                                    className="flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:bg-red-50 hover:text-red-600"
                                                    aria-label={`Hapus ${product.name}`}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div>
                                <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
                                    Metode Pengambilan
                                </h3>
                                <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                                    <button
                                        type="button"
                                        onClick={() => setDeliveryType('takeaway')}
                                        className={`flex min-h-11 flex-col items-start rounded-2xl border p-3.5 text-left transition ${
                                            deliveryType === 'takeaway'
                                                ? 'border-brand bg-brand-soft text-ink'
                                                : 'border-line bg-white text-ink-soft hover:border-line-strong'
                                        }`}
                                    >
                                        <span className="flex items-center gap-1.5 text-xs font-bold">
                                            <Store className="h-4 w-4 text-brand" />
                                            Ambil Sendiri
                                        </span>
                                        <span className="mt-1 text-[11px] font-semibold text-muted">
                                            Take Away · Rp0
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setDeliveryType('ojol')}
                                        className={`flex min-h-11 flex-col items-start rounded-2xl border p-3.5 text-left transition ${
                                            deliveryType === 'ojol'
                                                ? 'border-brand bg-brand-soft text-ink'
                                                : 'border-line bg-white text-ink-soft hover:border-line-strong'
                                        }`}
                                    >
                                        <span className="flex items-center gap-1.5 text-xs font-bold">
                                            <Bike className="h-4 w-4 text-brand" />
                                            Antar Ojol
                                        </span>
                                        <span className="mt-1 text-[11px] font-semibold text-muted">
                                            Gojek/Grab · +Rp10.000
                                        </span>
                                    </button>
                                </div>

                                {deliveryType === 'takeaway' ? (
                                    <div className="mt-3 rounded-2xl border border-line bg-canvas p-3.5 text-xs">
                                        <p className="font-semibold text-ink">Alamat Toko</p>
                                        <p className="mt-1 leading-relaxed text-muted">
                                            {umkm.address || 'Lihat rute toko di Google Maps.'}
                                        </p>
                                        {umkm.maps_route_url ? (
                                            <a
                                                href={umkm.maps_route_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="mt-2.5 inline-flex min-h-11 items-center gap-1.5 font-semibold text-brand hover:underline"
                                            >
                                                <Navigation className="h-3.5 w-3.5" />
                                                Buka Rute Google Maps
                                            </a>
                                        ) : null}
                                    </div>
                                ) : (
                                    <div className="mt-3 space-y-2.5 rounded-2xl border border-line bg-canvas p-3.5">
                                        <div>
                                            <label
                                                htmlFor="order-delivery-address"
                                                className="block text-xs font-semibold text-ink"
                                            >
                                                Alamat Pengiriman *
                                            </label>
                                            <textarea
                                                id="order-delivery-address"
                                                rows={2}
                                                required
                                                value={deliveryAddress}
                                                onChange={(e) =>
                                                    setDeliveryAddress(e.target.value)
                                                }
                                                placeholder="Contoh: Jl. Merdeka No. 12, depan gerbang biru"
                                                className="mt-1.5 w-full rounded-xl border border-line-strong bg-white px-3 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none"
                                            />
                                            {fieldErrors.delivery_address ? (
                                                <p className="mt-1 text-xs text-red-600">
                                                    {fieldErrors.delivery_address[0]}
                                                </p>
                                            ) : null}
                                        </div>

                                        <button
                                            type="button"
                                            onClick={handleUseGps}
                                            disabled={locating}
                                            className="btn btn-outline btn-sm min-h-11 w-full whitespace-nowrap"
                                        >
                                            {locating ? (
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                            ) : (
                                                <Crosshair className="h-4 w-4 text-brand" />
                                            )}
                                            {locating
                                                ? 'Mendeteksi lokasi...'
                                                : 'Gunakan Lokasi Saya (GPS)'}
                                        </button>

                                        {locationError ? (
                                            <p className="text-xs text-red-600">
                                                {locationError}
                                            </p>
                                        ) : null}

                                        {mapPreviewHref ? (
                                            <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-white px-3 py-2 text-xs">
                                                <span className="flex items-center gap-1.5 truncate text-muted">
                                                    <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" />
                                                    <span className="truncate tabular-nums">
                                                        {deliveryLat}, {deliveryLng}
                                                    </span>
                                                </span>
                                                <a
                                                    href={mapPreviewHref}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex min-h-11 shrink-0 items-center gap-1 font-semibold text-brand hover:underline"
                                                >
                                                    Lihat Peta
                                                    <ExternalLink className="h-3 w-3" />
                                                </a>
                                            </div>
                                        ) : null}
                                    </div>
                                )}
                            </div>

                            <div className="space-y-3">
                                <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
                                    Data Pemesan
                                </h3>
                                <div>
                                    <label
                                        htmlFor="order-customer-name"
                                        className="block text-xs font-semibold text-ink"
                                    >
                                        Nama Lengkap *
                                    </label>
                                    <input
                                        id="order-customer-name"
                                        type="text"
                                        required
                                        maxLength={100}
                                        value={customerName}
                                        onChange={(e) => setCustomerName(e.target.value)}
                                        placeholder="Nama kamu"
                                        className="mt-1.5 min-h-11 w-full rounded-xl border border-line-strong bg-white px-3.5 py-2 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none"
                                    />
                                    {fieldErrors.customer_name ? (
                                        <p className="mt-1 text-xs text-red-600">
                                            {fieldErrors.customer_name[0]}
                                        </p>
                                    ) : null}
                                </div>
                                <div>
                                    <label
                                        htmlFor="order-customer-phone"
                                        className="block text-xs font-semibold text-ink"
                                    >
                                        Nomor WhatsApp *
                                    </label>
                                    <input
                                        id="order-customer-phone"
                                        type="tel"
                                        required
                                        maxLength={25}
                                        value={customerPhone}
                                        onChange={(e) => setCustomerPhone(e.target.value)}
                                        placeholder="Contoh: 081234567890"
                                        className="mt-1.5 min-h-11 w-full rounded-xl border border-line-strong bg-white px-3.5 py-2 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none"
                                    />
                                    {fieldErrors.customer_phone ? (
                                        <p className="mt-1 text-xs text-red-600">
                                            {fieldErrors.customer_phone[0]}
                                        </p>
                                    ) : null}
                                </div>
                                <div>
                                    <label
                                        htmlFor="order-notes"
                                        className="block text-xs font-semibold text-ink"
                                    >
                                        Catatan (opsional)
                                    </label>
                                    <input
                                        id="order-notes"
                                        type="text"
                                        maxLength={500}
                                        value={notes}
                                        onChange={(e) => setNotes(e.target.value)}
                                        placeholder="Misal: tidak pedas, sambal dipisah"
                                        className="mt-1.5 min-h-11 w-full rounded-xl border border-line-strong bg-white px-3.5 py-2 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none"
                                    />
                                </div>
                            </div>

                            {submitError ? (
                                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                                    {submitError}
                                </div>
                            ) : null}
                        </div>

                        <div className="border-t border-line bg-white px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
                            <div className="space-y-1 text-xs text-muted">
                                <div className="flex justify-between">
                                    <span>Subtotal</span>
                                    <span className="tabular-nums text-ink">
                                        {rupiah(subtotal)}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span>
                                        {deliveryType === 'ojol'
                                            ? 'Ongkos Antar Ojol'
                                            : 'Ambil Sendiri'}
                                    </span>
                                    <span className="tabular-nums text-ink">
                                        {rupiah(deliveryFee)}
                                    </span>
                                </div>
                                <div className="flex justify-between pt-1 text-sm font-bold text-ink">
                                    <span>Total</span>
                                    <span className="tabular-nums text-brand">
                                        {rupiah(total)}
                                    </span>
                                </div>
                            </div>
                            <button
                                type="submit"
                                disabled={submitting}
                                className="btn btn-primary mt-3 w-full whitespace-nowrap"
                            >
                                {submitting ? (
                                    <>
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        Mengirim pesanan...
                                    </>
                                ) : (
                                    'Kirim Pesanan'
                                )}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}
