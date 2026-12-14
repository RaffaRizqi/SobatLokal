const ACCENT_FALLBACK = '#C8452B';

const STEP_LABELS = [
    'Lanjut pilih foto',
    'Buat poster',
    'Lanjut terbitkan',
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

/** Samakan host gambar dengan halaman supaya canvas tidak ter-taint. */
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
            if (lines.length === maxLines) {
                break;
            }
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
    return String(value)
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'poster';
}

export function initPosterStudio(root) {
    const form = root.querySelector('#poster-form');
    const canvas = root.querySelector('#poster-canvas');
    const placeholder = root.querySelector('#ps-placeholder');
    const frame = root.querySelector('#ps-canvas-frame');
    const backBtn = root.querySelector('#ps-back');
    const nextBtn = root.querySelector('#ps-next');
    const nextLabel = root.querySelector('[data-next-label]');
    const status = root.querySelector('#ps-status');
    const errorBox = root.querySelector('#ps-error');
    const errorText = errorBox?.querySelector('[data-error-text]');
    const photoInput = root.querySelector('#product_photo');
    const photoPreview = root.querySelector('#ps-photo-preview');
    const photoIcon = root.querySelector('#ps-photo-icon');
    const photoName = root.querySelector('#ps-photo-name');
    const quickPick = root.querySelector('#ps-product-quick');
    const nameInput = root.querySelector('#product_name');
    const priceInput = root.querySelector('#price_text');
    const notesInput = root.querySelector('#notes');
    const captionPreview = root.querySelector('#ps-caption-preview');
    const captionSource = root.querySelector('#ps-caption-source');
    const aiNote = root.querySelector('#ps-ai-note');
    const copyBtn = root.querySelector('#ps-copy-caption');
    const publishForm = root.querySelector('#publish-form');
    const publishTitle = root.querySelector('#publish-title');
    const publishCaption = root.querySelector('#publish-caption');
    const publishImage = root.querySelector('#publish-image');
    const publishCaptions = root.querySelector('#publish-captions');
    const downloadButtons = [
        root.querySelector('#download-poster'),
        root.querySelector('#download-poster-preview'),
    ].filter(Boolean);

    if (!form || !canvas) {
        return;
    }

    const csrf = document.querySelector('meta[name="csrf-token"]')?.content ?? '';
    const shopName = root.dataset.shop ?? 'SobatLokal';
    const state = {
        step: 1,
        generated: false,
        busy: false,
        captions: null,
        activeCaption: 'whatsapp',
        dataUrl: null,
        render: null,
    };

    const stepPanels = [...root.querySelectorAll('.ps-step')];
    const stepDots = [...root.querySelectorAll('[data-step-dot]')];

    function showError(message) {
        if (!errorBox || !errorText) {
            return;
        }

        if (!message) {
            errorBox.classList.add('hidden');
            errorBox.classList.remove('flex');
            errorText.textContent = '';
            return;
        }

        errorText.textContent = message;
        errorBox.classList.remove('hidden');
        errorBox.classList.add('flex');
        if (state.step !== 4) {
            errorBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    }

    function setBusy(busy, message = '') {
        state.busy = busy;
        nextBtn.disabled = busy;
        backBtn.disabled = busy;
        nextBtn.classList.toggle('opacity-60', busy);
        if (message) {
            status.textContent = message;
            status.classList.remove('hidden');
        } else {
            status.textContent = '';
            status.classList.add('hidden');
        }
    }

    function paintSteps() {
        stepPanels.forEach((panel) => {
            panel.hidden = Number(panel.dataset.step) !== state.step;
        });

        stepDots.forEach((dot) => {
            const number = Number(dot.dataset.stepDot);
            const circle = dot.querySelector('[data-step-number]');
            const label = dot.querySelector('[data-step-label]');
            const isActive = number === state.step;
            const isDone = number < state.step;

            circle.className = `flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold transition-colors ${
                isActive
                    ? 'border-ink bg-ink text-white'
                    : isDone
                      ? 'border-brand bg-brand-soft text-brand'
                      : 'border-line-strong bg-white text-muted'
            }`;
            circle.textContent = isDone ? '✓' : String(number);
            label.className = `truncate text-[11px] font-semibold transition-colors ${
                isActive ? 'text-ink' : isDone ? 'text-brand' : 'text-muted'
            }`;
        });

        backBtn.hidden = state.step === 1;
        nextBtn.hidden = state.step === 4;
        if (state.step <= 3) {
            nextLabel.textContent = STEP_LABELS[state.step - 1];
        }

        if (state.step >= 3) {
            frame.classList.add('ring-1', 'ring-white/10');
        }
    }

    function goTo(step) {
        state.step = step;
        showError('');
        paintSteps();
        root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function selectedPreset() {
        return form.querySelector('input[name="preset"]:checked')?.value ?? null;
    }

    function renderCaptions() {
        if (!state.captions) {
            return;
        }

        const text = state.captions[state.activeCaption] ?? state.captions.whatsapp ?? '';
        captionPreview.textContent = text;
        if (publishCaption) {
            publishCaption.value = text;
        }
        if (publishCaptions) {
            publishCaptions.value = JSON.stringify(state.captions);
        }

        root.querySelectorAll('[data-cap-tab]').forEach((tab) => {
            const active = tab.dataset.capTab === state.activeCaption;
            tab.classList.toggle('bg-white', active);
            tab.classList.toggle('text-ink', active);
            tab.classList.toggle('shadow-sm', active);
            tab.classList.toggle('text-muted', !active);
            tab.setAttribute('aria-selected', active ? 'true' : 'false');
        });
    }

    function setDownloadEnabled(enabled) {
        downloadButtons.forEach((button) => button.classList.toggle('hidden', !enabled));
        downloadButtons.forEach((button) => button.classList.toggle('flex', enabled));
    }

    async function drawPoster(payload) {
        await document.fonts.ready;

        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;
        const accent = /^#[0-9a-f]{6}$/i.test(payload.accent ?? '') ? payload.accent : ACCENT_FALLBACK;

        const baseImage = await loadImage(sameOriginSrc(payload.base_url));
        const productImage = await loadImage(sameOriginSrc(payload.product_url)).catch(() => null);

        ctx.clearRect(0, 0, width, height);
        drawCover(ctx, baseImage, 0, 0, width, height);

        // Kartu foto produk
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
        roundRect(ctx, card.x + inset, card.y + inset, card.width - inset * 2, card.height - inset * 2, card.radius - 8);
        ctx.clip();
        if (productImage) {
            drawCover(ctx, productImage, card.x + inset, card.y + inset, card.width - inset * 2, card.height - inset * 2);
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

        // Scrim bawah
        const scrim = ctx.createLinearGradient(0, height * 0.6, 0, height);
        scrim.addColorStop(0, 'rgba(12, 12, 14, 0)');
        scrim.addColorStop(0.42, 'rgba(12, 12, 14, 0.55)');
        scrim.addColorStop(1, 'rgba(12, 12, 14, 0.94)');
        ctx.fillStyle = scrim;
        ctx.fillRect(0, height * 0.58, width, height * 0.42);

        ctx.textAlign = 'center';

        // Nama toko + area
        const area = payload.area ? ` • ${payload.area}` : '';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.font = '700 27px "Plus Jakarta Sans", sans-serif';
        drawTrackedText(ctx, `${(payload.shop_name ?? shopName).toUpperCase()}${area.toUpperCase()}`, width / 2, 998, 2.6);
        ctx.textAlign = 'center';

        // Nama produk
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 64px "Plus Jakarta Sans", sans-serif';
        const nameLines = wrapLines(ctx, payload.product_name ?? '', width - 180, 2);
        let baseline = 1082;
        nameLines.forEach((line) => {
            ctx.fillText(line, width / 2, baseline);
            baseline += 74;
        });
        const lastBaseline = baseline - 74;

        // Catatan
        let notesBaseline = 0;
        if (payload.notes) {
            notesBaseline = Math.min(lastBaseline + 52, 1190);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
            ctx.font = '500 32px "Inter", sans-serif';
            const noteLine = wrapLines(ctx, payload.notes, width - 220, 1)[0] ?? '';
            ctx.fillText(noteLine, width / 2, notesBaseline);
        }

        // Badge harga
        const priceText = String(payload.price_text ?? '').trim();
        if (priceText) {
            let fontSize = 42;
            ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
            let textWidth = ctx.measureText(priceText).width;
            while (textWidth > 760 && fontSize > 26) {
                fontSize -= 2;
                ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
                textWidth = ctx.measureText(priceText).width;
            }

            const badgeHeight = 92;
            const badgeWidth = Math.max(280, textWidth + 96);
            const badgeX = (width - badgeWidth) / 2;
            const badgeY = Math.min((notesBaseline || lastBaseline) + 34, height - 56 - badgeHeight);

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
            ctx.fillText(priceText, width / 2, badgeY + badgeHeight / 2 + 2);
            ctx.textBaseline = 'alphabetic';
        }

        state.dataUrl = canvas.toDataURL('image/jpeg', 0.92);
        if (publishImage) {
            publishImage.value = state.dataUrl;
        }

        canvas.classList.remove('hidden');
        placeholder?.classList.add('hidden');
    }

    async function generate() {
        if (state.busy) {
            return;
        }

        if (!selectedPreset()) {
            showError('Pilih salah satu gaya poster dulu.');
            return;
        }

        if (!photoInput.files?.length) {
            showError('Foto produk belum dipilih.');
            photoInput.focus();
            return;
        }

        if (!nameInput.value.trim() || !priceInput.value.trim()) {
            showError('Nama produk dan harga perlu diisi.');
            (!nameInput.value.trim() ? nameInput : priceInput).focus();
            return;
        }

        setBusy(true, 'Menyiapkan poster…');
        showError('');

        try {
            const response = await fetch(root.dataset.generateUrl, {
                method: 'POST',
                body: new FormData(form),
                headers: {
                    'X-CSRF-TOKEN': csrf,
                    Accept: 'application/json',
                },
            });

            if (!response.ok) {
                const payload = await response.json().catch(() => null);
                const message = payload?.errors
                    ? Object.values(payload.errors).flat()[0]
                    : payload?.message || 'Poster belum berhasil dibuat. Coba lagi.';
                throw new Error(message);
            }

            const payload = await response.json();
            state.captions = payload.captions;
            state.activeCaption = 'whatsapp';

            await drawPoster(payload);

            if (publishTitle) {
                publishTitle.value = payload.product_name;
            }
            if (publishImage) {
                publishImage.value = state.dataUrl;
            }

            state.generated = true;
            state.render = payload;
            setDownloadEnabled(true);

            if (captionSource) {
                captionSource.textContent = payload.caption_source === 'ai' ? 'Dibuat AI' : 'Template lokal';
                captionSource.className = payload.caption_source === 'ai'
                    ? 'badge badge-open'
                    : 'badge bg-canvas text-muted';
            }

            if (aiNote) {
                aiNote.innerHTML = payload.ai_image
                    ? '<strong class="font-semibold text-ink">AI aktif.</strong> Gambar dasar dibuat dari referensi yang kamu pilih, lalu foto produkmu ditempel otomatis. Caption tetap bisa kamu sunting.'
                    : '<strong class="font-semibold text-ink">Mode lokal.</strong> Poster dibuat dari template pilihanmu dan foto produkmu, jadi tetap bisa dipakai tanpa koneksi AI. Caption disusun dengan gaya bahasa jualan sehari-hari.';
            }

            renderCaptions();
            goTo(3);
            setBusy(false);
        } catch (error) {
            setBusy(false);
            showError(error.message || 'Poster belum berhasil dibuat. Coba lagi.');
        }
    }

    function next() {
        if (state.busy) {
            return;
        }

        if (state.step === 1) {
            if (!selectedPreset()) {
                showError('Pilih salah satu gaya poster dulu.');
                return;
            }
            goTo(2);
            return;
        }

        if (state.step === 2) {
            generate();
            return;
        }

        if (state.step === 3) {
            if (!state.generated || !state.dataUrl) {
                showError('Poster belum selesai dibuat. Coba kembali ke langkah foto.');
                return;
            }
            if (publishImage) {
                publishImage.value = state.dataUrl;
            }
            renderCaptions();
            goTo(4);
        }
    }

    nextBtn?.addEventListener('click', next);

    backBtn?.addEventListener('click', () => {
        if (state.step > 1) {
            goTo(state.step - 1);
        }
    });

    form.querySelectorAll('input[name="preset"]').forEach((input) => {
        input.addEventListener('change', () => {
            state.generated = false;
            showError('');
        });
    });

    photoInput?.addEventListener('change', () => {
        const file = photoInput.files?.[0];
        if (!file) {
            photoPreview?.classList.add('hidden');
            photoIcon?.classList.remove('hidden');
            if (photoName) photoName.textContent = '';
            return;
        }

        if (photoPreview) {
            if (photoPreview.dataset.url) {
                URL.revokeObjectURL(photoPreview.dataset.url);
            }
            const url = URL.createObjectURL(file);
            photoPreview.dataset.url = url;
            photoPreview.src = url;
            photoPreview.classList.remove('hidden');
        }
        photoIcon?.classList.add('hidden');
        if (photoName) {
            photoName.textContent = `${file.name} · ${(file.size / 1024 / 1024).toFixed(1)} MB`;
        }
    });

    quickPick?.addEventListener('change', () => {
        const option = quickPick.options[quickPick.selectedIndex];
        if (!option || !option.value) {
            return;
        }
        if (nameInput) nameInput.value = option.dataset.name ?? '';
        if (priceInput) priceInput.value = option.dataset.price ?? '';
    });

    root.querySelectorAll('[data-cap-tab]').forEach((tab) => {
        tab.addEventListener('click', () => {
            state.activeCaption = tab.dataset.capTab;
            renderCaptions();
        });
    });

    copyBtn?.addEventListener('click', async () => {
        const text = state.captions?.[state.activeCaption] ?? '';
        if (!text) {
            return;
        }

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

        const label = copyBtn.querySelector('span');
        const original = label?.textContent ?? 'Salin';
        if (label) label.textContent = 'Tersalin';
        setTimeout(() => {
            if (label) label.textContent = original;
        }, 1800);
    });

    async function download() {
        if (!state.dataUrl) {
            return;
        }

        const link = document.createElement('a');
        link.href = state.dataUrl;
        link.download = `poster-${slugify(shopName)}.jpg`;
        document.body.appendChild(link);
        link.click();
        link.remove();
    }

    downloadButtons.forEach((button) => button.addEventListener('click', download));

    publishForm?.addEventListener('submit', (event) => {
        if (!state.dataUrl) {
            event.preventDefault();
            showError('Poster belum selesai dibuat. Kembali ke langkah foto.');
            return;
        }

        publishImage.value = state.dataUrl;
        publishCaptions.value = JSON.stringify(state.captions ?? {});
        if (!publishCaption.value.trim()) {
            publishCaption.value = state.captions?.whatsapp ?? '';
        }

        const submit = publishForm.querySelector('button[type="submit"]');
        if (submit) {
            submit.disabled = true;
            submit.innerHTML = 'Menerbitkan…';
        }
    });

    // Keyboard: Enter di langkah 1/2 memajukan wizard, bukan submit form.
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        generate();
    });

    if (canvas.getContext) {
        // Samakan rasio CSS canvas dengan resolusi aslinya.
        canvas.style.aspectRatio = '4 / 5';
    }

    paintSteps();
    setDownloadEnabled(false);
}
