import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Banknote,
    Calculator,
    History,
    Minus,
    Plus,
    QrCode,
    Search,
    ShoppingBag,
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
    const [mobileTab, setMobileTab] = useState('kasir');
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

    useEffect(() => {
        if (!sheetOpen) return undefined;

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                setSheetOpen(false);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [sheetOpen]);

    const cartQtyByProduct = useMemo(() => {
        const map = new Map();
        cart.forEach((item) => map.set(item.product_id, item.quantity));
        return map;
    }, [cart]);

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

    const dateForm = (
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
                className="h-11 min-h-11 w-auto rounded-xl border border-line-strong bg-white px-3 text-xs font-semibold tabular-nums text-ink transition-colors focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                onChange={(event) =>
                    router.get(
                        '/kasir',
                        { tanggal: event.target.value },
                        { preserveState: true, preserveScroll: true },
                    )
                }
            />
        </form>
    );

    const summaryStrip = (
        <div className="grid grid-cols-3 divide-x divide-line overflow-hidden rounded-xl border border-line-strong bg-white">
            {summaryCards.map((card) => (
                <div key={card.label} className="min-w-0 px-3 py-3 sm:px-5 sm:py-3.5">
                    <p className="truncate text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                        {card.label} {isToday ? 'hari ini' : 'tanggal ini'}
                    </p>
                    <p className="mt-1 truncate font-display text-base font-extrabold tabular-nums text-ink sm:text-xl">
                        {card.value}
                    </p>
                </div>
            ))}
        </div>
    );

    return (
        <KasirLayout pageTitle="Kasir" profile={profile}>
            <Head title="Kasir" />

            {/* Header & segmented control */}
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="min-w-0">
                    <p className="eyebrow">Kasir toko</p>
                    <h1 className="mt-0.5 font-display text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
                        Catat penjualan
                    </h1>
                    <p className="mt-0.5 hidden text-xs text-muted lg:block">
                        Pilih produk di katalog, tentukan metode bayar, lalu simpan struk transaksi.
                    </p>
                </div>

                {/* Desktop date picker */}
                <div className="hidden lg:block">{dateForm}</div>

                {/* Mobile segmented control */}
                <div
                    role="tablist"
                    aria-label="Mode tampilan kasir"
                    className="grid w-full grid-cols-2 gap-1 rounded-xl border border-line-strong bg-white p-1 lg:hidden"
                >
                    <button
                        type="button"
                        role="tab"
                        aria-selected={mobileTab === 'kasir'}
                        onClick={() => setMobileTab('kasir')}
                        className={`inline-flex h-11 min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-xs font-bold tracking-tight transition-all active:scale-[0.98] ${
                            mobileTab === 'kasir'
                                ? 'bg-ink text-white shadow-xs'
                                : 'text-muted hover:text-ink'
                        }`}
                    >
                        <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                        <span>Kasir</span>
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={mobileTab === 'riwayat'}
                        onClick={() => setMobileTab('riwayat')}
                        className={`inline-flex h-11 min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-xs font-bold tracking-tight transition-all active:scale-[0.98] ${
                            mobileTab === 'riwayat'
                                ? 'bg-ink text-white shadow-xs'
                                : 'text-muted hover:text-ink'
                        }`}
                    >
                        <History className="h-4 w-4" aria-hidden="true" />
                        <span>Riwayat</span>
                        <span
                            className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                                mobileTab === 'riwayat'
                                    ? 'bg-white/20 text-white'
                                    : 'bg-canvas text-ink-soft'
                            }`}
                        >
                            {sales.length}
                        </span>
                    </button>
                </div>
            </div>

            {/* Desktop summary strip */}
            <div className="mt-4 hidden lg:block">{summaryStrip}</div>

            {errors.items || errors.paid_amount || errors.payment_method ? (
                <div className="mt-3 rounded-xl border border-brand/30 bg-brand-soft px-4 py-3 text-xs font-medium text-brand-dark">
                    {errors.items || errors.paid_amount || errors.payment_method}
                </div>
            ) : null}

            {/* Workspace Katalog + Keranjang */}
            <div
                className={`mt-4 grid gap-5 lg:mt-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start ${
                    mobileTab === 'kasir' ? 'block' : 'hidden lg:grid'
                }`}
            >
                {/* Katalog */}
                <section aria-label="Katalog produk" className="min-w-0">
                    <div className="relative">
                        <Search
                            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                            aria-hidden="true"
                        />
                        <input
                            ref={searchRef}
                            type="search"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            onKeyDown={handleScan}
                            placeholder="Cari nama produk atau ketik SKU lalu Enter…"
                            className="h-11 min-h-11 w-full rounded-xl border border-line-strong bg-white pl-10 pr-10 text-sm text-ink placeholder:text-muted transition-colors focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                            aria-label="Cari produk atau SKU"
                        />
                        {query ? (
                            <button
                                type="button"
                                onClick={() => {
                                    setQuery('');
                                    searchRef.current?.focus();
                                }}
                                className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:text-ink"
                                aria-label="Bersihkan pencarian"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        ) : null}
                    </div>

                    {notice ? (
                        <p className="mt-2 text-xs font-semibold text-brand">{notice}</p>
                    ) : null}

                    {filtered.length === 0 ? (
                        <div className="mt-3 rounded-xl border border-dashed border-line-strong bg-white px-6 py-12 text-center">
                            <p className="font-display text-base font-bold text-ink">
                                Produk tidak ditemukan
                            </p>
                            <p className="mt-1 text-xs text-muted">
                                {canManage
                                    ? 'Tambah produk di menu Produk agar bisa dijual lewat kasir.'
                                    : 'Minta pemilik toko menambahkan produk agar bisa dijual lewat kasir.'}
                            </p>
                            {canManage ? (
                                <Link
                                    href="/dashboard/produk/tambah"
                                    className="btn btn-primary btn-sm mt-4 min-h-11"
                                >
                                    Tambah produk
                                </Link>
                            ) : null}
                        </div>
                    ) : (
                        <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:gap-3">
                            {filtered.map((product) => {
                                const outOfStock = product.stock !== null && product.stock <= 0;
                                const lowStock =
                                    product.stock !== null &&
                                    product.stock > 0 &&
                                    product.stock <= 5;
                                const inCartQty = cartQtyByProduct.get(product.id) ?? 0;

                                return (
                                    <li key={product.id}>
                                        <button
                                            type="button"
                                            onClick={() => addToCart(product)}
                                            disabled={outOfStock}
                                            className={`group flex h-full w-full flex-col overflow-hidden rounded-xl border bg-white p-2 text-left transition-all duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55 ${
                                                inCartQty > 0
                                                    ? 'border-brand bg-brand-soft/25 ring-1 ring-brand/20'
                                                    : 'border-line hover:border-line-strong hover:shadow-soft'
                                            }`}
                                        >
                                            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-line/60 bg-canvas">
                                                {product.image_url ? (
                                                    <img
                                                        src={product.image_url}
                                                        alt=""
                                                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                                                        loading="lazy"
                                                    />
                                                ) : (
                                                    <span className="flex h-full w-full items-center justify-center text-muted/70">
                                                        <ShoppingCart
                                                            className="h-5 w-5"
                                                            aria-hidden="true"
                                                        />
                                                    </span>
                                                )}

                                                {inCartQty > 0 ? (
                                                    <span className="absolute right-1.5 top-1.5 inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-brand px-1.5 font-display text-[11px] font-bold tabular-nums text-white shadow-xs">
                                                        {inCartQty}
                                                    </span>
                                                ) : null}

                                                {outOfStock ? (
                                                    <span className="absolute bottom-1.5 left-1.5 rounded-md bg-ink/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                                                        Habis
                                                    </span>
                                                ) : null}
                                            </div>

                                            <div className="mt-2 flex flex-1 flex-col justify-between px-0.5 pb-0.5">
                                                <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-ink">
                                                    {product.name}
                                                </p>

                                                <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
                                                    <p className="flex items-baseline gap-0.5">
                                                        <span className="font-display text-sm font-extrabold tabular-nums text-ink">
                                                            {rupiah(product.price)}
                                                        </span>
                                                        {product.unit ? (
                                                            <span className="text-[11px] text-muted">
                                                                /{product.unit}
                                                            </span>
                                                        ) : null}
                                                    </p>

                                                    <span
                                                        className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                                                            outOfStock
                                                                ? 'border-brand/25 bg-brand-soft text-brand-dark'
                                                                : lowStock
                                                                  ? 'border-promo/25 bg-promo-soft text-promo'
                                                                  : 'border-line bg-canvas text-muted'
                                                        }`}
                                                    >
                                                        {product.stock === null
                                                            ? product.sku || 'Tersedia'
                                                            : outOfStock
                                                              ? 'Habis'
                                                              : `Stok ${product.stock}`}
                                                    </span>
                                                </div>
                                            </div>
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
                    className="hidden rounded-xl border border-line-strong bg-white shadow-soft lg:sticky lg:top-20 lg:block"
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

            {/* Bar keranjang mobile (portaled ke body agar selalu fixed di viewport) */}
            {itemCount > 0 && !sheetOpen && typeof document !== 'undefined'
                ? createPortal(
                      <div className="fixed inset-x-3 bottom-3 z-40 pb-[env(safe-area-inset-bottom)] lg:hidden">
                          <button
                              type="button"
                              onClick={() => setSheetOpen(true)}
                              className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl bg-ink px-4 py-2.5 text-white shadow-lift transition-transform active:scale-[0.98]"
                          >
                              <span className="flex items-center gap-2.5 text-sm font-semibold">
                                  <span className="flex h-7 min-w-7 items-center justify-center rounded-lg bg-white/15 px-2 font-display text-xs font-bold tabular-nums">
                                      {itemCount}
                                  </span>
                                  <span>Keranjang</span>
                              </span>
                              <span className="flex items-center gap-2.5">
                                  <span className="font-display text-base font-extrabold tabular-nums">
                                      {rupiah(total)}
                                  </span>
                                  <span className="rounded-xl bg-brand px-3.5 py-1.5 text-xs font-bold text-white">
                                      Bayar
                                  </span>
                              </span>
                          </button>
                      </div>,
                      document.body,
                  )
                : null}

            {/* Bottom sheet keranjang mobile */}
            {sheetOpen && typeof document !== 'undefined'
                ? createPortal(
                      <div className="fixed inset-0 z-[80] lg:hidden">
                          <div
                              className="absolute inset-0 bg-ink/45 backdrop-blur-[1px]"
                              onClick={() => setSheetOpen(false)}
                              aria-hidden="true"
                          />
                          <div
                              role="dialog"
                              aria-modal="true"
                              aria-label="Keranjang kasir"
                              className="absolute inset-x-0 bottom-0 flex max-h-[92vh] flex-col rounded-t-3xl bg-white shadow-lift"
                          >
                              <div
                                  className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-line-strong"
                                  aria-hidden="true"
                              />
                              <div className="flex shrink-0 items-center justify-between border-b border-line px-4 py-2.5">
                                  <p className="font-display text-sm font-bold text-ink">
                                      Keranjang kasir ({itemCount})
                                  </p>
                                  <button
                                      type="button"
                                      onClick={() => setSheetOpen(false)}
                                      className="flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:text-ink active:scale-[0.98]"
                                      aria-label="Tutup keranjang"
                                  >
                                      <X className="h-5 w-5" />
                                  </button>
                              </div>
                              <div className="flex-1 overflow-y-auto overscroll-contain">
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
                          </div>
                      </div>,
                      document.body,
                  )
                : null}

            {/* Riwayat transaksi */}
            <section
                className={`mt-4 lg:mt-8 ${
                    mobileTab === 'riwayat' ? 'block' : 'hidden lg:block'
                }`}
                aria-label="Riwayat transaksi"
            >
                <div className="flex flex-wrap items-center justify-between gap-3 lg:hidden">
                    <p className="text-xs font-semibold text-muted">Filter tanggal</p>
                    {dateForm}
                </div>

                <div className="mt-3 lg:hidden">{summaryStrip}</div>

                <div className="mt-5 flex items-baseline justify-between gap-3 lg:mt-0">
                    <h2 className="font-display text-base font-bold tracking-tight text-ink sm:text-lg">
                        Riwayat {isToday ? 'hari ini' : 'tanggal ini'}
                    </h2>
                    <p className="text-xs font-medium tabular-nums text-muted">
                        {sales.length} transaksi
                    </p>
                </div>

                {summary.methods?.length ? (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {summary.methods.map((row) => (
                            <span
                                key={row.method}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1 text-[11px] font-semibold text-ink-soft"
                            >
                                <span>{row.label}</span>
                                <span className="tabular-nums text-muted">
                                    {row.count}× · {rupiah(row.total)}
                                </span>
                            </span>
                        ))}
                    </div>
                ) : null}

                {sales.length === 0 ? (
                    <div className="mt-3 rounded-xl border border-dashed border-line-strong bg-white px-6 py-12 text-center">
                        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">
                            <Calculator className="h-5 w-5" />
                        </span>
                        <p className="mt-3 font-display text-base font-bold text-ink">
                            Belum ada transaksi {isToday ? 'hari ini' : 'di tanggal ini'}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                            Pilih produk di katalog untuk mulai mencatat penjualan.
                        </p>
                    </div>
                ) : (
                    <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl border border-line-strong bg-white">
                        {sales.map((sale) => (
                            <li
                                key={sale.id}
                                className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-canvas/50"
                            >
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <p className="font-display text-sm font-bold tabular-nums text-ink">
                                            {sale.sale_code}
                                        </p>
                                        <span className="rounded-md border border-line bg-canvas px-1.5 py-0.5 text-[10px] font-semibold text-ink-soft">
                                            {sale.payment_label}
                                        </span>
                                    </div>
                                    <p className="mt-0.5 truncate text-xs text-muted">
                                        {sale.sold_time} · {sale.items_count} item
                                        {sale.customer_name ? ` · ${sale.customer_name}` : ''}
                                    </p>
                                </div>
                                <div className="flex shrink-0 flex-col items-end">
                                    <p className="font-display text-sm font-extrabold tabular-nums text-ink">
                                        {rupiah(sale.total)}
                                    </p>
                                    <div className="mt-0.5 flex items-center justify-end gap-3">
                                        <Link
                                            href={`/kasir/${sale.id}/struk`}
                                            className="inline-flex min-h-11 items-center px-1 text-xs font-semibold text-brand hover:underline"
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
                                                        router.delete(`/kasir/${sale.id}`, {
                                                            preserveScroll: true,
                                                        });
                                                    }
                                                }}
                                                className="inline-flex min-h-11 items-center px-1 text-xs font-semibold text-muted hover:text-brand"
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
                    <div className="mt-4 overflow-hidden rounded-xl border border-line-strong bg-white">
                        <div className="border-b border-line bg-canvas/70 px-4 py-2.5">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                                Produk terlaris
                            </p>
                        </div>
                        <ul className="divide-y divide-line">
                            {summary.best_sellers.map((row) => (
                                <li
                                    key={row.name}
                                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
                                >
                                    <span className="truncate font-medium text-ink">
                                        {row.name}
                                    </span>
                                    <span className="shrink-0 text-xs font-medium tabular-nums text-muted">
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
    total,
    method,
    setMethod,
    paymentMethods,
    paid,
    setPaid,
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
        <form onSubmit={onSubmit} className={compact ? 'flex flex-col' : 'p-4'}>
            <div className={compact ? 'px-4 pt-3' : ''}>
                <div className="flex items-center justify-between">
                    <p className="font-display text-sm font-bold text-ink">
                        Keranjang{' '}
                        <span className="font-normal tabular-nums text-muted">
                            ({cart.reduce((sum, item) => sum + item.quantity, 0)})
                        </span>
                    </p>
                    {cart.length > 0 ? (
                        <button
                            type="button"
                            onClick={resetCart}
                            className="inline-flex min-h-11 items-center gap-1 px-1.5 text-xs font-semibold text-muted hover:text-brand"
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                            Kosongkan
                        </button>
                    ) : null}
                </div>

                {cart.length === 0 ? (
                    <p className="mt-3 rounded-xl border border-dashed border-line-strong bg-canvas/50 px-3 py-6 text-center text-xs text-muted">
                        Belum ada barang. Ketuk produk di katalog untuk menambah.
                    </p>
                ) : (
                    <ul className="mt-2 divide-y divide-line">
                        {cart.map((item) => (
                            <li key={item.product_id} className="py-2.5">
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold text-ink">
                                            {item.name}
                                        </p>
                                        <p className="text-[11px] tabular-nums text-muted">
                                            {rupiah(item.price)}
                                            {item.unit ? ` /${item.unit}` : ''}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => removeItem(item.product_id)}
                                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-canvas hover:text-brand active:scale-[0.98]"
                                        aria-label={`Hapus ${item.name}`}
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                </div>
                                <div className="mt-1 flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setQuantity(item.product_id, item.quantity - 1)
                                            }
                                            className="flex h-11 w-11 items-center justify-center rounded-xl border border-line-strong bg-white text-ink hover:bg-canvas active:scale-[0.98]"
                                            aria-label={`Kurangi ${item.name}`}
                                        >
                                            <Minus className="h-4 w-4" />
                                        </button>
                                        <span className="w-9 text-center font-display text-sm font-bold tabular-nums text-ink">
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
                                            className="flex h-11 w-11 items-center justify-center rounded-xl border border-line-strong bg-white text-ink hover:bg-canvas active:scale-[0.98] disabled:opacity-40"
                                            aria-label={`Tambah ${item.name}`}
                                        >
                                            <Plus className="h-4 w-4" />
                                        </button>
                                    </div>
                                    <span className="font-display text-sm font-bold tabular-nums text-ink">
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
                        <span className="font-medium tabular-nums text-ink">
                            {rupiah(subtotal)}
                        </span>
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
                            className="h-11 min-h-11 w-28 rounded-xl border border-line-strong bg-white px-3 text-right text-sm tabular-nums text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                        />
                    </div>
                    <div className="flex items-center justify-between border-t border-line pt-2.5">
                        <span className="font-semibold text-ink">Total</span>
                        <span className="font-display text-xl font-extrabold tabular-nums text-ink">
                            {rupiah(total)}
                        </span>
                    </div>
                </div>

                <div className="mt-4">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                        Metode bayar
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {(paymentMethods.length
                            ? paymentMethods
                            : Object.entries(METHOD_META).map(([value, meta]) => ({
                                  value,
                                  label: meta.label,
                              }))
                        ).map((option) => {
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
                                    className={`inline-flex h-11 min-h-11 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors active:scale-[0.98] ${
                                        active
                                            ? 'border-brand bg-brand text-white'
                                            : 'border-line-strong bg-white text-ink-soft hover:border-ink/40'
                                    }`}
                                >
                                    <Icon className="h-3.5 w-3.5" />
                                    {option.label}
                                </button>
                            );
                        })}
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
                            className="h-12 min-h-12 w-full rounded-xl border border-line-strong bg-white px-3.5 text-right font-display text-lg font-bold tabular-nums text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                        />
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                            <button
                                type="button"
                                onClick={() => setPaid(String(total))}
                                className="inline-flex h-11 min-h-11 items-center rounded-xl border border-line-strong bg-white px-3 text-xs font-semibold text-ink hover:border-ink/40 active:scale-[0.98]"
                            >
                                Uang pas
                            </button>
                            {QUICK_CASH.filter((amount) => amount > 0).map((amount) => (
                                <button
                                    key={amount}
                                    type="button"
                                    onClick={() => setPaid(String(amount))}
                                    className="inline-flex h-11 min-h-11 items-center rounded-xl border border-line-strong bg-white px-3 text-xs font-semibold tabular-nums text-ink hover:border-ink/40 active:scale-[0.98]"
                                >
                                    {rupiah(amount)}
                                </button>
                            ))}
                        </div>
                        <div className="mt-2.5 flex items-center justify-between rounded-xl bg-canvas px-3 py-2 text-sm">
                            <span className="text-muted">Kembalian</span>
                            <span className="font-display text-base font-bold tabular-nums text-ink">
                                {rupiah(change)}
                            </span>
                        </div>
                    </div>
                ) : null}

                {method === 'qris' ? (
                    <div className="mt-3 rounded-xl bg-canvas p-3 text-center">
                        {profile?.qris_url ? (
                            <img
                                src={profile.qris_url}
                                alt="QRIS toko"
                                className="mx-auto h-40 w-40 rounded-lg bg-white object-contain p-1"
                            />
                        ) : canManage ? (
                            <p className="text-xs text-muted">
                                Belum ada gambar QRIS. Unggah di{' '}
                                <Link
                                    href="/dashboard/pengaturan"
                                    className="font-semibold text-brand hover:underline"
                                >
                                    Pengaturan
                                </Link>
                                .
                            </p>
                        ) : (
                            <p className="text-xs text-muted">
                                Belum ada gambar QRIS. Minta pemilik toko mengunggahnya di
                                Pengaturan.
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
                    <div className="mt-2 space-y-2 pb-2">
                        <div>
                            <label htmlFor={`${idPrefix}-customer-name`} className="sr-only">
                                Nama pembeli (opsional)
                            </label>
                            <input
                                id={`${idPrefix}-customer-name`}
                                aria-label="Nama pembeli (opsional)"
                                value={customerName}
                                onChange={(event) => setCustomerName(event.target.value.slice(0, 100))}
                                placeholder="Nama pembeli (opsional)"
                                className="h-11 min-h-11 w-full rounded-xl border border-line-strong bg-white px-3.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                            />
                        </div>
                        <div>
                            <label htmlFor={`${idPrefix}-note`} className="sr-only">
                                Catatan (opsional)
                            </label>
                            <input
                                id={`${idPrefix}-note`}
                                aria-label="Catatan (opsional)"
                                value={note}
                                onChange={(event) => setNote(event.target.value.slice(0, 255))}
                                placeholder="Catatan (opsional)"
                                className="h-11 min-h-11 w-full rounded-xl border border-line-strong bg-white px-3.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                            />
                        </div>
                    </div>
                </details>

                {notice ? (
                    <p className="mt-2 text-xs font-semibold text-brand">{notice}</p>
                ) : null}
            </div>

            <div
                className={
                    compact
                        ? 'sticky bottom-0 mt-3 border-t border-line bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]'
                        : 'mt-4'
                }
            >
                <button
                    type="submit"
                    disabled={submitting || cart.length === 0}
                    className="btn btn-primary h-12 min-h-12 w-full justify-center text-base active:scale-[0.98]"
                >
                    {submitting ? 'Menyimpan…' : `Simpan · ${rupiah(total)}`}
                </button>
            </div>
        </form>
    );
}
