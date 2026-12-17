import { Head, Link, useForm } from '@inertiajs/react';
import { MessageSquare, Star } from 'lucide-react';
import DashboardLayout from '../../Components/DashboardLayout';
import { initials } from '../../lib/format';

function ReplyForm({ reviewId }) {
    const { data, setData, patch, processing, errors } = useForm({
        seller_reply: '',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        patch(`/dashboard/ulasan/${reviewId}/balas`, {
            preserveScroll: true,
        });
    };

    return (
        <form onSubmit={handleSubmit} className="mt-4">
            <label htmlFor={`reply-${reviewId}`} className="label">
                Balas sebagai pemilik toko
            </label>
            <textarea
                id={`reply-${reviewId}`}
                name="seller_reply"
                rows={2}
                maxLength={500}
                required
                value={data.seller_reply}
                onChange={(e) => setData('seller_reply', e.target.value)}
                className="field resize-none"
                placeholder="Contoh: Terima kasih sudah mampir, kak. Kami tunggu lagi ya."
            />
            {errors.seller_reply ? (
                <p className="mt-1.5 text-xs font-medium text-red-600">{errors.seller_reply}</p>
            ) : null}
            <div className="mt-2.5 flex justify-end">
                <button type="submit" disabled={processing} className="btn btn-primary btn-sm">
                    {processing ? 'Mengirim…' : 'Kirim balasan'}
                </button>
            </div>
        </form>
    );
}

export default function Reviews({ profile, reviews, average = null, unanswered = 0 }) {
    const items = reviews?.data ?? [];
    const links = reviews?.links ?? [];

    return (
        <DashboardLayout pageTitle="Ulasan pembeli" profile={profile}>
            <Head title="Ulasan pembeli" />

            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="eyebrow">Ulasan</p>
                    <h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.035em]">
                        Kata pembeli
                    </h1>
                    <p className="mt-2 max-w-xl text-sm text-muted">
                        Balasan yang ramah membuat calon pembeli lebih yakin. Tidak perlu panjang,
                        yang penting sopan dan jelas.
                    </p>
                </div>
                <div className="flex shrink-0 gap-3">
                    <div className="rounded-xl border border-line bg-white px-4 py-3">
                        <p className="whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                            Rata-rata
                        </p>
                        <p className="mt-1 font-display text-xl font-bold tabular-nums">
                            {average !== null
                                ? Number(average).toFixed(1).replace('.', ',')
                                : '-'}
                        </p>
                    </div>
                    <div className="rounded-xl border border-line bg-white px-4 py-3">
                        <p className="whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                            Perlu balasan
                        </p>
                        <p className="mt-1 font-display text-xl font-bold tabular-nums">
                            {unanswered}
                        </p>
                    </div>
                </div>
            </div>

            {items.length === 0 ? (
                <div className="mt-7 rounded-2xl border border-dashed border-line-strong bg-white px-6 py-16 text-center">
                    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-canvas text-muted">
                        <MessageSquare className="h-5 w-5" />
                    </span>
                    <h2 className="mt-4 font-display text-lg font-bold">Belum ada ulasan</h2>
                    <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-muted">
                        Minta pembeli membuka etalase setelah memesan, atau tempel kartu QR di
                        dekat kasir.
                    </p>
                    <Link href="/dashboard/pengaturan/kartu-qr" className="btn btn-outline mt-5">
                        Buat kartu QR
                    </Link>
                </div>
            ) : (
                <>
                    <div className="mt-7 space-y-4">
                        {items.map((review) => (
                            <article key={review.id} className="card p-5">
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                    <div className="flex items-center gap-3">
                                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-canvas text-xs font-bold text-ink-soft">
                                            {initials(review.reviewer_name)}
                                        </span>
                                        <div>
                                            <p className="text-sm font-semibold">
                                                {review.reviewer_name}
                                            </p>
                                            <div className="mt-1 flex items-center gap-1">
                                                {[1, 2, 3, 4, 5].map((i) => (
                                                    <Star
                                                        key={i}
                                                        className={`h-3.5 w-3.5 ${
                                                            i <= review.rating
                                                                ? 'fill-amber-500 text-amber-500'
                                                                : 'text-line-strong'
                                                        }`}
                                                    />
                                                ))}
                                                <span className="ml-1.5 text-[11px] text-muted">
                                                    {review.created_at_label}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <span
                                        className={`badge w-fit ${
                                            review.seller_reply
                                                ? 'bg-brand-soft text-brand'
                                                : 'bg-promo-soft text-promo'
                                        }`}
                                    >
                                        {review.seller_reply ? 'Sudah dibalas' : 'Belum dibalas'}
                                    </span>
                                </div>

                                <p className="mt-4 text-sm leading-relaxed text-ink-soft">
                                    {review.comment}
                                </p>

                                {review.seller_reply ? (
                                    <div className="mt-4 border-l-2 border-brand/40 pl-4">
                                        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-brand">
                                            Balasan toko · {review.replied_at_label}
                                        </p>
                                        <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                                            {review.seller_reply}
                                        </p>
                                    </div>
                                ) : (
                                    <ReplyForm reviewId={review.id} />
                                )}
                            </article>
                        ))}
                    </div>

                    {links.length > 3 ? (
                        <nav
                            className="mt-6 flex flex-wrap items-center justify-center gap-1.5"
                            aria-label="Navigasi halaman ulasan"
                        >
                            {links.map((link, idx) =>
                                link.url ? (
                                    <Link
                                        key={idx}
                                        href={link.url}
                                        className={`inline-flex min-h-11 items-center rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                                            link.active
                                                ? 'border-ink bg-ink text-white'
                                                : 'border-line bg-white text-ink-soft hover:border-ink/25'
                                        }`}
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                    />
                                ) : (
                                    <span
                                        key={idx}
                                        className="inline-flex min-h-11 items-center rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs text-muted opacity-60"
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
