import { useEffect, useState } from 'react';
import { usePage } from '@inertiajs/react';
import { AlertCircle, Check, X } from 'lucide-react';

export default function FlashToast() {
    const { flash } = usePage().props;
    const statusMessage = flash?.status || null;
    const errorMessage = flash?.error || null;
    const message = errorMessage || statusMessage;
    const isError = Boolean(errorMessage);

    const [visible, setVisible] = useState(Boolean(message));

    useEffect(() => {
        if (!message) {
            setVisible(false);
            return;
        }

        setVisible(true);
        const timer = setTimeout(() => setVisible(false), 5200);
        return () => clearTimeout(timer);
    }, [message, flash]);

    if (!visible || !message) {
        return null;
    }

    return (
        <div
            className="fixed inset-x-4 bottom-20 z-50 mx-auto flex max-w-lg items-start gap-3 rounded-2xl border border-line bg-white px-4 py-3.5 shadow-lift md:bottom-5"
            role={isError ? 'alert' : 'status'}
        >
            <span
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                    isError ? 'bg-red-100 text-red-700' : 'bg-brand-soft text-brand'
                }`}
            >
                {isError ? <AlertCircle className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
            </span>
            <p className="flex-1 text-sm leading-relaxed text-ink-soft">{message}</p>
            <button
                type="button"
                onClick={() => setVisible(false)}
                className="-mr-1 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-canvas hover:text-ink"
                aria-label="Tutup notifikasi"
            >
                <X className="h-4 w-4" />
            </button>
        </div>
    );
}
