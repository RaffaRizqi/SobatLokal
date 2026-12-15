import { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Banknote,
    Calculator,
    Minus,
    Plus,
    QrCode,
    Search,
    ShoppingCart,
    Trash2,
    Wallet,
    X,
} from 'lucide-react';
import KasirLayout from '../../../Components/KasirLayout';
import { rupiah } from '../../../lib/format';

const METHOD_META = {
    cash: { label: 'Tunai', icon: Banknote },
    qris: { label: 'QRIS', icon: QrCode },
    transfer: { label: 'Transfer', icon: Wallet },
    ewallet: { label: 'E-wallet', icon: Wallet },
    lainnya: { label: 'Lainnya', icon: Wallet },
};

const QUICK_CASH = [0, 50000, 100000];

export default function KasirIndex({
    profile,
    products = [],
    sales = [],
    summary = {},
    date,
    isToday = true,
    paymentMethods = [],
    isKasirRole = false,
    canManageStore = true,
}) {
    const { errors, auth } = usePage().props;
    const isKasir = isKasirRole || auth?.user?.role === 'kasir';
    const canManage = canManageStore && !isKasir;
    const [query, setQuery] = useState('');
    const [cart, setCart] = useState([]);
    const [discount, setDiscount] = useState('');
    const [method, setMethod] = useState('cash');
    const [paid, setPaid] = useState('');
    const [customerName, setCustomerName] = useState('');
    const [note, setNote] = useState('');
    const [sheetOpen, setSheetOpen] = useState(false);
    const [notice, setNotice] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const searchRef = useRef(null);

    const filtered = useMemo(() => {
        const needle = query.trim().toLowerCase();
        if (!needle) return products;

        return products.filter(
            (product) =>
                product.name.toLowerCase().includes(needle) ||
                (product.sku && product.sku.toLowerCase() === needle),
        );
    }, [products, query]);

    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const discountValue = Math.min(Number(discount) || 0, subtotal);
    const total = subtotal - discountValue;
    const paidValue = method === 'cash' ? Number(paid) || 0 : total;
    const change = Math.max(paidValue - total, 0);
    const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

    const addToCart = (product) => {
        setNotice('');

        setCart((prev) => {
            const existing = prev.find((item) => item.product_id === product.id);
            const nextQty = (existing?.quantity ?? 0) + 1;

            if (product.stock !== null && nextQty > product.stock) {
                setNotice(
                    product.stock === 0
                        ? `Stok ${product.name} habis.`
                        : `Stok ${product.name} tinggal ${product.stock}.`,
                );
                return prev;
            }

            if (existing) {
                return prev.map((item) =>
                    item.product_id === product.id ? { ...item, quantity: nextQty } : item,
                );
            }

            return [
                ...prev,
                {
                    product_id: product.id,
                    name: product.name,
                    price: product.price,
                    quantity: 1,
                    stock: product.stock,
                    unit: product.unit,
                },
            ];
        });
    };

    const setQuantity = (productId, quantity) => {
        setCart((prev) =>
            prev.flatMap((item) => {
                if (item.product_id !== productId) return [item];
                if (quantity <= 0) return [];
                const capped =
                    item.stock !== null && quantity > item.stock ? item.stock : quantity;
                return [{ ...item, quantity: capped }];
            }),
        );
    };

    const removeItem = (productId) =>
        setCart((prev) => prev.filter((item) => item.product_id !== productId));

    const resetCart = () => {
        setCart([]);
        setDiscount('');
        setPaid('');
        setCustomerName('');
        setNote('');
        setMethod('cash');
        setNotice('');
    };

    const handleScan = (event) => {
        if (event.key !== 'Enter') return;
        const needle = query.trim().toLowerCase();
        if (!needle) return;

        const match = products.find((product) => product.sku?.toLowerCase() === needle);

        if (match) {
            addToCart(match);
            setQuery('');
        }
    };

    const submit = (event) => {
        event.preventDefault();
        if (cart.length === 0) {
            setNotice('Tambahkan minimal satu barang dulu.');
            return;
        }

        if (method === 'cash' && paidValue < total) {
            setNotice('Uang diterima masih kurang dari total tagihan.');
            return;
        }

        setSubmitting(true);
        router.post(
            '/kasir',
            {
                items: cart.map((item) => ({
                    product_id: item.product_id,
                    quantity: item.quantity,
                })),
                discount: discountValue,
                payment_method: method,
                paid_amount: method === 'cash' ? paidValue : total,
                customer_name: customerName || null,
                note: note || null,
            },
            {
                preserveScroll: true,
                onError: () => setSubmitting(false),
                onFinish: () => setSubmitting(false),
            },
        );
    };

    const summaryCards = [
        { label: 'Omzet', value: rupiah(summary.revenue ?? 0) },
        { label: 'Transaksi', value: String(summary.transactions ?? 0) },
        { label: 'Rata-rata', value: rupiah(summary.average ?? 0) },
    ];

    return (
        <KasirLayout pageTitle="Kasir" profile={profile}>
            <Head title="Kasir" />

            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <p className="eyebrow">Kasir toko</p>
                    <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                        Catat penjualan
                    </h1>
                    <p className="mt-1.5 max-w-xl text-sm text-muted">
                        Untuk transaksi di toko fisik. Pilih barang, pilih metode bayar, lalu simpan
                        struk.
                    </p>
                </div>
                <form method="get" className="flex items-center gap-2">
                    <label htmlFor="tanggal" className="sr-only">
                        Tanggal riwayat
                    </label>
                    <input
                        id="tanggal"
                        type="date"
                        name="tanggal"
                        defaultValue={date}
                        max={new Date().toISOString().slice(0, 10)}
                        className="field h-11 min-h-11 w-auto tabular-nums"
                        onChange={(event) => router.get('/kasir', { tanggal: event.target.value }, { preserveState: true, preserveScroll: true })}
                    />
                </form>
            </div>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                {summaryCards.map((card) => (
                    <div key={card.label} className="rounded-2xl border border-line bg-white px-4 py-3">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                            {card.label} {isToday ? 'hari ini' : 'di tanggal ini'}
                        </p>
                        <p className="mt-1 font-display text-xl font-extrabold tabular-nums text-ink">
                            {card.value}
                        </p>
                    </div>
                ))}
            </div>

            {errors.items || errors.paid_amount || errors.payment_method ? (
                <div className="mt-3 rounded-xl border border-brand/30 bg-brand-soft px-4 py-3 text-sm text-brand-dark">
                    {errors.items || errors.paid_amount || errors.payment_method}
                </div>
            ) : null}

            <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
                {/* Katalog */}
                <section aria-label="Katalog produk" className="min-w-0">
                    <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                        <input
                            ref={searchRef}
                            type="search"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            onKeyDown={handleScan}
                            placeholder="Cari produk atau scan/ketik SKU lalu Enter"
                            className="field h-12 min-h-12 pl-10"
                            aria-label="Cari produk atau SKU"
                        />
                    </div>

                    {notice ? (
                        <p className="mt-2 text-xs font-semibold text-brand">{notice}</p>
                    ) : null}

                    {filtered.length === 0 ? (
                        <div className="mt-3 rounded-2xl border border-dashed border-line-strong bg-white px-6 py-12 text-center">
                            <p className="font-display text-base font-bold text-ink">
                                Produk tidak ditemukan
                            </p>
                            <p className="mt-1 text-sm text-muted">
                                {canManage
                                    ? 'Tambah produk di menu Produk agar bisa dijual lewat kasir.'
                                    : 'Minta pemilik toko menambahkan produk agar bisa dijual lewat kasir.'}
                            </p>
                            {canManage ? (
                                <Link href="/dashboard/produk/tambah" className="btn btn-primary btn-sm mt-4 min-h-11">
                                    Tambah produk
                                </Link>
                            ) : null}
                        </div>
                    ) : (
                        <ul className="mt-3 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                            {filtered.map((product) => {
                                const outOfStock = product.stock !== null && product.stock <= 0;

                                return (
                                    <li key={product.id}>
                                        <button
                                            type="button"
                                            onClick={() => addToCart(product)}
                                            disabled={outOfStock}
                                            className="flex h-full w-full items-center gap-3 rounded-xl border border-line bg-white p-2.5 text-left transition-colors hover:border-brand/40 hover:bg-brand-soft/40 disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                            {product.image_url ? (
                                                <img
                                                    src={product.image_url}
                                                    alt=""
                                                    className="h-14 w-14 shrink-0 rounded-lg object-cover"
                                                    loading="lazy"
                                                />
                                            ) : (
                                                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-canvas text-muted">
                                                    <ShoppingCart className="h-5 w-5" />
                                                </span>
                                            )}
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate text-sm font-semibold text-ink">
                                                    {product.name}
                                                </span>
                                                <span className="mt-0.5 flex items-center gap-1.5 text-xs">
                                                    <span className="font-display font-bold text-ink">
                                                        {rupiah(product.price)}
                                                    </span>
                                                    {product.unit ? (
                                                        <span className="text-muted">
                                                            /{product.unit}
                                                        </span>
                                                    ) : null}
                                                </span>
                                                <span className="mt-0.5 block text-[11px] text-muted">
                                                    {product.stock === null
                                                        ? 'Stok tidak dilacak'
                                                        : outOfStock
                                                          ? 'Stok habis'
                                                          : `Sisa ${product.stock}`}
                                                    {product.sku ? ` · ${product.sku}` : ''}
                                                </span>
                                            </span>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </section>

                {/* Keranjang desktop */}
                <section
                    aria-label="Keranjang"
                    className="hidden rounded-2xl border border-line bg-white lg:block"
                >
                    <CartPanel
                        cart={cart}
                        subtotal={subtotal}
                        discount={discount}
                        setDiscount={setDiscount}
                        discountValue={discountValue}
                        total={total}
                        method={method}
                        setMethod={setMethod}
                        paymentMethods={paymentMethods}
                        paid={paid}
                        setPaid={setPaid}
                        paidValue={paidValue}
                        change={change}
                        customerName={customerName}
                        setCustomerName={setCustomerName}
                        note={note}
                        setNote={setNote}
                        profile={profile}
                        setQuantity={setQuantity}
                        removeItem={removeItem}
                        resetCart={resetCart}
                        onSubmit={submit}
                        submitting={submitting}
                        notice={notice}
                        canManage={canManage}
                        idPrefix="cart-desktop"
                    />
                </section>
            </div>

            {/* Bar keranjang mobile */}
            {itemCount > 0 ? (
                <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
                    <button
                        type="button"
                        onClick={() => setSheetOpen(true)}
                        className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl bg-ink px-4 text-white shadow-lift"
                    >
                        <span className="flex items-center gap-2 text-sm font-semibold">
                            <ShoppingCart className="h-4 w-4" />
                            Keranjang ({itemCount})
                        </span>
                        <span className="font-display text-base font-extrabold tabular-nums">
                            {rupiah(total)}
                        </span>
                    </button>
                </div>
            ) : null}

            {sheetOpen
                ? createPortal(
                    <div className="fixed inset-0 z-[80] lg:hidden">
                        <div
                            className="absolute inset-0 bg-ink/40"
                            onClick={() => setSheetOpen(false)}
                            aria-hidden="true"
                        />
                        <div
                            role="dialog"
                            aria-modal="true"
                            aria-label="Keranjang kasir"
                            className="absolute inset-x-0 bottom-0 max-h-[92vh] overflow-y-auto overscroll-contain rounded-t-2xl bg-white pb-[max(1rem,env(safe-area-inset-bottom))]"
                        >
                        <div className="flex items-center justify-between border-b border-line px-4 py-3">
                            <p className="font-display text-sm font-bold">Keranjang kasir</p>
                            <button
                                type="button"
                                onClick={() => setSheetOpen(false)}
                                className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:text-ink"
                                aria-label="Tutup keranjang"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <CartPanel
                            cart={cart}
                            subtotal={subtotal}
                            discount={discount}
                            setDiscount={setDiscount}
                            discountValue={discountValue}
                            total={total}
                            method={method}
                            setMethod={setMethod}
                            paymentMethods={paymentMethods}
                            paid={paid}
                            setPaid={setPaid}
                            paidValue={paidValue}
                            change={change}
                            customerName={customerName}
                            setCustomerName={setCustomerName}
                            note={note}
                            setNote={setNote}
                            profile={profile}
                            setQuantity={setQuantity}
                            removeItem={removeItem}
                            resetCart={resetCart}
                            onSubmit={submit}
                            submitting={submitting}
                            notice={notice}
                            canManage={canManage}
                            compact
                            idPrefix="cart-mobile"
                        />
                        </div>
                    </div>,
                    document.body,
                )
                : null}

            {/* Riwayat */}
            <section className="mt-8" aria-label="Riwayat transaksi">
                <div className="flex items-baseline justify-between gap-3">
                    <h2 className="font-display text-lg font-bold">
                        Riwayat {isToday ? 'hari ini' : 'tanggal ini'}
                    </h2>
                    <p className="text-xs text-muted">{sales.length} transaksi</p>
                </div>

                {summary.methods?.length ? (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                        {summary.methods.map((row) => (
                            <span
                                key={row.method}
                                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-[11px] font-semibold text-ink-soft"
                            >
                                {row.label}
                                <span className="tabular-nums text-muted">
                                    {row.count}× · {rupiah(row.total)}
                                </span>
                            </span>
                        ))}
                    </div>
                ) : null}

                {sales.length === 0 ? (
                    <div className="mt-3 rounded-2xl border border-dashed border-line-strong bg-white px-6 py-12 text-center">
                        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">
                            <Calculator className="h-5 w-5" />
                        </span>
                        <p className="mt-3 font-display text-base font-bold text-ink">
                            Belum ada transaksi {isToday ? 'hari ini' : 'di tanggal ini'}
                        </p>
                        <p className="mt-1 text-sm text-muted">
                            Pilih produk di katalog untuk mulai mencatat penjualan.
                        </p>
                    </div>
                ) : (
                    <ul className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
                        {sales.map((sale) => (
                            <li key={sale.id} className="flex items-start gap-3 px-4 py-3.5">
                                <div className="min-w-0 flex-1">
                                    <p className="font-display text-sm font-bold">
                                        {sale.sale_code}
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-muted">
                                        {sale.sold_time} · {sale.items_count} item ·{' '}
                                        {sale.payment_label}
                                        {sale.customer_name ? ` · ${sale.customer_name}` : ''}
                                    </p>
                                </div>
                                <div className="shrink-0 text-right">
                                    <p className="font-display text-sm font-extrabold tabular-nums">
                                        {rupiah(sale.total)}
                                    </p>
                                    <div className="mt-1 flex items-center justify-end gap-2">
                                        <Link
                                            href={`/kasir/${sale.id}/struk`}
                                            className="inline-flex min-h-11 items-center text-[11px] font-semibold text-brand hover:underline"
                                        >
                                            Struk
                                        </Link>
                                        {sale.can_void ? (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (
                                                        window.confirm(
                                                            `Batalkan ${sale.sale_code}? Stok akan dikembalikan.`,
                                                        )
                                                    ) {
                                                        router.delete(
                                                            `/kasir/${sale.id}`,
                                                            { preserveScroll: true },
                                                        );
                                                    }
                                                }}
                                                className="inline-flex min-h-11 items-center text-[11px] font-semibold text-muted hover:text-brand"
                                            >
                                                Batalkan
                                            </button>
                                        ) : null}
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}

                {summary.best_sellers?.length ? (
                    <div className="mt-4 rounded-2xl border border-line bg-white p-4">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                            Produk terlaris
                        </p>
                        <ul className="mt-2 space-y-1.5">
                            {summary.best_sellers.map((row) => (
                                <li
                                    key={row.name}
                                    className="flex items-center justify-between gap-3 text-sm"
                                >
                                    <span className="truncate text-ink">{row.name}</span>
                                    <span className="shrink-0 text-xs text-muted tabular-nums">
                                        {row.quantity}× · {rupiah(row.revenue)}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                ) : null}
            </section>
        </KasirLayout>
    );
}

function CartPanel({
    cart,
    subtotal,
    discount,
    setDiscount,
    discountValue,
    total,
    method,
    setMethod,
    paymentMethods,
    paid,
    setPaid,
    paidValue,
    change,
    customerName,
    setCustomerName,
    note,
    setNote,
    profile,
    setQuantity,
    removeItem,
    resetCart,
    onSubmit,
    submitting,
    notice,
    canManage = true,
    compact = false,
    idPrefix = 'cart',
}) {
    return (
        <form onSubmit={onSubmit} className={compact ? 'p-4' : 'p-4'}>
            <div className="flex items-center justify-between">
                <p className="font-display text-sm font-bold text-ink">
                    Keranjang{' '}
                    <span className="font-normal text-muted">
                        ({cart.reduce((sum, item) => sum + item.quantity, 0)})
                    </span>
                </p>
                {cart.length > 0 ? (
                    <button
                        type="button"
                        onClick={resetCart}
                        className="inline-flex min-h-11 items-center gap-1 text-[11px] font-semibold text-muted hover:text-brand"
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                        Kosongkan
                    </button>
                ) : null}
            </div>

            {cart.length === 0 ? (
                <p className="mt-3 rounded-xl border border-dashed border-line px-3 py-6 text-center text-xs text-muted">
                    Belum ada barang. Ketuk produk di katalog untuk menambah.
                </p>
            ) : (
                <ul className="mt-2 divide-y divide-line">
                    {cart.map((item) => (
                        <li key={item.product_id} className="py-2.5">
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-medium text-ink">
                                        {item.name}
                                    </p>
                                    <p className="text-[11px] text-muted tabular-nums">
                                        {rupiah(item.price)}
                                        {item.unit ? ` /${item.unit}` : ''}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => removeItem(item.product_id)}
                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted hover:text-brand"
                                    aria-label={`Hapus ${item.name}`}
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                            <div className="mt-1.5 flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setQuantity(item.product_id, item.quantity - 1)
                                        }
                                        className="flex h-11 w-11 items-center justify-center rounded-lg border border-line text-ink hover:bg-canvas"
                                        aria-label={`Kurangi ${item.name}`}
                                    >
                                        <Minus className="h-4 w-4" />
                                    </button>
                                    <span className="w-9 text-center font-display text-sm font-bold tabular-nums">
                                        {item.quantity}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setQuantity(item.product_id, item.quantity + 1)
                                        }
                                        disabled={
                                            item.stock !== null && item.quantity >= item.stock
                                        }
                                        className="flex h-11 w-11 items-center justify-center rounded-lg border border-line text-ink hover:bg-canvas disabled:opacity-40"
                                        aria-label={`Tambah ${item.name}`}
                                    >
                                        <Plus className="h-4 w-4" />
                                    </button>
                                </div>
                                <span className="font-display text-sm font-bold tabular-nums">
                                    {rupiah(item.price * item.quantity)}
                                </span>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            <div className="mt-3 space-y-2 border-t border-line pt-3 text-sm">
                <div className="flex items-center justify-between">
                    <span className="text-muted">Subtotal</span>
                    <span className="tabular-nums">{rupiah(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                    <label htmlFor={`${idPrefix}-diskon`} className="text-muted">
                        Diskon
                    </label>
                    <input
                        id={`${idPrefix}-diskon`}
                        inputMode="numeric"
                        value={discount}
                        onChange={(event) =>
                            setDiscount(event.target.value.replace(/\D/g, '').slice(0, 9))
                        }
                        placeholder="0"
                        className="field h-11 min-h-11 w-28 text-right tabular-nums"
                    />
                </div>
                <div className="flex items-center justify-between border-t border-line pt-2">
                    <span className="font-semibold">Total</span>
                    <span className="font-display text-xl font-extrabold tabular-nums">
                        {rupiah(total)}
                    </span>
                </div>
            </div>

            <div className="mt-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                    Metode bayar
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {(paymentMethods.length ? paymentMethods : Object.entries(METHOD_META).map(([value, meta]) => ({ value, label: meta.label }))).map(
                        (option) => {
                            const Icon = METHOD_META[option.value]?.icon ?? Wallet;
                            const active = method === option.value;

                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => {
                                        setMethod(option.value);
                                        if (option.value !== 'cash') setPaid('');
                                    }}
                                    aria-pressed={active}
                                    className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                                        active
                                            ? 'border-brand bg-brand text-white'
                                            : 'border-line bg-white text-ink-soft hover:border-brand/40'
                                    }`}
                                >
                                    <Icon className="h-3.5 w-3.5" />
                                    {option.label}
                                </button>
                            );
                        },
                    )}
                </div>
            </div>

            {method === 'cash' ? (
                <div className="mt-3">
                    <label htmlFor={`${idPrefix}-dibayar`} className="label">
                        Uang diterima
                    </label>
                    <input
                        id={`${idPrefix}-dibayar`}
                        inputMode="numeric"
                        value={paid}
                        onChange={(event) =>
                            setPaid(event.target.value.replace(/\D/g, '').slice(0, 10))
                        }
                        placeholder={String(total)}
                        className="field h-12 min-h-12 text-right font-display text-lg font-bold tabular-nums"
                    />
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <button
                            type="button"
                            onClick={() => setPaid(String(total))}
                            className="inline-flex min-h-11 items-center rounded-lg border border-line px-3 text-xs font-semibold hover:border-brand/40"
                        >
                            Uang pas
                        </button>
                        {QUICK_CASH.filter((amount) => amount > 0).map((amount) => (
                            <button
                                key={amount}
                                type="button"
                                onClick={() => setPaid(String(amount))}
                                className="inline-flex min-h-11 items-center rounded-lg border border-line px-3 text-xs font-semibold tabular-nums hover:border-brand/40"
                            >
                                {rupiah(amount)}
                            </button>
                        ))}
                    </div>
                    <div className="mt-2 flex items-center justify-between text-sm">
                        <span className="text-muted">Kembalian</span>
                        <span className="font-display text-base font-bold tabular-nums">
                            {rupiah(change)}
                        </span>
                    </div>
                </div>
            ) : null}

            {method === 'qris' ? (
                <div className="mt-3 rounded-xl border border-line bg-canvas p-3 text-center">
                    {profile?.qris_url ? (
                        <img
                            src={profile.qris_url}
                            alt="QRIS toko"
                            className="mx-auto h-40 w-40 rounded-lg bg-white object-contain p-1"
                        />
                    ) : canManage ? (
                        <p className="text-xs text-muted">
                            Belum ada gambar QRIS. Unggah di{' '}
                            <Link href="/dashboard/pengaturan" className="font-semibold text-brand hover:underline">
                                Pengaturan
                            </Link>
                            .
                        </p>
                    ) : (
                        <p className="text-xs text-muted">
                            Belum ada gambar QRIS. Minta pemilik toko mengunggahnya di Pengaturan.
                        </p>
                    )}
                    <p className="mt-1.5 text-[11px] text-muted">
                        Aplikasi hanya mencatat metode bayar, tidak memproses pembayaran.
                    </p>
                </div>
            ) : null}

            <details className="mt-3">
                <summary className="inline-flex min-h-11 cursor-pointer items-center text-xs font-semibold text-muted hover:text-ink">
                    Tambah catatan / nama pembeli
                </summary>
                <div className="mt-2 space-y-2">
                    <input
                        value={customerName}
                        onChange={(event) => setCustomerName(event.target.value.slice(0, 100))}
                        placeholder="Nama pembeli (opsional)"
                        className="field h-11 min-h-11"
                    />
                    <input
                        value={note}
                        onChange={(event) => setNote(event.target.value.slice(0, 255))}
                        placeholder="Catatan (opsional)"
                        className="field h-11 min-h-11"
                    />
                </div>
            </details>

            {notice ? (
                <p className="mt-2 text-xs font-semibold text-brand">{notice}</p>
            ) : null}

            <button
                type="submit"
                disabled={submitting || cart.length === 0}
                className="btn btn-primary mt-4 min-h-12 w-full justify-center text-base"
            >
                {submitting ? 'Menyimpan…' : `Simpan · ${rupiah(total)}`}
            </button>
        </form>
    );
}
