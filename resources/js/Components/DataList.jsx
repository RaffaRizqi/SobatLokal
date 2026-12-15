/**
 * Pola daftar bersama agar tidak ada "kartu di dalam kartu" atau "tabel di dalam tabel".
 *
 * - < 768px  : satu kolom, tiap item = baris daftar dengan pemisah garis (`divide-y`).
 * - >= 768px : tabel rapi dengan header melekat dan zebra halus.
 *
 * Aturan pakai:
 *   <DataList>{rows.map(r => <DataRow>…<DataField label="Kota">…</DataField></DataRow>)}</DataList>
 *   <DataTable>…<table />…</DataTable>
 * Jangan membungkus DataList/DataTable dengan kartu ber-border lagi.
 */

export function DataList({ children, className = '' }) {
    return (
        <ul
            className={`divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white md:hidden ${className}`}
        >
            {children}
        </ul>
    );
}

export function DataRow({ children, className = '', as: Tag = 'li' }) {
    return <Tag className={`px-4 py-4 ${className}`}>{children}</Tag>;
}

/** Kepala baris: judul + aksi utama (dibungkus flex agar aksi tetap 44px). */
export function DataRowHead({ children, className = '' }) {
    return (
        <div className={`flex items-start justify-between gap-3 ${className}`}>{children}</div>
    );
}

/** Label kolom gaya `<dl>` untuk tampilan mobile. */
export function DataField({ label, children, className = '', align = 'between' }) {
    return (
        <div
            className={`flex items-start gap-3 ${
                align === 'between' ? 'justify-between' : 'justify-start'
            } ${className}`}
        >
            <dt className="shrink-0 pt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                {label}
            </dt>
            <dd className="min-w-0 text-right text-xs text-ink-soft">{children}</dd>
        </div>
    );
}

/** Kumpulan DataField dengan pemisah garis di atasnya (tanpa kartu baru). */
export function DataFields({ children, className = '' }) {
    return (
        <dl className={`mt-3 space-y-2 border-t border-line pt-3 ${className}`}>{children}</dl>
    );
}

export function DataTable({ children, className = '', label }) {
    return (
        <div
            className={`hidden overflow-hidden rounded-2xl border border-line bg-white md:block ${className}`}
        >
            <table className="w-full text-left text-sm" aria-label={label}>
                {children}
            </table>
        </div>
    );
}

export function DataTableHead({ children }) {
    return (
        <thead className="border-b border-line bg-canvas text-xs font-semibold uppercase tracking-wider text-muted">
            {children}
        </thead>
    );
}

export function DataTableBody({ children }) {
    return <tbody className="divide-y divide-line even:[&>tr:nth-child(even)]:bg-canvas/40">{children}</tbody>;
}

export function DataEmpty({ children, className = '' }) {
    return (
        <div
            className={`rounded-2xl border border-line bg-white px-6 py-10 text-center text-sm text-muted ${className}`}
        >
            {children}
        </div>
    );
}

export default DataList;
