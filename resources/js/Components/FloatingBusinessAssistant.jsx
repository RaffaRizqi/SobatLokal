import { useEffect, useRef, useState } from 'react';
import { AlertCircle, MessageCircle, Send, X } from 'lucide-react';

const QUICK_PROMPTS = [
    'Bagaimana performa penjualan toko 7 hari terakhir?',
    'Produk mana yang stoknya menipis?',
    'Beri ide promo untuk minggu ini.',
];

function csrfHeaders() {
    const xsrfCookie = document.cookie
        .split('; ')
        .find((row) => row.startsWith('XSRF-TOKEN='))
        ?.split('=')[1];
    const xsrfToken = xsrfCookie ? decodeURIComponent(xsrfCookie) : '';
    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content ?? '';
    const headers = {
        Accept: 'application/json',
        'Content-Type': 'application/json',
    };

    if (xsrfToken) {
        headers['X-XSRF-TOKEN'] = xsrfToken;
    } else if (csrfToken) {
        headers['X-CSRF-TOKEN'] = csrfToken;
    }

    return headers;
}

export default function FloatingBusinessAssistant({ shopName = 'Tokomu', hidden = false }) {
    const [open, setOpen] = useState(false);
    const [messages, setMessages] = useState([]);
    const [question, setQuestion] = useState('');
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const inputRef = useRef(null);
    const triggerRef = useRef(null);
    const scrollRef = useRef(null);
    const controllerRef = useRef(null);

    const closePanel = () => {
        setOpen(false);
        window.requestAnimationFrame(() => triggerRef.current?.focus());
    };

    useEffect(() => {
        if (open) inputRef.current?.focus();
    }, [open]);

    useEffect(() => {
        if (hidden) setOpen(false);
    }, [hidden]);

    useEffect(() => {
        scrollRef.current?.scrollTo({
            top: scrollRef.current.scrollHeight,
            behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
                ? 'instant'
                : 'smooth',
        });
    }, [messages, loading]);

    useEffect(() => {
        if (!open) return undefined;

        const onKeyDown = (event) => {
            if (event.key === 'Escape' && !loading) {
                setOpen(false);
                triggerRef.current?.focus();
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [open, loading]);

    useEffect(
        () => () => {
            controllerRef.current?.abort();
        },
        [],
    );

    const sendQuestion = async (rawQuestion) => {
        const trimmed = String(rawQuestion ?? '').trim();
        if (trimmed.length < 3 || loading) return;

        setErrorMessage('');
        setQuestion('');
        setMessages((current) => [
            ...current,
            { id: `user-${Date.now()}`, role: 'user', text: trimmed },
        ]);
        setLoading(true);

        const controller = new AbortController();
        controllerRef.current = controller;

        try {
            const response = await fetch('/dashboard/asisten/tanya', {
                method: 'POST',
                credentials: 'same-origin',
                headers: csrfHeaders(),
                body: JSON.stringify({ question: trimmed }),
                signal: controller.signal,
            });
            const contentType = response.headers.get('content-type') ?? '';
            const payload = contentType.includes('application/json')
                ? await response.json().catch(() => null)
                : null;

            if (!response.ok) {
                const validationMessage = payload?.errors
                    ? Object.values(payload.errors).flat()[0]
                    : null;
                throw new Error(
                    validationMessage || payload?.message || 'Asisten belum bisa menjawab. Coba lagi.',
                );
            }

            if (!payload) {
                throw new Error('Sesi login perlu diperbarui. Muat ulang halaman lalu coba lagi.');
            }

            setMessages((current) => [
                ...current,
                {
                    id: `assistant-${Date.now()}`,
                    role: 'assistant',
                    text: payload?.reply || 'Belum ada jawaban yang bisa ditampilkan.',
                    highlights: Array.isArray(payload?.highlights) ? payload.highlights : [],
                },
            ]);
        } catch (error) {
            if (error.name !== 'AbortError') {
                setQuestion(trimmed);
                setErrorMessage(error.message || 'Koneksi ke asisten sedang bermasalah.');
            }
        } finally {
            if (controllerRef.current === controller) controllerRef.current = null;
            setLoading(false);
        }
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        sendQuestion(question);
    };

    if (hidden) return null;

    return (
        <div className="print:hidden">
            {open ? (
                <section
                    id="floating-business-assistant"
                    role="dialog"
                    aria-labelledby="floating-assistant-title"
                    aria-modal="false"
                    className="fixed inset-x-3 bottom-[calc(9.5rem_+_env(safe-area-inset-bottom))] z-50 flex h-[min(70dvh,620px)] max-h-[calc(100dvh_-_10rem_-_env(safe-area-inset-bottom))] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-[0_18px_60px_-32px_rgba(24,24,27,0.45)] sm:inset-x-auto sm:bottom-24 sm:right-6 sm:w-[min(390px,calc(100vw-2rem))]"
                >
                    <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-3.5">
                        <div className="flex min-w-0 items-center gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                                <MessageCircle className="h-[18px] w-[18px]" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                                <h2 id="floating-assistant-title" className="truncate text-sm font-semibold text-ink">
                                    Asisten {shopName}
                                </h2>
                                <p className="mt-0.5 text-[11px] text-muted">Teman untuk keputusan usaha</p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={closePanel}
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                            aria-label="Tutup asisten"
                        >
                            <X className="h-5 w-5" aria-hidden="true" />
                        </button>
                    </header>

                    <div
                        ref={scrollRef}
                        className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4"
                        aria-live="polite"
                        aria-relevant="additions text"
                    >
                        {messages.length === 0 ? (
                            <div className="pb-1">
                                <p className="max-w-[34ch] text-sm leading-relaxed text-ink-soft">
                                    Tanya soal penjualan, stok, pesanan, ulasan, atau ide promo toko.
                                </p>
                                <div className="mt-3 flex flex-col items-start gap-2">
                                    {QUICK_PROMPTS.map((prompt) => (
                                        <button
                                            key={prompt}
                                            type="button"
                                            disabled={loading}
                                            onClick={() => sendQuestion(prompt)}
                                            className="min-h-10 max-w-full rounded-xl border border-line px-3 py-2 text-left text-xs leading-snug text-ink-soft transition-colors hover:border-brand/40 hover:bg-brand-soft hover:text-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50"
                                        >
                                            {prompt}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : null}

                        {messages.map((message) => {
                            const isUser = message.role === 'user';

                            return (
                                <div
                                    key={message.id}
                                    className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                                >
                                    <div
                                        className={`max-w-[88%] break-words rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                                            isUser
                                                ? 'rounded-br-md bg-ink text-white'
                                                : 'rounded-bl-md bg-canvas text-ink'
                                        }`}
                                    >
                                        <p className="whitespace-pre-line">{message.text}</p>
                                        {!isUser && message.highlights?.length > 0 ? (
                                            <div className="mt-2 flex flex-wrap gap-1.5 border-t border-line pt-2">
                                                {message.highlights.map((highlight, index) => (
                                                    <span
                                                        key={`${highlight}-${index}`}
                                                        className="rounded-md bg-white px-2 py-1 text-[10px] font-medium text-ink-soft"
                                                    >
                                                        {highlight}
                                                    </span>
                                                ))}
                                            </div>
                                        ) : null}
                                    </div>
                                </div>
                            );
                        })}

                        {loading ? (
                            <p className="text-xs text-muted" role="status">Lagi merangkum data toko…</p>
                        ) : null}
                    </div>

                    {errorMessage ? (
                        <p role="alert" className="mx-4 mb-2 flex items-start gap-2 text-xs leading-relaxed text-brand">
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{errorMessage}</span>
                        </p>
                    ) : null}

                    <form onSubmit={handleSubmit} className="flex shrink-0 items-center gap-2 border-t border-line bg-white p-3">
                        <label htmlFor="floating-assistant-question" className="sr-only">
                            Tulis pertanyaan untuk asisten
                        </label>
                        <input
                            ref={inputRef}
                            id="floating-assistant-question"
                            value={question}
                            onChange={(event) => setQuestion(event.target.value)}
                            maxLength={500}
                            disabled={loading}
                            placeholder="Tanya soal tokomu…"
                            className="field min-h-11 min-w-0 flex-1 px-3 text-sm"
                        />
                        <button
                            type="submit"
                            disabled={loading || question.trim().length < 3}
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white transition-colors hover:bg-brand-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-45"
                            aria-label={loading ? 'Sedang mengirim pertanyaan' : 'Kirim pertanyaan'}
                        >
                            <Send className="h-4 w-4" aria-hidden="true" />
                        </button>
                    </form>
                </section>
            ) : null}

            <button
                ref={triggerRef}
                type="button"
                onClick={() => setOpen((current) => !current)}
                className="fixed bottom-[calc(5rem_+_env(safe-area-inset-bottom))] right-4 z-50 inline-flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-[0_10px_28px_-14px_rgba(112,21,31,0.7)] transition-[background-color,transform] duration-200 hover:bg-brand-dark active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:bottom-6 sm:right-6 sm:h-12 sm:w-auto sm:gap-2.5 sm:rounded-full sm:px-4"
                aria-label={open ? 'Tutup asisten bisnis' : 'Buka asisten bisnis'}
                aria-expanded={open}
                aria-controls={open ? 'floating-business-assistant' : undefined}
            >
                {open ? (
                    <X className="h-5 w-5" aria-hidden="true" />
                ) : (
                    <MessageCircle className="h-5 w-5" aria-hidden="true" />
                )}
                <span className="hidden text-sm font-semibold sm:inline">Tanya Asisten</span>
            </button>
        </div>
    );
}
