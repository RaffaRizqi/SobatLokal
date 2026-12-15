export function rupiah(amount) {
    const num = Number.isFinite(Number(amount)) ? Math.round(Number(amount)) : 0;
    return 'Rp' + num.toLocaleString('id-ID');
}

export function initials(name) {
    if (!name || typeof name !== 'string') return 'SL';
    const words = name.trim().split(/\s+/).filter(Boolean);
    const letters = words.slice(0, 2).map((word) => word.charAt(0).toUpperCase());
    return letters.join('') || 'SL';
}
