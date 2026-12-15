export function BrandIcon({ variant = 'brand', className = 'h-9 w-9 shrink-0' }) {
    const isWhite = variant === 'white';
    const background = isWhite ? '#FFFFFF' : '#D92332';
    const mark = isWhite ? '#D92332' : '#FFFFFF';

    return (
        <svg className={className} viewBox="0 0 40 40" fill="none" aria-hidden="true">
            <rect width="40" height="40" rx="12" fill={background} />
            <g
                transform="translate(8 8)"
                stroke={mark}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M6 7h12l1 13H5L6 7z" fill={mark} fillOpacity="0.15" />
                <path d="M9 7V5a3 3 0 0 1 6 0v2" />
                <path d="M9 12h6M10 15h4" />
            </g>
        </svg>
    );
}

export function BrandWordmark({ accent = 'text-brand', className = 'text-[19px]' }) {
    return (
        <span className={`font-display font-extrabold tracking-[-0.04em] ${className}`}>
            Sobat<span className={accent}>Lokal</span>
        </span>
    );
}

export default function BrandLogo({
    variant = 'brand',
    iconClassName = 'h-9 w-9 shrink-0',
    wordmarkClassName = 'text-[19px]',
    accent = 'text-brand',
    subtitle = null,
    subtitleClassName = 'mt-1 hidden text-[10px] font-medium text-muted lg:block',
}) {
    return (
        <span className="flex shrink-0 items-center gap-2.5">
            <BrandIcon variant={variant} className={iconClassName} />
            <span className="leading-none">
                <BrandWordmark accent={accent} className={`block ${wordmarkClassName}`} />
                {subtitle ? <span className={subtitleClassName}>{subtitle}</span> : null}
            </span>
        </span>
    );
}
