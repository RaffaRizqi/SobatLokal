import { initials } from '../lib/format';

/**
 * Avatar pengguna: foto bila sudah diunggah, kalau belum inisial nama.
 * Ukuran diatur lewat `className` (mis. "h-11 w-11"), default 40px.
 */
export default function UserAvatar({ user, className = 'h-10 w-10', textClassName = 'text-xs', alt = '' }) {
    if (!user) {
        return null;
    }

    if (user.avatar_url) {
        return (
            <img
                src={user.avatar_url}
                alt={alt || `Foto profil ${user.name || 'pengguna'}`}
                className={`shrink-0 rounded-full object-cover ${className}`}
                loading="lazy"
            />
        );
    }

    return (
        <span
            aria-hidden="true"
            className={`flex shrink-0 items-center justify-center rounded-full bg-ink font-bold text-white ${textClassName} ${className}`}
        >
            {initials(user.name)}
        </span>
    );
}
