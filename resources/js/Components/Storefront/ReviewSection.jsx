import { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import { Check, CheckCircle2, MessageSquare, Star } from 'lucide-react';
import { initials } from '../../lib/format';

export default function ReviewSection({
    umkm,
    reviews = [],
    reviewStoreUrl,
    variant = 'minimalis',
}) {
    const storageKey = `sobatlokal:reviewed:${umkm.slug}`;
    const [alreadyReviewed, setAlreadyReviewed] = useState(false);
    const [justSubmitted, setJustSubmitted] = useState(false);
    const [hoverRating, setHoverRating] = useState(0);

    const { data, setData, post, processing, errors, reset } = useForm({
        reviewer_name: '',
        rating: 5,
        comment: '',
    });

    useEffect(() => {
        try {
            if (localStorage.getItem(storageKey)) {
                setAlreadyReviewed(true);
            }
        } catch {
            // Abaikan bila localStorage diblokir browser
        }
    }, [storageKey]);

    const submitClasses =
        variant === 'hangat'
            ? 'bg-[#EA580C] text-white hover:bg-[#C2410C]'
            : variant === 'modern'
              ? 'bg-brand text-white hover:bg-brand-dark'
              : 'bg-brand text-white hover:bg-brand-dark';

    const avg = umkm.rating ? Number(umkm.rating) : null;
    const reviewCount = umkm.reviews_count ?? reviews.length;

    const handleSubmit = (event) => {
        event.preventDefault();
        post(reviewStoreUrl, {
            preserveScroll: true,
            onSuccess: () => {
                try {
                    localStorage.setItem(storageKey, String(Date.now()));
                } catch {
                    // Abaikan bila localStorage penuh
                }
                setAlreadyReviewed(true);
                setJustSubmitted(true);
                reset();
            },
        });
    };

    const firstError = errors.reviewer_name || errors.rating || errors.comment;

    return (
        <section id="ulasan" className="scroll-mt-24">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                        Ulasan pembeli
                    </p>
                    <h2 className="mt-2 font-display text-2xl font-bold md:text-3xl">
                        Kata yang sudah mampir
                    </h2>
                </div>
                {avg ? (
                    <div className="flex items-center gap-3 rounded-xl border border-line bg-white px-4 py-2.5">
                        <span className="font-display text-2xl font-extrabold tabular-nums">
                            {avg.toFixed(1).replace('.', ',')}
                        </span>
                        <div>
                            <div className="flex gap-0.5">
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <Star
                                        key={star}
                                        className={`h-3 w-3 ${
                                            star <= Math.round(avg)
                                                ? 'fill-amber-500 text-amber-500'
                                                : 'text-line-strong'
                                        }`}
                                    />
                                ))}
                            </div>
                            <p className="mt-1 text-[11px] text-muted">{reviewCount} ulasan</p>
                        </div>
                    </div>
                ) : null}
            </div>

            {justSubmitted ? (
                <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-brand/20 bg-brand-soft px-4 py-3 text-sm text-brand">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                        Terima kasih! Ulasanmu sudah tampil di etalase {umkm.shop_name}.
                    </span>
                </div>
            ) : null}

            <div className="mt-6 grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
                <div className="space-y-3">
                    {reviews.length > 0 ? (
                        reviews.map((review) => (
                            <article key={review.id} className="rounded-2xl border border-line bg-white p-4">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-center gap-2.5">
                                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-canvas text-[10px] font-bold text-ink-soft">
                                            {initials(review.reviewer_name)}
                                        </span>
                                        <div>
                                            <p className="text-sm font-semibold leading-tight">
                                                {review.reviewer_name}
                                            </p>
                                            <div className="mt-1 flex items-center gap-0.5">
                                                {[1, 2, 3, 4, 5].map((star) => (
                                                    <Star
                                                        key={star}
                                                        className={`h-3 w-3 ${
                                                            star <= review.rating
                                                                ? 'fill-amber-500 text-amber-500'
                                                                : 'text-line-strong'
                                                        }`}
                                                    />
                                                ))}
                                                <span className="ml-1.5 text-[10px] text-muted">
                                                    {review.date}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                                    {review.comment}
                                </p>
                                {review.seller_reply ? (
                                    <div className="mt-3 rounded-lg border-l-2 border-brand/40 bg-canvas px-3.5 py-2.5">
                                        <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-brand">
                                            Balasan pemilik toko
                                        </p>
                                        <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                                            {review.seller_reply}
                                        </p>
                                    </div>
                                ) : null}
                            </article>
                        ))
                    ) : (
                        <div className="rounded-2xl border border-dashed border-line-strong bg-white/60 px-5 py-10 text-center">
                            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-canvas text-muted">
                                <MessageSquare className="h-4 w-4" />
                            </span>
                            <p className="mt-3 text-sm font-semibold">Belum ada ulasan</p>
                            <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-muted">
                                Jadi yang pertama memberi tahu pembeli lain bagaimana rasa dan
                                pelayanannya.
                            </p>
                        </div>
                    )}
                </div>

                <div className="rounded-2xl border border-line bg-white p-5">
                    {alreadyReviewed ? (
                        <div>
                            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-soft text-brand">
                                <Check className="h-4 w-4" />
                            </span>
                            <h3 className="mt-3 font-display text-base font-bold">
                                Ulasanmu sudah terkirim
                            </h3>
                            <p className="mt-1 text-xs leading-relaxed text-muted">
                                Satu ulasan per perangkat supaya penilaian tetap jujur. Terima kasih
                                sudah membantu UMKM ini.
                            </p>
                        </div>
                    ) : (
                        <div>
                            <h3 className="font-display text-base font-bold">
                                Bagikan pengalamanmu
                            </h3>
                            <p className="mt-1 text-xs leading-relaxed text-muted">
                                Ulasan singkat sangat membantu pembeli berikutnya.
                            </p>

                            {firstError ? (
                                <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                                    {firstError}
                                </div>
                            ) : null}

                            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                                <div>
                                    <label
                                        htmlFor="reviewer_name"
                                        className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted"
                                    >
                                        Nama kamu
                                    </label>
                                    <input
                                        id="reviewer_name"
                                        name="reviewer_name"
                                        type="text"
                                        value={data.reviewer_name}
                                        onChange={(e) => setData('reviewer_name', e.target.value)}
                                        required
                                        maxLength={60}
                                        className={`field ${errors.reviewer_name ? 'field-error' : ''}`}
                                        placeholder="Nama panggilan"
                                    />
                                </div>

                                <div>
                                    <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                                        Penilaian
                                    </span>
                                    <div className="flex items-center gap-0.5">
                                        {[1, 2, 3, 4, 5].map((star) => {
                                            const active = (hoverRating || data.rating) >= star;
                                            return (
                                                <button
                                                    key={star}
                                                    type="button"
                                                    onClick={() => setData('rating', star)}
                                                    onMouseEnter={() => setHoverRating(star)}
                                                    onMouseLeave={() => setHoverRating(0)}
                                                    className="flex h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-amber-50"
                                                    aria-label={`Beri ${star} bintang`}
                                                >
                                                    <Star
                                                        className={`h-6 w-6 transition-colors ${
                                                            active
                                                                ? 'fill-amber-500 text-amber-500'
                                                                : 'text-line-strong'
                                                        }`}
                                                    />
                                                </button>
                                            );
                                        })}
                                        <span className="ml-2 text-xs text-muted">
                                            {data.rating} dari 5
                                        </span>
                                    </div>
                                </div>

                                <div>
                                    <label
                                        htmlFor="comment"
                                        className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted"
                                    >
                                        Ulasan
                                    </label>
                                    <textarea
                                        id="comment"
                                        name="comment"
                                        rows={3}
                                        value={data.comment}
                                        onChange={(e) => setData('comment', e.target.value)}
                                        required
                                        maxLength={500}
                                        className={`field resize-none ${errors.comment ? 'field-error' : ''}`}
                                        placeholder="Contoh: Baksonya kenyal, kuahnya hangat. Pelayanannya ramah."
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className={`btn w-full ${submitClasses}`}
                                >
                                    {processing ? 'Mengirim...' : 'Kirim ulasan'}
                                </button>
                                <p className="text-center text-[10px] leading-relaxed text-muted">
                                    Ulasan tampil setelah dikirim. Satu ulasan per perangkat.
                                </p>
                            </form>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
