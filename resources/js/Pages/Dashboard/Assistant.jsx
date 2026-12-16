import { useEffect, useRef, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    AlertCircle,
    AlertTriangle,
    ArrowRight,
    Activity,
    MessageSquare,
    Package,
    Send,
    ShoppingBag,
    Star,
    TrendingUp,
    Wallet,
} from 'lucide-react';
import DashboardLayout from '../../Components/DashboardLayout';
import { rupiah } from '../../lib/format';

function renderReplyText(text) {
    const content = String(text ?? '');
    const parts = content.split(/(\*\*[^*]+\*\*)/g);

    return parts.map((part, idx) => {
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
            return (
                <strong key={idx} className="font-semibold text-ink">
                    {part.slice(2, -2)}
                </strong>
            );
        }

        return part;
    });
}

function buildCsrfHeaders() {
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

export default function Assistant({
    shop = null,
    stats = {},
    lowStockProducts = [],
    aiConfigured = false,
    quickPrompts = [],
}) {
    const shopName = shop?.shop_name ?? 'Tokomu';
    const [messages, setMessages] = useState([
        {
            id: 'welcome',
            role: 'assistant',
            source: aiConfigured ? 'gemini' : 'local',
            text: `Halo! Saya AI Asisten untuk ${shopName}. Saya membaca data kasir POS, stok produk, pesanan web, dan ulasan tokomu secara langsung. Pilih pertanyaan cepat di atas atau tulis pertanyaanmu di bawah.`,
            highlights: [],
        },
    ]);
    const [question, setQuestion] = useState('');
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const messagesEndRef = useRef(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, [messages.length, loading]);

    const sendQuestion = async (rawText) => {
        const trimmed = String(rawText ?? '').trim();
        if (trimmed.length < 3 || loading) return;

        setErrorMessage('');
        setQuestion('');
        const userMsg = {
            id: `user-${Date.now()}`,
            role: 'user',
            text: trimmed,
        };
        setMessages((prev) => [...prev, userMsg]);
        setLoading(true);

        try {
            const response = await fetch('/dashboard/asisten/tanya', {
                method: 'POST',
                credentials: 'same-origin',
                headers: buildCsrfHeaders(),
                body: JSON.stringify({ question: trimmed }),
            });

            if (!response.ok) {
                const payload = await response.json().catch(() => null);
                const msg = payload?.errors
                    ? Object.values(payload.errors).flat()[0]
                    : payload?.message || 'Asisten belum bisa menjawab sekarang. Coba lagi.';
                throw new Error(msg);
            }

            const payload = await response.json();
            setMessages((prev) => [
                ...prev,
                {
                    id: `assistant-${Date.now()}`,
                    role: 'assistant',
                    source: payload.source ?? 'local',
                    text: payload.reply ?? 'Maaf, belum ada jawaban yang bisa ditampilkan.',
                    highlights: Array.isArray(payload.highlights) ? payload.highlights : [],
                },
            ]);
        } catch (err) {
            setErrorMessage(err.message || 'Terjadi kendala saat menghubungi AI Asisten.');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        sendQuestion(question);
    };

    const revenue7d = Number(stats.revenue_7d ?? 0);
    const transactions7d = Number(stats.transactions_7d ?? 0);
    const revenue30d = Number(stats.revenue_30d ?? 0);
    const transactions30d = Number(stats.transactions_30d ?? 0);
    const productCount = Number(stats.product_count ?? 0);
    const lowStockCount = Number(stats.low_stock_count ?? 0);
    const onlineOrdersCount = Number(stats.online_orders_count ?? 0);
    const onlineOrdersPending = Number(stats.online_orders_pending ?? 0);
    const averageRating = Number(stats.average_rating ?? 0);
    const reviewsCount = Number(stats.reviews_count ?? 0);

    return (
        <DashboardLayout pageTitle="AI Asisten" profile={shop}>
            <Head title="AI Asisten" />

            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="eyebrow">AI Asisten UMKM</p>
                    <h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.035em]">
                        Asisten Bisnis Toko
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
                        Tanyakan kondisi omzet kasir, stok yang perlu ditambah, ide promo akhir
                        pekan, atau evaluasi layanan berdasarkan data langsung {shopName}.
                    </p>
                </div>

                <span
                    className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 self-start rounded-full px-3.5 py-1.5 text-xs font-semibold sm:self-auto ${
                        aiConfigured
                            ? 'bg-brand-soft text-brand'
                            : 'border border-line bg-white text-ink-soft'
                    }`}
                >
                    <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                    {aiConfigured ? 'Gemini AI Aktif' : 'Analisis Pintar Lokal'}
                </span>
            </div>

            {/* Live store snapshot cards */}
            <div className="mt-5 grid grid-cols-2 gap-3 sm:mt-7 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
                <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                            Omzet POS 7 Hari
                        </span>
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
                            <Wallet className="h-4 w-4" aria-hidden="true" />
                        </span>
                    </div>
                    <p className="mt-2 font-display text-xl font-extrabold tracking-tight tabular-nums text-ink sm:mt-3 sm:text-2xl">
                        {rupiah(revenue7d)}
                    </p>
                    <p className="mt-1 text-xs text-muted tabular-nums">
                        {transactions7d.toLocaleString('id-ID')} transaksi kasir
                    </p>
                </div>

                <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                            Omzet POS 30 Hari
                        </span>
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-canvas text-ink-soft">
                            <TrendingUp className="h-4 w-4" aria-hidden="true" />
                        </span>
                    </div>
                    <p className="mt-2 font-display text-xl font-extrabold tracking-tight tabular-nums text-ink sm:mt-3 sm:text-2xl">
                        {rupiah(revenue30d)}
                    </p>
                    <p className="mt-1 text-xs text-muted tabular-nums">
                        {transactions30d.toLocaleString('id-ID')} transaksi kasir
                    </p>
                </div>

                <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                            Produk &amp; Stok
                        </span>
                        <span
                            className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                                lowStockCount > 0
                                    ? 'bg-amber-50 text-promo'
                                    : 'bg-canvas text-ink-soft'
                            }`}
                        >
                            <Package className="h-4 w-4" aria-hidden="true" />
                        </span>
                    </div>
                    <p className="mt-2 font-display text-xl font-extrabold tabular-nums text-ink sm:mt-3 sm:text-2xl">
                        {productCount.toLocaleString('id-ID')} produk
                    </p>
                    <p
                        className={`mt-1 text-xs font-medium ${
                            lowStockCount > 0 ? 'text-amber-700' : 'text-muted'
                        }`}
                    >
                        {lowStockCount > 0
                            ? `${lowStockCount} produk stok menipis (<= 5)`
                            : 'Semua stok terpantau aman'}
                    </p>
                </div>

                <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                            Pesanan Web &amp; Rating
                        </span>
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-canvas text-ink-soft">
                            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                        </span>
                    </div>
                    <p className="mt-2 font-display text-xl font-extrabold tabular-nums text-ink sm:mt-3 sm:text-2xl">
                        {onlineOrdersCount.toLocaleString('id-ID')} pesanan
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                        <span>{onlineOrdersPending} menunggu</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-ink-soft tabular-nums">
                            <Star
                                className="h-3.5 w-3.5 fill-promo text-promo"
                                aria-hidden="true"
                            />
                            {averageRating > 0 ? averageRating.toFixed(1) : '0.0'} ({reviewsCount})
                        </span>
                    </p>
                </div>
            </div>

            {/* Low-stock alert strip */}
            {lowStockProducts.length > 0 ? (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                        <AlertTriangle
                            className="h-4 w-4 shrink-0 text-promo"
                            aria-hidden="true"
                        />
                        <p className="text-xs text-ink-soft">
                            <span className="font-semibold text-ink">Perlu restok segera:</span>{' '}
                            {lowStockProducts
                                .slice(0, 4)
                                .map(
                                    (p) =>
                                        `${p.name} (${p.stock}${p.unit ? ` ${p.unit}` : ''})`,
                                )
                                .join(', ')}
                            {lowStockProducts.length > 4
                                ? ` dan ${lowStockProducts.length - 4} lainnya`
                                : ''}
                        </p>
                    </div>
                    <Link
                        href="/dashboard/produk"
                        className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-dark"
                    >
                        Atur stok
                        <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                </div>
            ) : null}

            {/* Chat & Quick Prompts */}
            <section
                className="mt-6 rounded-2xl border border-line bg-white p-5 sm:p-6"
                aria-label="Tanya jawab AI Asisten"
            >
                {quickPrompts.length > 0 ? (
                    <div className="border-b border-line pb-4">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                            Pertanyaan cepat
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                            {quickPrompts.map((promptText, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    disabled={loading}
                                    onClick={() => sendQuestion(promptText)}
                                    className="inline-flex min-h-[44px] items-center rounded-xl border border-line bg-canvas px-3.5 py-2 text-left text-xs font-medium leading-snug text-ink-soft transition-colors hover:border-brand/40 hover:bg-brand-soft hover:text-brand active:scale-[0.98] disabled:opacity-50"
                                >
                                    {promptText}
                                </button>
                            ))}
                        </div>
                    </div>
                ) : null}

                <div
                    className="mt-4 max-h-[460px] space-y-4 overflow-y-auto pr-1"
                    aria-live="polite"
                >
                    {messages.map((msg) => {
                        const isUser = msg.role === 'user';
                        return (
                            <div
                                key={msg.id}
                                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                            >
                                <div
                                    className={`max-w-[92%] break-words rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[82%] ${
                                        isUser
                                            ? 'bg-ink text-white'
                                            : 'border border-line bg-canvas text-ink'
                                    }`}
                                >
                                    {!isUser ? (
                                        <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                                            <MessageSquare className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                                            <span>
                                                {msg.source === 'gemini'
                                                    ? 'Gemini AI'
                                                    : 'Analisis Lokal'}
                                            </span>
                                        </div>
                                    ) : null}

                                    <p className="whitespace-pre-line">{renderReplyText(msg.text)}</p>

                                    {!isUser && msg.highlights?.length > 0 ? (
                                        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line pt-2.5">
                                            {msg.highlights.map((hl, i) => (
                                                <span
                                                    key={i}
                                                    className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-medium text-ink-soft"
                                                >
                                                    {hl}
                                                </span>
                                            ))}
                                        </div>
                                    ) : null}
                                </div>
                            </div>
                        );
                    })}

                    {loading ? (
                        <div className="flex justify-start">
                            <div className="rounded-2xl border border-line bg-canvas px-4 py-3 text-xs font-medium text-muted">
                                Menganalisis data {shopName}…
                            </div>
                        </div>
                    ) : null}

                    <div ref={messagesEndRef} />
                </div>

                {errorMessage ? (
                    <div
                        role="alert"
                        className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-brand-soft px-3.5 py-2.5 text-xs font-medium text-brand"
                    >
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{errorMessage}</span>
                    </div>
                ) : null}

                <form
                    onSubmit={handleSubmit}
                    className="mt-4 flex flex-col gap-2.5 border-t border-line pt-4 sm:flex-row"
                >
                    <label htmlFor="assistant-question" className="sr-only">
                        Tulis pertanyaan untuk AI Asisten
                    </label>
                    <input
                        id="assistant-question"
                        type="text"
                        value={question}
                        onChange={(e) => setQuestion(e.target.value)}
                        maxLength={500}
                        disabled={loading}
                        placeholder="Contoh: Produk apa yang paling laku dan perlu dipromosikan?"
                        className="field h-11 min-h-[44px] flex-1"
                    />
                    <button
                        type="submit"
                        disabled={loading || question.trim().length < 3}
                        className="btn btn-primary h-11 min-h-[44px] shrink-0 px-5 disabled:opacity-50"
                    >
                        <Send className="h-4 w-4" aria-hidden="true" />
                        <span>{loading ? 'Mengirim…' : 'Tanya Asisten'}</span>
                    </button>
                </form>
            </section>
        </DashboardLayout>
    );
}
