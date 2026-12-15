import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Trash2, Upload } from 'lucide-react';

const MAX_BYTES = 2 * 1024 * 1024;
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Dropzone gambar sederhana tanpa dependency.
 * - Pratinjau langsung memakai URL.createObjectURL (di-revoke saat berubah/unmount).
 * - Menolak file > 2 MB atau tipe di luar JPG/PNG/WebP dengan pesan jelas.
 */
export default function ImageDropzone({
    id,
    label,
    description,
    aspect = 'square',
    currentUrl = null,
    file = null,
    onSelect,
    onRemove,
    error,
    initials = null,
    removeRequested = false,
}) {
    const inputRef = useRef(null);
    const [preview, setPreview] = useState(currentUrl);
    const [localError, setLocalError] = useState('');

    useEffect(() => {
        if (!file) {
            setPreview(currentUrl);
            return undefined;
        }

        const objectUrl = URL.createObjectURL(file);
        setPreview(objectUrl);

        return () => URL.revokeObjectURL(objectUrl);
    }, [file, currentUrl]);

    const handleFiles = (files) => {
        const picked = files?.[0];
        if (!picked) return;

        if (!ACCEPTED.includes(picked.type)) {
            setLocalError('Format harus JPG, PNG, atau WebP.');
            return;
        }

        if (picked.size > MAX_BYTES) {
            setLocalError('Ukuran maksimal 2 MB. Kompres dulu fotonya, ya.');
            return;
        }

        setLocalError('');
        onSelect?.(picked);
    };

    const shownError = localError || error;
    const isSquare = aspect === 'square';

    return (
        <div>
            <div className="flex items-baseline justify-between gap-2">
                <p className="label !mb-0">{label}</p>
                <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
                    {isSquare ? '1:1 · maks 2 MB' : '16:9 · maks 2 MB'}
                </span>
            </div>

            <div
                className={`mt-2 flex flex-col gap-3 rounded-xl border border-dashed p-3 sm:flex-row sm:items-center ${
                    shownError ? 'border-brand bg-brand-soft/40' : 'border-line-strong bg-canvas'
                }`}
            >
                <div
                    className={`relative flex shrink-0 items-center justify-center overflow-hidden border border-line bg-white ${
                        isSquare ? 'h-20 w-20 rounded-xl' : 'aspect-[16/9] w-full rounded-lg sm:w-40'
                    }`}
                >
                    {preview ? (
                        <img
                            src={preview}
                            alt={`Pratinjau ${label.toLowerCase()}`}
                            className="h-full w-full object-cover"
                        />
                    ) : isSquare && initials ? (
                        <span className="font-display text-lg font-extrabold text-muted">
                            {initials}
                        </span>
                    ) : (
                        <ImagePlus className="h-5 w-5 text-muted" aria-hidden="true" />
                    )}
                </div>

                <div className="min-w-0 flex-1">
                    <p className="text-xs leading-relaxed text-muted">{description}</p>

                    <div className="mt-2 flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => inputRef.current?.click()}
                            className="btn btn-outline btn-sm min-h-11"
                        >
                            <Upload className="h-3.5 w-3.5" />
                            {preview ? 'Ganti gambar' : 'Pilih gambar'}
                        </button>
                        {preview || removeRequested ? (
                            <button
                                type="button"
                                onClick={() => {
                                    setLocalError('');
                                    onRemove?.();
                                }}
                                className="btn btn-outline btn-sm min-h-11 !text-brand hover:!border-brand/40"
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                                Hapus
                            </button>
                        ) : null}
                    </div>

                    <input
                        ref={inputRef}
                        id={id}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        onChange={(event) => {
                            handleFiles(event.target.files);
                            event.target.value = '';
                        }}
                    />
                </div>
            </div>

            {shownError ? (
                <p className="mt-1.5 text-xs font-medium text-brand">{shownError}</p>
            ) : null}
        </div>
    );
}
