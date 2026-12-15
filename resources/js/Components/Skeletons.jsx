/**
 * Placeholder saat data direktori/katalog sedang dimuat.
 * Bentuknya meniru ShopCard: baris di ponsel, kartu foto-atas mulai tablet.
 */
export function ShopCardSkeleton() {
    return (
        <div className="card flex overflow-hidden rounded-2xl border border-line bg-white sm:flex-col">
            <div className="w-[104px] shrink-0 animate-pulse self-stretch bg-line/60 sm:h-44 sm:w-full" />
            <div className="flex flex-1 flex-col gap-2.5 p-3 sm:p-4">
                <div className="h-2.5 w-20 animate-pulse rounded bg-line/70 sm:hidden" />
                <div className="h-3.5 w-3/4 animate-pulse rounded bg-line/70" />
                <div className="h-2.5 w-1/2 animate-pulse rounded bg-line/50" />
                <div className="mt-auto flex items-center justify-between pt-3">
                    <div className="h-4 w-16 animate-pulse rounded bg-line/60" />
                    <div className="h-3 w-10 animate-pulse rounded bg-line/50" />
                </div>
            </div>
        </div>
    );
}

export function PromoSkeleton() {
    return (
        <div className="card flex overflow-hidden rounded-2xl border border-line bg-white sm:flex-col">
            <div className="w-[104px] shrink-0 animate-pulse self-stretch bg-line/60 sm:h-40 sm:w-full" />
            <div className="flex flex-1 flex-col gap-2.5 p-3 sm:p-4">
                <div className="h-2.5 w-14 animate-pulse rounded bg-line/60" />
                <div className="h-3.5 w-4/5 animate-pulse rounded bg-line/70" />
                <div className="mt-auto flex items-center justify-between pt-3">
                    <div className="h-4 w-20 animate-pulse rounded bg-line/60" />
                    <div className="h-8 w-16 animate-pulse rounded-lg bg-line/60" />
                </div>
            </div>
        </div>
    );
}

export default function ListSkeleton({ count = 6, variant = 'shop', className = '' }) {
    const Item = variant === 'promo' ? PromoSkeleton : ShopCardSkeleton;

    return (
        <div
            className={`grid gap-2.5 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3 ${className}`}
            aria-hidden="true"
        >
            {Array.from({ length: count }).map((_, index) => (
                <Item key={index} />
            ))}
        </div>
    );
}