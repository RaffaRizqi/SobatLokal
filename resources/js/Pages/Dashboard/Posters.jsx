import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    Check,
    Copy,
    Download,
    Image as ImageIcon,
    Plus,
    Trash2,
} from 'lucide-react';
import DashboardLayout from '../../Components/DashboardLayout';

const FILTER_TABS = [
    { key: 'semua', label: 'Semua' },
    { key: 'published', label: 'Terbit' },
    { key: 'draft', label: 'Draf' },
];

function buildDownloadName(title, id) {
    const slug = String(title || 'poster')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    return `${slug || 'poster'}-${id}.jpg`;
}

export default function Posters({ profile = null, posters = [], counts = {} }) {
    const [filter, setFilter] = useState('semua');
    const [copiedId, setCopiedId] = useState(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);
    const [deletingId, setDeletingId] = useState(null);

    const totalCount = Number(counts.total ?? posters.length);
    const publishedCount = Number(
        counts.published ?? posters.filter((poster) => poster.is_published).length,
    );
    const draftCount = Number(
        counts.draft ?? posters.filter((poster) => !poster.is_published).length,
    );

    const visiblePosters = posters.filter((poster) => {
        if (filter === 'published') return Boolean(poster.is_published);
        if (filter === 'draft') return !poster.is_published;
        return true;
    });

    const handleCopyCaption = async (poster) => {
        const text = poster.caption || '';
        if (!text) return;

        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(text);
            } else {
                const textarea = document.createElement('textarea');
                textarea.value = text;
                textarea.setAttribute('readonly', '');
                textarea.style.position = 'absolute';
                textarea.style.left = '-9999px';
                document.body.appendChild(textarea);
                textarea.select();
                document.execCommand('copy');
                document.body.removeChild(textarea);
            }
            setCopiedId(poster.id);
            setTimeout(() => {
                setCopiedId((prev) => (prev === poster.id ? null : prev));
            }, 2000);
        } catch {
            // Abaikan bila browser memblokir akses clipboard.
        }
    };

    const handleDelete = (posterId) => {
        if (deletingId === posterId) return;
        setDeletingId(posterId);
        router.delete(`/dashboard/poster-studio/${posterId}`, {
            preserveScroll: true,
            onFinish: () => {
                setDeletingId(null);
                setConfirmDeleteId(null);
            },
        });
    };

    return (
        <DashboardLayout pageTitle="Galeri poster" profile={profile}>
            <Head title="Galeri poster" />

            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="eyebrow">Poster promosi</p>
                    <h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.035em]">
                        Galeri poster toko
                    </h1>
                    <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
                        Semua poster yang pernah dibuat di Poster Studio tersimpan di sini. Salin
                        caption atau unduh ulang kapan saja.
                    </p>
                </div>

                <Link
                    href="/dashboard/poster-studio"
                    className="btn btn-primary min-h-[44px] shrink-0 self-start sm:self-auto"
                >
                    <Plus className="h-4 w-4" />
                    Buat poster baru
                </Link>
            </div>

            {/* Filter tab */}
            <div className="mt-6 flex flex-wrap items-center gap-2">
                {FILTER_TABS.map((tab) => {
                    const active = filter === tab.key;
                    const count =
                        tab.key === 'semua'
                            ? totalCount
                            : tab.key === 'published'
                              ? publishedCount
                              : draftCount;

                    return (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setFilter(tab.key)}
                            className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                                active
                                    ? 'bg-ink text-white'
                                    : 'border border-line bg-white text-ink-soft hover:border-ink/25'
                            }`}
                        >
                            <span>{tab.label}</span>
                            <span
                                className={`rounded-full px-2 py-0.5 text-[11px] tabular-nums ${
                                    active ? 'bg-white/15 text-white' : 'bg-canvas text-muted'
                                }`}
                            >
                                {count}
                            </span>
                        </button>
                    );
                })}
            </div>

            {visiblePosters.length === 0 ? (
                <div className="mt-7 rounded-2xl border border-dashed border-line-strong bg-white px-6 py-16 text-center">
                    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-canvas text-muted">
                        <ImageIcon className="h-5 w-5" />
                    </span>
                    <h2 className="mt-4 font-display text-lg font-bold">
                        {totalCount === 0
                            ? 'Belum ada poster promosi'
                            : 'Tidak ada poster di kategori ini'}
                    </h2>
                    <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-muted">
                        {totalCount === 0
                            ? 'Unggah foto produk di Poster Studio untuk membuat poster siap sebar ke WhatsApp dan media sosial.'
                            : 'Coba pilih tab lain atau buat poster baru di Poster Studio.'}
                    </p>
                    <Link
                        href="/dashboard/poster-studio"
                        className="btn btn-outline mt-5 min-h-[44px]"
                    >
                        Buka Poster Studio
                    </Link>
                </div>
            ) : (
                <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {visiblePosters.map((poster) => {
                        const isCopied = copiedId === poster.id;
                        const isConfirming = confirmDeleteId === poster.id;
                        const isDeleting = deletingId === poster.id;

                        return (
                            <article
                                key={poster.id}
                                className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white"
                            >
                                <div className="relative aspect-[4/5] w-full overflow-hidden bg-canvas">
                                    {poster.image_url ? (
                                        <img
                                            src={poster.image_url}
                                            alt={poster.title}
                                            loading="lazy"
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center text-muted">
                                            <ImageIcon className="h-8 w-8" />
                                        </div>
                                    )}
                                    <span
                                        className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                            poster.is_published
                                                ? 'bg-ink text-white'
                                                : 'bg-white/95 text-ink-soft shadow-soft'
                                        }`}
                                    >
                                        {poster.is_published ? 'Terbit' : 'Draf'}
                                    </span>
                                </div>

                                <div className="flex flex-1 flex-col p-4 sm:p-5">
                                    <div className="flex items-start justify-between gap-2">
                                        <h2 className="font-display text-base font-bold leading-snug text-ink">
                                            {poster.title}
                                        </h2>
                                    </div>
                                    {poster.created_at_label ? (
                                        <p className="mt-1 text-xs text-muted">
                                            Dibuat {poster.created_at_label}
                                        </p>
                                    ) : null}

                                    {poster.caption ? (
                                        <p className="mt-3 line-clamp-3 rounded-xl bg-canvas p-3 text-xs leading-relaxed text-ink-soft">
                                            {poster.caption}
                                        </p>
                                    ) : null}

                                    <div className="mt-auto pt-4">
                                        {isConfirming ? (
                                            <div className="rounded-xl border border-red-200 bg-brand-soft p-3">
                                                <p className="text-xs font-semibold text-ink">
                                                    Hapus poster ini dari galeri?
                                                </p>
                                                <div className="mt-2.5 flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(poster.id)}
                                                        disabled={isDeleting}
                                                        className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-brand px-3 text-xs font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60"
                                                    >
                                                        {isDeleting ? 'Menghapus…' : 'Ya, hapus'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setConfirmDeleteId(null)}
                                                        disabled={isDeleting}
                                                        className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-line bg-white px-3 text-xs font-semibold text-ink-soft hover:border-ink/25"
                                                    >
                                                        Batal
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="flex flex-wrap items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => handleCopyCaption(poster)}
                                                    disabled={!poster.caption}
                                                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-3 text-xs font-semibold text-ink-soft transition hover:border-ink/25 disabled:opacity-50"
                                                >
                                                    {isCopied ? (
                                                        <>
                                                            <Check className="h-3.5 w-3.5 text-brand" />
                                                            Tersalin
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Copy className="h-3.5 w-3.5" />
                                                            Salin caption
                                                        </>
                                                    )}
                                                </button>

                                                {poster.image_url ? (
                                                    <a
                                                        href={poster.image_url}
                                                        download={buildDownloadName(
                                                            poster.title,
                                                            poster.id,
                                                        )}
                                                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-3 text-xs font-semibold text-ink-soft transition hover:border-ink/25"
                                                        title="Unduh poster"
                                                    >
                                                        <Download className="h-3.5 w-3.5" />
                                                        <span className="sr-only sm:not-sr-only">
                                                            Unduh
                                                        </span>
                                                    </a>
                                                ) : null}

                                                <button
                                                    type="button"
                                                    onClick={() => setConfirmDeleteId(poster.id)}
                                                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-line bg-white text-muted transition hover:border-red-200 hover:bg-brand-soft hover:text-brand"
                                                    title="Hapus poster"
                                                    aria-label={`Hapus poster ${poster.title}`}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}
        </DashboardLayout>
    );
}
