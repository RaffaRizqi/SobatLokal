import { useEffect, useRef, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeft,
    ArrowRight,
    Check,
    Copy,
    Download,
    ExternalLink,
    Image as ImageIcon,
    Info,
    Shield,
} from 'lucide-react';
import DashboardLayout from '../../Components/DashboardLayout';

const ACCENT_FALLBACK = '#C8452B';

const STEP_TITLES = ['Gaya', 'Foto', 'Caption', 'Terbit'];
const NEXT_LABELS = ['Lanjut pilih foto', 'Buat poster', 'Lanjut terbitkan'];
const CAPTION_TABS = [
    { key: 'whatsapp', label: 'WhatsApp' },
    { key: 'instagram', label: 'Instagram' },
    { key: 'tiktok', label: 'TikTok' },
];

function roundRect(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
}

function loadImage(src) {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.decoding = 'async';
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('Gambar tidak bisa dimuat.'));
        image.src = src;
    });
}

function sameOriginSrc(src) {
    try {
        const url = new URL(src, window.location.href);
        if (url.origin !== window.location.origin) {
            return url.pathname + url.search;
        }
        return url.href;
    } catch {
        return src;
    }
}

function drawCover(ctx, image, x, y, width, height) {
    const scale = Math.max(width / image.width, height / image.height);
    const drawWidth = image.width * scale;
    const drawHeight = image.height * scale;

    ctx.drawImage(
        image,
        x + (width - drawWidth) / 2,
        y + (height - drawHeight) / 2,
        drawWidth,
        drawHeight,
    );
}

function wrapLines(ctx, text, maxWidth, maxLines) {
    const words = String(text).trim().split(/\s+/).filter(Boolean);
    const lines = [];
    let current = '';

    for (const word of words) {
        const candidate = current ? `${current} ${word}` : word;
        if (ctx.measureText(candidate).width <= maxWidth || !current) {
            current = candidate;
        } else {
            lines.push(current);
            current = word;
            if (lines.length === maxLines) break;
        }
    }

    if (lines.length < maxLines && current) {
        lines.push(current);
    }

    if (lines.length === maxLines) {
        const consumed = lines.join(' ').split(/\s+/).length;
        if (consumed < words.length) {
            let last = lines[maxLines - 1];
            while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
                last = last.slice(0, -1).trimEnd();
            }
            lines[maxLines - 1] = `${last}…`;
        }
    }

    return lines;
}

function drawTrackedText(ctx, text, centerX, baseline, spacing) {
    const chars = [...text];
    const widths = chars.map((char) => ctx.measureText(char).width);
    const total = widths.reduce((sum, width) => sum + width, 0) + spacing * (chars.length - 1);
    let x = centerX - total / 2;

    ctx.textAlign = 'left';
    chars.forEach((char, index) => {
        ctx.fillText(char, x, baseline);
        x += widths[index] + spacing;
    });
}

