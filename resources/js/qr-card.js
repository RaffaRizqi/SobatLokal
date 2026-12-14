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

export function initQrCard(root) {
    const button = document.getElementById('qr-download');
    const card = document.getElementById('qr-printable');
    const svg = document.querySelector('#qr-svg svg');
    const meta = root.querySelector('[data-shop]');

    if (!button || !card || !svg || !meta) return;

    const shop = meta.dataset.shop || 'Toko';
    const category = (meta.dataset.category || 'UMKM').toUpperCase();
    const url = meta.dataset.url || '';
    const hours = meta.dataset.hours || 'Jam buka fleksibel';
    const slug = meta.dataset.slug || 'toko';

    const formatUrl = url.replace(/^https?:\/\//, '');

    button.addEventListener('click', async () => {
        const original = button.innerHTML;
        button.disabled = true;
        button.textContent = 'Menyiapkan gambar…';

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
            ctx.fillText(category, 72, 290);
            ctx.letterSpacing = '0px';

            ctx.fillStyle = '#FFFFFF';
            ctx.font = '800 86px "Plus Jakarta Sans", sans-serif';
            const nameLines = wrapLines(ctx, shop, width - 144, 2);
            nameLines.forEach((line, index) => {
                ctx.fillText(line, 72, 350 + index * 94);
            });

            ctx.fillStyle = 'rgba(255,255,255,0.7)';
            ctx.font = '500 24px "Inter", sans-serif';
            ctx.fillText(hours, 72, 478);

            // Kartu QR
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

            const qrImage = await loadImage(URL.createObjectURL(new Blob([svg.outerHTML], { type: 'image/svg+xml' })));
            const qrSize = 470;
            ctx.drawImage(qrImage, (width - qrSize) / 2, cardY + 48, qrSize, qrSize);

            ctx.fillStyle = '#18181B';
            ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('Scan untuk lihat katalog & promo', width / 2, cardY + 570);

            // Alamat etalase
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
            ctx.fillText(formatUrl, width / 2, 1326);

            ctx.fillStyle = '#6F6B63';
            ctx.font = '500 19px "Inter", sans-serif';
            ctx.fillText('Dibuat dengan SobatLokal · Etalase UMKM sekitar', width / 2, 1394);

            ctx.textAlign = 'left';

            canvas.toBlob((blob) => {
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = `kartu-qr-${slug}.png`;
                document.body.appendChild(link);
                link.click();
                link.remove();
                setTimeout(() => URL.revokeObjectURL(link.href), 3000);
                button.disabled = false;
                button.innerHTML = original;
            }, 'image/png');
        } catch (error) {
            console.error(error);
            button.disabled = false;
            button.textContent = 'Gagal, coba lagi';
        }
    });
}
