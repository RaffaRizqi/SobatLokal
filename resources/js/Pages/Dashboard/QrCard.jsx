import { useRef, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Check, Copy, Download, Printer } from 'lucide-react';
import DashboardLayout from '../../Components/DashboardLayout';
import BrandLogo from '../../Components/BrandLogo';

function wrapLines(ctx, text, maxWidth, maxLines = 2) {
    const words = String(text).trim().split(/\s+/);
    const lines = [];
    let line = '';

    for (const word of words) {
        const candidate = line ? `${line} ${word}` : word;
        if (ctx.measureText(candidate).width <= maxWidth) {
            line = candidate;
        } else {
            if (line) lines.push(line);
            line = word;
            if (lines.length === maxLines - 1) break;
        }
    }

    if (line) lines.push(line);
    return lines.slice(0, maxLines);
}

async function loadImage(src) {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.src = src;
    await image.decode();
    return image;
}

export default function QrCard({ profile, url, qrSvg }) {
    const qrRef = useRef(null);
    const [downloading, setDownloading] = useState(false);
    const [downloadError, setDownloadError] = useState(false);
    const [copied, setCopied] = useState(false);

    const shortAddress = profile.address
        ? profile.address.length > 34
            ? `${profile.address.slice(0, 31)}…`
            : profile.address
        : 'Indonesia';

    const handleDownloadPng = async () => {
        const svgEl = qrRef.current?.querySelector('svg');
        if (!svgEl || downloading) return;

        setDownloading(true);
        setDownloadError(false);

        try {
            await document.fonts.ready;

            const width = 1080;
            const height = 1440;
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');

            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, width, height);

            // Pita atas terracotta
            ctx.fillStyle = '#C8452B';
            ctx.fillRect(0, 0, width, 520);

            // Logo mark sederhana
            ctx.fillStyle = 'rgba(255,255,255,0.16)';
            ctx.beginPath();
            ctx.roundRect(72, 66, 84, 84, 24);
            ctx.fill();
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 6;
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(94, 112);
            ctx.lineTo(100, 88);
            ctx.lineTo(128, 88);
            ctx.lineTo(134, 112);
            ctx.moveTo(100, 112);
            ctx.lineTo(100, 136);
            ctx.lineTo(128, 136);
            ctx.lineTo(128, 112);
            ctx.moveTo(109, 136);
            ctx.lineTo(109, 122);
            ctx.lineTo(119, 122);
            ctx.lineTo(119, 136);
            ctx.stroke();

            ctx.fillStyle = '#FFFFFF';
            ctx.font = '800 40px "Plus Jakarta Sans", sans-serif';
            ctx.textBaseline = 'middle';
            ctx.fillText('SobatLokal', 178, 108);

            ctx.font = '600 20px "Inter", sans-serif';
            ctx.fillStyle = 'rgba(255,255,255,0.65)';
            ctx.fillText('ETALASE RESMI', 180, 140);

            ctx.fillStyle = 'rgba(255,255,255,0.7)';
            ctx.font = '700 22px "Inter", sans-serif';
            ctx.letterSpacing = '6px';
            ctx.fillText((profile.category_label || 'UMKM').toUpperCase(), 72, 290);
            ctx.letterSpacing = '0px';

            ctx.fillStyle = '#FFFFFF';
            ctx.font = '800 86px "Plus Jakarta Sans", sans-serif';
            const nameLines = wrapLines(ctx, profile.shop_name || 'Toko', width - 144, 2);
            nameLines.forEach((line, index) => {
                ctx.fillText(line, 72, 350 + index * 94);
            });

            ctx.fillStyle = 'rgba(255,255,255,0.7)';
            ctx.font = '500 24px "Inter", sans-serif';
            ctx.fillText(profile.open_hours || 'Jam buka fleksibel', 72, 478);

            const cardX = 72;
            const cardY = 588;
            const cardW = width - 144;
            const cardH = 630;
            ctx.fillStyle = '#FFFFFF';
            ctx.strokeStyle = '#E9E4DA';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.roundRect(cardX, cardY, cardW, cardH, 36);
            ctx.fill();
            ctx.stroke();

            const svgUrl = URL.createObjectURL(
                new Blob([svgEl.outerHTML], { type: 'image/svg+xml' }),
            );
            const qrImage = await loadImage(svgUrl);
            const qrSize = 470;
            ctx.drawImage(qrImage, (width - qrSize) / 2, cardY + 48, qrSize, qrSize);
            URL.revokeObjectURL(svgUrl);

            ctx.fillStyle = '#18181B';
            ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('Scan untuk lihat katalog & promo', width / 2, cardY + 570);

            ctx.fillStyle = '#FAF9F6';
            ctx.beginPath();
            ctx.roundRect(72, 1262, width - 144, 92, 20);
            ctx.fill();
            ctx.fillStyle = '#6F6B63';
            ctx.font = '600 18px "Inter", sans-serif';
            ctx.letterSpacing = '4px';
            ctx.fillText('ALAMAT ETALASE', width / 2, 1292);
            ctx.letterSpacing = '0px';
            ctx.fillStyle = '#3F3F46';
            ctx.font = '500 22px "Inter", sans-serif';
            ctx.fillText(url.replace(/^https?:\/\//, ''), width / 2, 1326);

            ctx.fillStyle = '#6F6B63';
            ctx.font = '500 19px "Inter", sans-serif';
            ctx.fillText('Dibuat dengan SobatLokal · Etalase UMKM sekitar', width / 2, 1394);
            ctx.textAlign = 'left';

            canvas.toBlob((blob) => {
                if (!blob) {
                    setDownloading(false);
                    setDownloadError(true);
                    return;
                }
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = `kartu-qr-${profile.slug || 'toko'}.png`;
                document.body.appendChild(link);
                link.click();
                link.remove();
                setTimeout(() => URL.revokeObjectURL(link.href), 3000);
                setDownloading(false);
            }, 'image/png');
        } catch {
            setDownloading(false);
            setDownloadError(true);
        }
    };

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(url);
        } catch {
            const area = document.createElement('textarea');
            area.value = url;
            document.body.appendChild(area);
            area.select();
            document.execCommand('copy');
            area.remove();
        }
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
    };

    return (
        <DashboardLayout pageTitle="Kartu QR" profile={profile}>
            <Head title="Kartu QR" />

            <style>{`
                @media print {
                    body * { visibility: hidden !important; }
                    #qr-printable, #qr-printable * { visibility: visible !important; }
                    #qr-printable {
                        position: fixed !important;
                        inset: 0 !important;
                        margin: auto !important;
                        width: 105mm !important;
                        height: auto !important;
                        box-shadow: none !important;
                        border: 1px solid #e9e4da !important;
                    }
                    @page { size: A6 portrait; margin: 10mm; }
                }
            `}</style>

            <div>
                <Link
                    href="/dashboard/pengaturan"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Kembali ke pengaturan
                </Link>
                <h1 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.035em]">
                    Kartu QR siap cetak
                </h1>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
                    Tempel di meja, gerobak, atau etalase. Pembeli tinggal scan untuk membuka
                    katalog dan promo terbaru.
                </p>
            </div>

            <div className="mt-7 grid gap-8 lg:grid-cols-[1fr_0.8fr] lg:gap-12">
                <div className="rounded-2xl border border-line bg-[#F3EFE7] p-5 md:p-8">
                    <div
                        id="qr-printable"
                        className="mx-auto w-full max-w-[360px] overflow-hidden rounded-2xl border border-line bg-white shadow-soft"
                    >
                        <div className="relative bg-brand px-6 pb-7 pt-6 text-white">
                            <div className="flex items-center justify-between">
                                <BrandLogo
                                    variant="white"
                                    iconClassName="h-7 w-7 shrink-0"
                                    wordmarkClassName="text-sm"
                                    accentClassName="text-rose-300"
                                />
                                <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/70">
                                    Etalase resmi
                                </span>
                            </div>
                            <p className="mt-7 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/70">
                                {profile.category_label}
                            </p>
                            <h2 className="mt-1.5 font-display text-[26px] font-extrabold leading-[1.1] tracking-[-0.03em]">
                                {profile.shop_name}
                            </h2>
                            <p className="mt-2 text-xs text-white/70">
                                {profile.open_hours || 'Jam buka fleksibel'}
                            </p>
                        </div>

                        <div className="px-6 py-6">
                            <div className="mx-auto w-fit rounded-xl border border-line bg-white p-3">
                                <div
                                    id="qr-svg"
                                    ref={qrRef}
                                    className="h-40 w-40 [&>svg]:h-full [&>svg]:w-full"
                                    dangerouslySetInnerHTML={{ __html: qrSvg }}
                                />
                            </div>
                            <p className="mt-5 text-center text-[13px] font-semibold leading-snug">
                                Scan untuk lihat katalog, promo, dan pesan langsung.
                            </p>
                            <p className="mt-1 text-center text-[10px] leading-relaxed text-muted">
                                Buka kamera HP, arahkan ke kode QR. Tidak perlu unduh aplikasi.
                            </p>

                            <div className="mt-5 rounded-lg bg-canvas px-3 py-2.5 text-center">
                                <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted">
                                    Alamat etalase
                                </p>
                                <p className="mt-1 break-all text-[11px] font-medium text-ink-soft">
                                    {url}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center justify-between border-t border-line px-6 py-3">
                            <span className="text-[9px] uppercase tracking-[0.14em] text-muted">
                                {shortAddress}
                            </span>
                            <span className="text-[9px] font-semibold text-brand">
                                sobatlokal.id
                            </span>
                        </div>
                    </div>

                    <p className="mt-4 text-center text-[11px] text-muted">
                        Pratinjau. Ukuran cetak yang disarankan 6 × 9 cm.
                    </p>
                </div>

                <div className="space-y-5">
                    <div className="card p-5">
                        <h2 className="font-display text-base font-bold">Cara pakai</h2>
                        <ol className="mt-3 space-y-3">
                            <li className="flex gap-3 text-sm text-ink-soft">
                                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-canvas text-[10px] font-bold">
                                    1
                                </span>
                                Unduh gambar PNG, lalu cetak seukuran kartu nama atau sedikit lebih
                                besar.
                            </li>
                            <li className="flex gap-3 text-sm text-ink-soft">
                                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-canvas text-[10px] font-bold">
                                    2
                                </span>
                                Tempel di meja kasir, gerobak, atau dekat tempat pembayaran.
                            </li>
                            <li className="flex gap-3 text-sm text-ink-soft">
                                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-canvas text-[10px] font-bold">
                                    3
                                </span>
                                Pembeli scan, melihat katalog, lalu memesan lewat WhatsApp.
                            </li>
                        </ol>
                    </div>

                    <div className="space-y-2.5">
                        <button
                            type="button"
                            onClick={handleDownloadPng}
                            disabled={downloading}
                            className="btn btn-primary w-full"
                        >
                            <Download className="h-4 w-4" />
                            {downloading
                                ? 'Menyiapkan gambar…'
                                : downloadError
                                  ? 'Gagal, coba lagi'
                                  : 'Unduh kartu (PNG)'}
                        </button>
                        <button
                            type="button"
                            onClick={() => window.print()}
                            className="btn btn-outline w-full"
                        >
                            <Printer className="h-4 w-4" />
                            Cetak langsung
                        </button>
                        <button type="button" onClick={handleCopy} className="btn btn-outline w-full">
                            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                            <span>{copied ? 'Tautan tersalin' : 'Salin tautan etalase'}</span>
                        </button>
                    </div>

                    <div className="rounded-xl border border-line bg-canvas p-4">
                        <p className="text-xs leading-relaxed text-muted">
                            Kartu QR ini otomatis mengarah ke etalase kamu. Jika katalog berubah,
                            kartu yang sudah dicetak tetap berlaku.
                        </p>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