function slugify(value) {
    return (
        String(value)
            .toLowerCase()
            .normalize('NFKD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '') || 'poster'
    );
}

export default function PosterStudio({
    profile,
    refs = [],
    products = [],
    posters = [],
    aiReady = false,
    today = '',
}) {
    const rootRef = useRef(null);
    const canvasRef = useRef(null);
    const photoInputRef = useRef(null);

    const [step, setStep] = useState(1);
    const [preset, setPreset] = useState(refs[0]?.key ?? 'ref-1');
    const [productPhoto, setProductPhoto] = useState(null);
    const [photoPreviewUrl, setPhotoPreviewUrl] = useState(null);
    const [referenceUpload, setReferenceUpload] = useState(null);
    const [productName, setProductName] = useState('');
    const [priceText, setPriceText] = useState('');
    const [notes, setNotes] = useState('');

    const [busy, setBusy] = useState(false);
    const [statusText, setStatusText] = useState('');
    const [errorMessage, setErrorMessage] = useState('');

    const [generated, setGenerated] = useState(false);
    const [dataUrl, setDataUrl] = useState(null);
    const [aiImageUsed, setAiImageUsed] = useState(false);
    const [captionSource, setCaptionSource] = useState('local');
    const [captions, setCaptions] = useState({
        whatsapp: '',
        instagram: '',
        tiktok: '',
    });
    const [activeCaptionTab, setActiveCaptionTab] = useState('whatsapp');
    const [copied, setCopied] = useState(false);

    const [publishTitle, setPublishTitle] = useState('');
    const [publishing, setPublishing] = useState(false);
    const [publishErrors, setPublishErrors] = useState({});

    const [confirmPosterId, setConfirmPosterId] = useState(null);
    const [deletingPosterId, setDeletingPosterId] = useState(null);

    useEffect(() => {
        return () => {
            if (photoPreviewUrl) {
                URL.revokeObjectURL(photoPreviewUrl);
            }
        };
    }, [photoPreviewUrl]);

    const goTo = (nextStep) => {
        setStep(nextStep);
        setErrorMessage('');
        rootRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const handlePhotoChange = (e) => {
        const file = e.target.files?.[0] ?? null;
        setProductPhoto(file);
        if (photoPreviewUrl) {
            URL.revokeObjectURL(photoPreviewUrl);
        }
        if (file) {
            setPhotoPreviewUrl(URL.createObjectURL(file));
        } else {
            setPhotoPreviewUrl(null);
        }
    };

    const handleQuickPick = (e) => {
        const selectedId = e.target.value;
        if (!selectedId) return;
        const found = products.find((p) => String(p.id) === String(selectedId));
        if (found) {
            setProductName(found.name);
            setPriceText(found.price_text);
        }
    };

    const drawPoster = async (payload) => {
        const canvas = canvasRef.current;
        if (!canvas) return null;

        await document.fonts.ready;

        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;
        const accent = /^#[0-9a-f]{6}$/i.test(payload.accent ?? '')
            ? payload.accent
            : ACCENT_FALLBACK;

        const baseImage = await loadImage(sameOriginSrc(payload.base_url));
        const productImage = await loadImage(sameOriginSrc(payload.product_url)).catch(() => null);

        ctx.clearRect(0, 0, width, height);
        drawCover(ctx, baseImage, 0, 0, width, height);

        const card = { x: 150, y: 220, width: 780, height: 760, radius: 36 };
        ctx.save();
        ctx.shadowColor = 'rgba(24, 24, 27, 0.35)';
        ctx.shadowBlur = 60;
        ctx.shadowOffsetY = 26;
        ctx.fillStyle = '#FFFFFF';
        roundRect(ctx, card.x, card.y, card.width, card.height, card.radius);
        ctx.fill();
        ctx.restore();

        const inset = 14;
        ctx.save();
        roundRect(
            ctx,
            card.x + inset,
            card.y + inset,
            card.width - inset * 2,
            card.height - inset * 2,
            card.radius - 8,
        );
        ctx.clip();
        if (productImage) {
            drawCover(
                ctx,
                productImage,
                card.x + inset,
                card.y + inset,
                card.width - inset * 2,
                card.height - inset * 2,
            );
        } else {
            const gradient = ctx.createLinearGradient(0, card.y, 0, card.y + card.height);
            gradient.addColorStop(0, '#F4EEE4');
            gradient.addColorStop(1, '#E6DCCB');
            ctx.fillStyle = gradient;
            ctx.fillRect(card.x, card.y, card.width, card.height);
            ctx.fillStyle = '#A8A29E';
            ctx.font = '600 34px "Inter", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('Foto produk', card.x + card.width / 2, card.y + card.height / 2);
        }
        ctx.restore();

        const scrim = ctx.createLinearGradient(0, height * 0.6, 0, height);
        scrim.addColorStop(0, 'rgba(12, 12, 14, 0)');
        scrim.addColorStop(0.42, 'rgba(12, 12, 14, 0.55)');
        scrim.addColorStop(1, 'rgba(12, 12, 14, 0.94)');
        ctx.fillStyle = scrim;
        ctx.fillRect(0, height * 0.58, width, height * 0.42);

        ctx.textAlign = 'center';

        const area = payload.area ? ` • ${payload.area}` : '';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.font = '700 27px "Plus Jakarta Sans", sans-serif';
        drawTrackedText(
            ctx,
            `${(payload.shop_name ?? profile.shop_name).toUpperCase()}${area.toUpperCase()}`,
            width / 2,
            998,
            2.6,
        );
        ctx.textAlign = 'center';

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 64px "Plus Jakarta Sans", sans-serif';
        const nameLines = wrapLines(ctx, payload.product_name ?? '', width - 180, 2);
        let baseline = 1082;
        nameLines.forEach((line) => {
            ctx.fillText(line, width / 2, baseline);
            baseline += 74;
        });
        const lastBaseline = baseline - 74;

        let notesBaseline = 0;
        if (notes) {
            notesBaseline = Math.min(lastBaseline + 52, 1190);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
            ctx.font = '500 32px "Inter", sans-serif';
            const noteLine = wrapLines(ctx, notes, width - 220, 1)[0] ?? '';
            ctx.fillText(noteLine, width / 2, notesBaseline);
        }

        const formattedPrice = String(payload.price_text ?? '').trim();
        if (formattedPrice) {
            let fontSize = 42;
            ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
            let textWidth = ctx.measureText(formattedPrice).width;
            while (textWidth > 760 && fontSize > 26) {
                fontSize -= 2;
                ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
                textWidth = ctx.measureText(formattedPrice).width;
            }

            const badgeHeight = 92;
            const badgeWidth = Math.max(280, textWidth + 96);
            const badgeX = (width - badgeWidth) / 2;
            const badgeY = Math.min(
                (notesBaseline || lastBaseline) + 34,
                height - 56 - badgeHeight,
            );

            ctx.save();
            ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
            ctx.shadowBlur = 34;
            ctx.shadowOffsetY = 14;
            ctx.fillStyle = accent;
            roundRect(ctx, badgeX, badgeY, badgeWidth, badgeHeight, badgeHeight / 2);
            ctx.fill();
            ctx.restore();

            ctx.fillStyle = '#FFFFFF';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(formattedPrice, width / 2, badgeY + badgeHeight / 2 + 2);
            ctx.textBaseline = 'alphabetic';
        }

        return canvas.toDataURL('image/jpeg', 0.92);
    };

    const generate = async () => {
        if (busy) return;

        if (!preset) {
            setErrorMessage('Pilih salah satu gaya poster dulu.');
            return;
        }
        if (!productPhoto) {
            setErrorMessage('Foto produk belum dipilih.');
            photoInputRef.current?.focus();
            return;
        }
        if (!productName.trim() || !priceText.trim()) {
            setErrorMessage('Nama produk dan harga perlu diisi.');
            return;
        }

        setBusy(true);
        setStatusText('Menyiapkan poster…');
        setErrorMessage('');

        try {
            const formData = new FormData();
            formData.append('preset', preset);
            formData.append('product_photo', productPhoto);
            formData.append('product_name', productName.trim());
            formData.append('price_text', priceText.trim());
            if (notes.trim()) {
                formData.append('notes', notes.trim());
            }
            if (referenceUpload) {
                formData.append('reference_upload', referenceUpload);
            }

            const xsrfCookie = document.cookie
                .split('; ')
                .find((row) => row.startsWith('XSRF-TOKEN='))
                ?.split('=')[1];
            const xsrfToken = xsrfCookie ? decodeURIComponent(xsrfCookie) : '';
            const csrf =
                document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') ?? '';

            const headers = {
                Accept: 'application/json',
            };
            if (xsrfToken) {
                headers['X-XSRF-TOKEN'] = xsrfToken;
            } else if (csrf) {
                headers['X-CSRF-TOKEN'] = csrf;
            }

            const response = await fetch('/dashboard/poster-studio/generate', {
                method: 'POST',
                body: formData,
                credentials: 'same-origin',
                headers,
            });

            if (!response.ok) {
                const payload = await response.json().catch(() => null);
                const message = payload?.errors
                    ? Object.values(payload.errors).flat()[0]
                    : payload?.message || 'Poster belum berhasil dibuat. Coba lagi.';
                throw new Error(message);
            }

            const payload = await response.json();
            const nextCaptions = {
                whatsapp: payload.captions?.whatsapp ?? '',
                instagram: payload.captions?.instagram ?? '',
                tiktok: payload.captions?.tiktok ?? '',
            };
            setCaptions(nextCaptions);
            setActiveCaptionTab('whatsapp');
            setCaptionSource(payload.caption_source ?? 'local');
            setAiImageUsed(Boolean(payload.ai_image));
            setPublishTitle(payload.product_name ?? productName.trim());

            const renderedUrl = await drawPoster(payload);
            setDataUrl(renderedUrl);
            setGenerated(true);
            setBusy(false);
            setStatusText('');
            goTo(3);
        } catch (err) {
            setBusy(false);
            setStatusText('');
            setErrorMessage(err.message || 'Poster belum berhasil dibuat. Coba lagi.');
        }
    };

    const handleNext = () => {
        if (busy) return;
        if (step === 1) {
            if (!preset) {
                setErrorMessage('Pilih salah satu gaya poster dulu.');
                return;
            }
            goTo(2);
            return;
        }
        if (step === 2) {
            generate();
            return;
        }
        if (step === 3) {
            if (!generated || !dataUrl) {
                setErrorMessage('Poster belum selesai dibuat. Coba kembali ke langkah foto.');
                return;
            }
            goTo(4);
        }
    };

    const handleCopyCaption = async () => {
        const text = captions[activeCaptionTab] ?? '';
        if (!text) return;

        try {
            await navigator.clipboard.writeText(text);
        } catch {
            const area = document.createElement('textarea');
            area.value = text;
            document.body.appendChild(area);
            area.select();
            document.execCommand('copy');
            area.remove();
        }
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
    };

    const handleDownload = () => {
        if (!dataUrl) return;
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = `poster-${slugify(profile.shop_name)}.jpg`;
        document.body.appendChild(link);
        link.click();
        link.remove();
    };

    const handlePublish = (e) => {
        e.preventDefault();
        if (!dataUrl || publishing) {
            if (!dataUrl) {
                setErrorMessage('Poster belum selesai dibuat. Kembali ke langkah foto.');
            }
            return;
        }

        const activeText = (captions[activeCaptionTab] ?? captions.whatsapp ?? '').trim();
        setPublishing(true);
        setPublishErrors({});

        router.post(
            '/dashboard/poster-studio/publish',
            {
                title: publishTitle.trim() || productName.trim(),
                caption: activeText,
                poster_image: dataUrl,
                captions_json: JSON.stringify(captions),
            },
            {
                onError: (errs) => {
                    setPublishErrors(errs);
                },
                onFinish: () => {
                    setPublishing(false);
                },
            },
        );
    };

    const handleDeletePoster = (posterId) => {
        if (deletingPosterId) return;
        setDeletingPosterId(posterId);
        router.delete(`/dashboard/poster-studio/${posterId}`, {
            preserveScroll: true,
            onFinish: () => {
                setDeletingPosterId(null);
                setConfirmPosterId(null);
            },
        });
    };

    const activeCaptionText = captions[activeCaptionTab] ?? '';
    const publishErrorList = Object.values(publishErrors).flat().filter(Boolean);

    return (
        <DashboardLayout pageTitle="Poster Studio" profile={profile}>
            <Head title="Poster Studio" />

            <div ref={rootRef}>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="eyebrow">Poster Studio</p>
                        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.035em]">
                            Bikin poster jualan dalam 4 langkah
                        </h1>
                        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
                            Pilih gaya, masukkan foto produk, lalu terbitkan. Caption WhatsApp,
                            Instagram, dan TikTok ikut dibuat otomatis.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {aiReady ? (
                            <span className="badge badge-open">AI aktif</span>
                        ) : (
                            <span className="badge bg-canvas text-muted">Mode lokal</span>
                        )}
                        <span className="text-xs text-muted">{today}</span>
                    </div>
                </div>

                {publishErrorList.length > 0 ? (
                    <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <div>
                            <p className="font-semibold">Poster belum bisa diterbitkan.</p>
                            <ul className="mt-1 list-inside list-disc text-xs">
                                {publishErrorList.map((err, idx) => (
                                    <li key={idx}>{err}</li>
                                ))}
                            </ul>
                        </div>
                    </div>
                ) : null}

                <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.92fr)]">
                    <div className="order-1">
                        <div className="card overflow-hidden">
                            <div className="border-b border-line bg-canvas/60 px-5 py-4">
                                <ol
                                    className="flex items-center gap-1.5 sm:gap-2"
                                    aria-label="Langkah membuat poster"
                                >
                                    {STEP_TITLES.map((label, idx) => {
                                        const number = idx + 1;
                                        const isActive = number === step;
                                        const isDone = number < step;
                                        return (
                                            <li
                                                key={label}
                                                className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2"
                                            >
                                                <span
                                                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold transition-colors ${
                                                        isActive
                                                            ? 'border-ink bg-ink text-white'
                                                            : isDone
                                                              ? 'border-brand bg-brand-soft text-brand'
                                                              : 'border-line-strong bg-white text-muted'
                                                    }`}
                                                >
                                                    {isDone ? '✓' : number}
                                                </span>
                                                <span
                                                    className={`truncate whitespace-nowrap text-[11px] font-semibold transition-colors ${
                                                        isActive
                                                            ? 'text-ink'
                                                            : isDone
                                                              ? 'text-brand'
                                                              : 'text-muted'
                                                    }`}
                                                >
                                                    {label}
                                                </span>
                                                {idx < STEP_TITLES.length - 1 ? (
                                                    <span className="ml-auto hidden h-px w-4 shrink-0 bg-line-strong sm:block" />
                                                ) : null}
                                            </li>
                                        );
                                    })}
                                </ol>
                            </div>

                            {step === 1 ? (
                                <section className="p-5">
                                    <h2 className="font-display text-lg font-bold">
                                        Pilih gaya poster
                                    </h2>
                                    <p className="mt-1 text-xs leading-relaxed text-muted">
                                        Semua gaya sudah berukuran 1080 × 1350, pas untuk feed dan
                                        status WhatsApp.
                                    </p>

                                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                        {refs.map((ref) => {
                                            const checked = preset === ref.key;
                                            return (
                                                <label
                                                    key={ref.key}
                                                    className="group relative cursor-pointer"
                                                >
                                                    <input
                                                        type="radio"
                                                        name="preset"
                                                        value={ref.key}
                                                        checked={checked}
                                                        onChange={() => {
                                                            setPreset(ref.key);
                                                            setGenerated(false);
                                                            setErrorMessage('');
                                                        }}
                                                        className="sr-only"
                                                    />
                                                    <span
                                                        className={`block overflow-hidden rounded-xl border-2 bg-white transition ${
                                                            checked
                                                                ? 'border-ink'
                                                                : 'border-line hover:border-ink/25'
                                                        }`}
                                                    >
                                                        <span className="relative block bg-canvas">
                                                            <img
                                                                src={ref.image_url}
                                                                alt={`Contoh gaya ${ref.label}`}
                                                                className="aspect-[4/5] w-full object-cover"
                                                                loading="lazy"
                                                            />
                                                        </span>
                                                        <span className="block p-3">
                                                            <span className="block text-sm font-semibold">
                                                                {ref.label}
                                                            </span>
                                                            <span className="mt-0.5 block text-[11px] leading-relaxed text-muted">
                                                                {ref.desc}
                                                            </span>
                                                        </span>
                                                    </span>
                                                    <span
                                                        className={`pointer-events-none absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full border shadow-sm transition-colors ${
                                                            checked
                                                                ? 'border-white bg-ink text-white'
                                                                : 'border-white/60 bg-white/90 text-transparent'
                                                        }`}
                                                    >
                                                        <Check className="h-3.5 w-3.5" />
                                                    </span>
                                                </label>
                                            );
                                        })}
                                    </div>
                                </section>
                            ) : null}

                            {step === 2 ? (
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        generate();
                                    }}
                                    className="p-5"
                                >
                                    <h2 className="font-display text-lg font-bold">
                                        Foto produk &amp; teks utama
                                    </h2>
                                    <p className="mt-1 text-xs leading-relaxed text-muted">
                                        Foto dari HP cukup. Usahakan objeknya terang dan tidak
                                        terlalu banyak latar.
                                    </p>

                                    {products.length > 0 ? (
                                        <div className="mt-4">
                                            <label htmlFor="ps-product-quick" className="label">
                                                Isi cepat dari produk
                                            </label>
                                            <select
                                                id="ps-product-quick"
                                                defaultValue=""
                                                onChange={handleQuickPick}
                                                className="field"
                                            >
                                                <option value="">
                                                    Pilih produk untuk mengisi nama &amp; harga
                                                </option>
                                                {products.map((product) => (
                                                    <option key={product.id} value={product.id}>
                                                        {product.name} — {product.price_text}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    ) : null}

                                    <div className="mt-4">
                                        <span className="label">
                                            Foto produk <span className="text-brand">*</span>
                                        </span>
                                        <label
                                            htmlFor="product_photo"
                                            className="group relative flex cursor-pointer items-center gap-4 rounded-xl border border-dashed border-line-strong bg-canvas/50 p-4 transition hover:border-ink/35 hover:bg-canvas"
                                        >
                                            <span className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-white text-muted">
                                                {photoPreviewUrl ? (
                                                    <img
                                                        src={photoPreviewUrl}
                                                        alt="Pratinjau foto"
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    <ImageIcon className="h-6 w-6" />
                                                )}
                                            </span>
                                            <span className="min-w-0">
                                                <span className="block text-sm font-semibold">
                                                    Pilih foto produk
                                                </span>
                                                <span className="mt-0.5 block text-[11px] leading-relaxed text-muted">
                                                    JPG, PNG, atau WebP. Maksimal 5 MB. Foto tegak
                                                    paling pas.
                                                </span>
                                                {productPhoto ? (
                                                    <span className="mt-1 block truncate text-[11px] font-medium text-brand">
                                                        {productPhoto.name} ·{' '}
                                                        {(productPhoto.size / 1024 / 1024).toFixed(
                                                            1,
                                                        )}{' '}
                                                        MB
                                                    </span>
                                                ) : null}
                                            </span>
                                            <input
                                                ref={photoInputRef}
                                                id="product_photo"
                                                name="product_photo"
                                                type="file"
                                                accept="image/jpeg,image/png,image/webp"
                                                className="sr-only"
                                                onChange={handlePhotoChange}
                                            />
                                        </label>
                                    </div>

                                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                                        <div>
                                            <label htmlFor="product_name" className="label">
                                                Nama produk <span className="text-brand">*</span>
                                            </label>
                                            <input
                                                id="product_name"
                                                name="product_name"
                                                type="text"
                                                maxLength={80}
                                                required
                                                value={productName}
                                                onChange={(e) => setProductName(e.target.value)}
                                                className="field"
                                                placeholder="Kopi susu gula aren"
                                            />
                                        </div>
                                        <div>
                                            <label htmlFor="price_text" className="label">
                                                Harga / promo <span className="text-brand">*</span>
                                            </label>
                                            <input
                                                id="price_text"
                                                name="price_text"
                                                type="text"
                                                maxLength={80}
                                                required
                                                value={priceText}
                                                onChange={(e) => setPriceText(e.target.value)}
                                                className="field"
                                                placeholder="Rp18.000 / beli 2 hemat 5rb"
                                            />
                                        </div>
                                    </div>

                                    <div className="mt-4">
                                        <label htmlFor="notes" className="label">
                                            Catatan kecil{' '}
                                            <span className="font-normal normal-case tracking-normal text-muted">
                                                (opsional)
                                            </span>
                                        </label>
                                        <input
                                            id="notes"
                                            name="notes"
                                            type="text"
                                            maxLength={200}
                                            value={notes}
                                            onChange={(e) => setNotes(e.target.value)}
                                            className="field"
                                            placeholder="Pesan sebelum jam 8 malam"
                                        />
                                    </div>

                                    <details className="mt-4 rounded-xl border border-line bg-canvas/40 px-4 py-3">
                                        <summary className="cursor-pointer text-xs font-semibold text-ink-soft">
                                            Punya contoh poster sendiri?
                                        </summary>
                                        <div className="mt-3">
                                            <label htmlFor="reference_upload" className="label">
                                                Foto referensi{' '}
                                                <span className="font-normal normal-case tracking-normal text-muted">
                                                    (opsional)
                                                </span>
                                            </label>
                                            <input
                                                id="reference_upload"
                                                name="reference_upload"
                                                type="file"
                                                accept="image/jpeg,image/png,image/webp"
                                                onChange={(e) =>
                                                    setReferenceUpload(e.target.files?.[0] ?? null)
                                                }
                                                className="block w-full text-xs text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-ink file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-zinc-800"
                                            />
                                            <p className="hint">
                                                Dipakai AI sebagai acuan warna dan suasana. Kalau
                                                kosong, SobatLokal memakai gaya yang kamu pilih di
                                                langkah 1.
                                            </p>
                                        </div>
                                    </details>
                                </form>
                            ) : null}

                            {step === 3 ? (
                                <section className="p-5">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div>
                                            <h2 className="font-display text-lg font-bold">
                                                Poster siap dilihat pembeli
                                            </h2>
                                            <p className="mt-1 text-xs leading-relaxed text-muted">
                                                Cek pratinjau di samping, lalu pilih atau sunting
                                                caption yang paling pas.
                                            </p>
                                        </div>
                                        <span
                                            className={`badge ${
                                                captionSource === 'ai'
                                                    ? 'badge-open'
                                                    : 'bg-canvas text-muted'
                                            }`}
                                        >
                                            {captionSource === 'ai'
                                                ? 'Dibuat AI'
                                                : 'Template lokal'}
                                        </span>
                                    </div>

                                    <div
                                        className="mt-4 flex gap-1 rounded-lg bg-canvas p-1"
                                        role="tablist"
                                        aria-label="Jenis caption"
                                    >
                                        {CAPTION_TABS.map((tab) => {
                                            const active = activeCaptionTab === tab.key;
                                            return (
                                                <button
                                                    key={tab.key}
                                                    type="button"
                                                    role="tab"
                                                    aria-selected={active}
                                                    onClick={() => setActiveCaptionTab(tab.key)}
                                                    className={`flex-1 rounded-md px-2 py-2 text-[11px] font-semibold transition ${
                                                        active
                                                            ? 'bg-white text-ink shadow-sm'
                                                            : 'text-muted hover:text-ink'
                                                    }`}
                                                >
                                                    {tab.label}
                                                </button>
                                            );
                                        })}
                                    </div>

                                    <div className="mt-3">
                                        <textarea
                                            rows={7}
                                            maxLength={2000}
                                            value={activeCaptionText}
                                            onChange={(e) =>
                                                setCaptions((prev) => ({
                                                    ...prev,
                                                    [activeCaptionTab]: e.target.value,
                                                }))
                                            }
                                            className="field resize-none font-sans text-xs leading-relaxed"
                                            aria-label="Sunting caption"
                                        />
                                    </div>

                                    <div className="mt-3 flex items-center justify-between gap-3">
                                        <p className="text-[11px] leading-relaxed text-muted">
                                            Caption bisa disunting langsung di sini atau di langkah
                                            berikutnya.
                                        </p>
                                        <button
                                            type="button"
                                            onClick={handleCopyCaption}
                                            className="btn btn-outline btn-sm shrink-0"
                                        >
                                            {copied ? (
                                                <Check className="h-3.5 w-3.5" />
                                            ) : (
                                                <Copy className="h-3.5 w-3.5" />
                                            )}
                                            <span>{copied ? 'Tersalin' : 'Salin'}</span>
                                        </button>
                                    </div>

                                    <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-line bg-white px-3.5 py-3 text-[11px] leading-relaxed text-muted">
                                        <p>
                                            {aiImageUsed ? (
                                                <>
                                                    <strong className="font-semibold text-ink">
                                                        AI aktif.
                                                    </strong>{' '}
                                                    Gambar dasar dibuat dari referensi yang kamu
                                                    pilih, lalu foto produkmu ditempel otomatis.
                                                    Caption tetap bisa kamu sunting.
                                                </>
                                            ) : (
                                                <>
                                                    <strong className="font-semibold text-ink">
                                                        Mode lokal.
                                                    </strong>{' '}
                                                    Poster dibuat dari template pilihanmu dan foto
                                                    produkmu, jadi tetap bisa dipakai tanpa koneksi
                                                    AI. Caption disusun dengan gaya bahasa jualan
                                                    sehari-hari.
                                                </>
                                            )}
                                        </p>
                                    </div>
                                </section>
                            ) : null}

                            {step === 4 ? (
                                <section className="p-5">
                                    <h2 className="font-display text-lg font-bold">
                                        Terbitkan ke etalase
                                    </h2>
                                    <p className="mt-1 text-xs leading-relaxed text-muted">
                                        Poster akan muncul di galeri tokomu. Pembeli bisa membuka
                                        poster dan menyalin captionnya.
                                    </p>

                                    <form onSubmit={handlePublish} className="mt-4 space-y-4">
                                        <div>
                                            <label htmlFor="publish-title" className="label">
                                                Judul poster
                                            </label>
                                            <input
                                                id="publish-title"
                                                name="title"
                                                type="text"
                                                maxLength={150}
                                                required
                                                value={publishTitle}
                                                onChange={(e) => setPublishTitle(e.target.value)}
                                                className="field"
                                                placeholder="Promo kopi susu gula aren"
                                            />
                                        </div>

                                        <div>
                                            <label htmlFor="publish-caption" className="label">
                                                Caption terpilih
                                            </label>
                                            <textarea
                                                id="publish-caption"
                                                name="caption"
                                                rows={7}
                                                maxLength={2000}
                                                required
                                                value={activeCaptionText}
                                                onChange={(e) =>
                                                    setCaptions((prev) => ({
                                                        ...prev,
                                                        [activeCaptionTab]: e.target.value,
                                                    }))
                                                }
                                                className="field resize-none"
                                            />
                                            <p className="hint">
                                                Ini caption yang tampil paling dulu saat pembeli
                                                membuka poster. Tab WhatsApp, Instagram, dan TikTok
                                                tetap tersimpan.
                                            </p>
                                        </div>

                                        <div className="rounded-xl border border-line bg-canvas/60 p-3">
                                            <div className="flex items-center justify-between gap-3">
                                                <div className="flex items-center gap-2 text-xs font-medium text-ink-soft">
                                                    <ImageIcon className="h-4 w-4 text-muted" />
                                                    poster-{slugify(profile.shop_name)}.jpg
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={handleDownload}
                                                    disabled={!dataUrl}
                                                    className="btn btn-outline btn-sm"
                                                >
                                                    <Download className="h-3.5 w-3.5" />
                                                    Unduh
                                                </button>
                                            </div>
                                            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
                                                Simpan dulu kalau mau dipakai manual di status
                                                WhatsApp atau feed. Poster tetap terbit di etalase.
                                            </p>
                                        </div>

                                        <button
                                            type="submit"
                                            disabled={publishing}
                                            className="btn btn-primary w-full"
                                        >
                                            {publishing ? 'Menerbitkan…' : 'Terbitkan poster'}
                                        </button>
                                    </form>
                                </section>
                            ) : null}

                            {errorMessage ? (
                                <div
                                    className="mx-5 mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-800"
                                    role="alert"
                                >
                                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                                    <span>{errorMessage}</span>
                                </div>
                            ) : null}

                            <div className="flex items-center gap-3 border-t border-line bg-white px-5 py-4">
                                {step > 1 ? (
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => goTo(step - 1)}
                                        className="btn btn-outline btn-sm"
                                    >
                                        <ArrowLeft className="h-3.5 w-3.5" />
                                        Kembali
                                    </button>
                                ) : null}
                                <div className="ml-auto flex items-center gap-2">
                                    {statusText ? (
                                        <span
                                            className="text-[11px] text-muted"
                                            role="status"
                                            aria-live="polite"
                                        >
                                            {statusText}
                                        </span>
                                    ) : null}
                                    {step < 4 ? (
                                        <button
                                            type="button"
                                            disabled={busy}
                                            onClick={handleNext}
                                            className="btn btn-primary btn-sm"
                                        >
                                            <span>{NEXT_LABELS[step - 1]}</span>
                                            <ArrowRight className="h-3.5 w-3.5" />
                                        </button>
                                    ) : null}
                                </div>
                            </div>
                        </div>

                        <p className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-muted">
                            <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                            Foto hanya dipakai untuk poster tokomu. Tidak ditampilkan di direktori
                            sampai kamu menerbitkannya.
                        </p>
                    </div>

                    <div className="order-2">
                        <div className="lg:sticky lg:top-24">
                            <div className="overflow-hidden rounded-2xl border border-line bg-ink p-3 shadow-lift">
                                <div
                                    className={`relative flex aspect-[4/5] items-center justify-center overflow-hidden rounded-xl bg-zinc-900 ${
                                        step >= 3 ? 'ring-1 ring-white/10' : ''
                                    }`}
                                >
                                    <canvas
                                        ref={canvasRef}
                                        width={1080}
                                        height={1350}
                                        style={{ aspectRatio: '4 / 5' }}
                                        className={`h-full w-full object-contain ${
                                            generated ? '' : 'hidden'
                                        }`}
                                    />
                                    {!generated ? (
                                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 p-8 text-center">
                                            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/70">
                                                <ImageIcon className="h-5 w-5" />
                                            </span>
                                            <p className="font-display text-sm font-bold text-white/90">
                                                Pratinjau poster
                                            </p>
                                            <p className="max-w-[220px] text-[11px] leading-relaxed text-white/50">
                                                Pilih gaya dan masukkan foto produk. Hasilnya akan
                                                tampil di sini sebelum diterbitkan.
                                            </p>
                                        </div>
                                    ) : null}
                                </div>
                                <div className="mt-2 flex items-center justify-between px-1 pb-0.5">
                                    <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-white/40">
                                        1080 × 1350 px
                                    </span>
                                    {generated && dataUrl ? (
                                        <button
                                            type="button"
                                            onClick={handleDownload}
                                            className="flex items-center gap-1.5 text-[11px] font-semibold text-white/80 hover:text-white"
                                        >
                                            <Download className="h-3.5 w-3.5" />
                                            Unduh JPG
                                        </button>
                                    ) : null}
                                </div>
                            </div>

                            <div className="mt-3 rounded-xl border border-line bg-white p-4">
                                <div className="flex items-start gap-2.5">
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                                        <Info className="h-4 w-4" />
                                    </span>
                                    <div>
                                        <p className="text-xs font-semibold">Captions siap pakai</p>
                                        <p className="mt-1 text-[11px] leading-relaxed text-muted">
                                            Setiap poster membawa 3 versi caption: singkat untuk
                                            WhatsApp, bercerita untuk Instagram, dan ringkas untuk
                                            TikTok.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {posters.length > 0 ? (
                    <section className="mt-10">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                            <div>
                                <p className="eyebrow">Galeri</p>
                                <h2 className="mt-2 font-display text-2xl font-bold">
                                    Poster yang sudah terbit
                                </h2>
                            </div>
                            {profile.storefront_url ? (
                                <a
                                    href={`${profile.storefront_url}#poster`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink"
                                >
                                    Lihat di etalase
                                    <ExternalLink className="h-3.5 w-3.5" />
                                </a>
                            ) : null}
                        </div>

                        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                            {posters.map((poster) => {
                                const isConfirming = confirmPosterId === poster.id;
                                return (
                                    <div key={poster.id} className="group">
                                        <div className="overflow-hidden rounded-xl border border-line bg-white">
                                            <img
                                                src={poster.image_url}
                                                alt={`Poster ${poster.title}`}
                                                className="aspect-[4/5] w-full object-cover"
                                            />
                                        </div>
                                        <div className="mt-2 flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <p className="line-clamp-2 text-xs font-semibold leading-snug">
                                                    {poster.title}
                                                </p>
                                                <p className="mt-0.5 text-[10px] text-muted">
                                                    {poster.created_at_label}
                                                </p>
                                            </div>
                                            <div className="shrink-0">
                                                {!isConfirming ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => setConfirmPosterId(poster.id)}
                                                        className="text-[10px] font-medium text-muted hover:text-red-600"
                                                    >
                                                        Hapus
                                                    </button>
                                                ) : (
                                                    <div className="flex items-center gap-1">
                                                        <button
                                                            type="button"
                                                            disabled={
                                                                deletingPosterId === poster.id
                                                            }
                                                            onClick={() =>
                                                                handleDeletePoster(poster.id)
                                                            }
                                                            className="rounded bg-red-600 px-1.5 py-1 text-[10px] font-semibold text-white hover:bg-red-700"
                                                        >
                                                            Ya
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setConfirmPosterId(null)}
                                                            className="rounded border border-line px-1.5 py-1 text-[10px] font-medium text-muted"
                                                        >
                                                            Batal
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                ) : null}
            </div>
        </DashboardLayout>
    );
}
