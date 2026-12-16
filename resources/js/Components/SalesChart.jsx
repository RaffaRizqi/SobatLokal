import { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';
import { rupiah } from '../lib/format';

export const PAYMENT_CHART_COLORS = [
    '#D92332',
    '#18181B',
    '#D97706',
    '#52525B',
    '#A1A1AA',
];

function prefersReducedMotion() {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function SalesBarChart({
    data = [],
    days = 14,
    selectedDate = null,
    onSelectDate = null,
}) {
    const canvasRef = useRef(null);
    const onSelectRef = useRef(onSelectDate);
    onSelectRef.current = onSelectDate;

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !Array.isArray(data) || data.length === 0) {
            return undefined;
        }

        const reducedMotion = prefersReducedMotion();
        const labels = data.map((item) => item.label ?? item.date ?? '');
        const revenues = data.map((item) => Number(item.revenue ?? 0));
        const backgroundColors = data.map((item) => {
            if (!selectedDate) return '#D92332';
            return item.date === selectedDate ? '#B91C1C' : '#D92332';
        });

        const chart = new Chart(canvas, {
            type: 'bar',
            data: {
                labels,
                datasets: [
                    {
                        label: 'Omzet POS',
                        data: revenues,
                        backgroundColor: backgroundColors,
                        hoverBackgroundColor: '#B91C1C',
                        borderRadius: {
                            topLeft: 6,
                            topRight: 6,
                            bottomLeft: 0,
                            bottomRight: 0,
                        },
                        borderSkipped: 'bottom',
                        barPercentage: days <= 7 ? 0.52 : days <= 14 ? 0.64 : 0.72,
                        categoryPercentage: 0.82,
                        maxBarThickness: 40,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: reducedMotion ? false : { duration: 320 },
                interaction: {
                    mode: 'index',
                    intersect: false,
                },
                onClick: (_event, elements) => {
                    if (!elements || elements.length === 0) return;
                    const idx = elements[0].index;
                    const target = data[idx];
                    if (target?.date && typeof onSelectRef.current === 'function') {
                        onSelectRef.current(target.date);
                    }
                },
                plugins: {
                    legend: {
                        display: false,
                    },
                    tooltip: {
                        enabled: true,
                        backgroundColor: '#18181B',
                        titleColor: '#FAFAFA',
                        bodyColor: '#E4E4E7',
                        borderColor: '#27272A',
                        borderWidth: 1,
                        padding: 12,
                        cornerRadius: 8,
                        displayColors: false,
                        titleFont: {
                            family: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif",
                            size: 12,
                            weight: '700',
                        },
                        bodyFont: {
                            family: "'Inter', system-ui, sans-serif",
                            size: 12,
                            weight: '500',
                        },
                        callbacks: {
                            title: (items) => {
                                const idx = items?.[0]?.dataIndex ?? 0;
                                const row = data[idx];
                                if (!row) return '';
                                return row.date ? `${row.label} (${row.date})` : row.label;
                            },
                            label: (ctx) => {
                                const idx = ctx.dataIndex;
                                const row = data[idx] ?? {};
                                const rev = Number(row.revenue ?? 0);
                                return `Omzet: ${rupiah(rev)}`;
                            },
                            afterLabel: (ctx) => {
                                const idx = ctx.dataIndex;
                                const row = data[idx] ?? {};
                                const tx = Number(row.transactions ?? 0);
                                return `Transaksi: ${tx.toLocaleString('id-ID')} transaksi`;
                            },
                        },
                    },
                },
                scales: {
                    x: {
                        grid: {
                            display: false,
                        },
                        border: {
                            color: '#E4E4E7',
                        },
                        ticks: {
                            color: '#71717A',
                            maxRotation: 0,
                            autoSkip: true,
                            maxTicksLimit: days <= 7 ? 7 : days <= 14 ? 7 : 8,
                            font: {
                                family: "'Inter', system-ui, sans-serif",
                                size: 11,
                                weight: '500',
                            },
                        },
                    },
                    y: {
                        beginAtZero: true,
                        border: {
                            display: false,
                        },
                        grid: {
                            color: '#E4E4E7',
                        },
                        ticks: {
                            color: '#71717A',
                            maxTicksLimit: 5,
                            font: {
                                family: "'Inter', system-ui, sans-serif",
                                size: 11,
                                weight: '500',
                            },
                            callback: (value) => rupiah(value),
                        },
                    },
                },
            },
        });

        return () => {
            chart.destroy();
        };
    }, [data, days, selectedDate]);

    return (
        <div
            className="relative h-56 w-full sm:h-64"
            role="img"
            aria-label={`Grafik batang penjualan POS ${days} hari terakhir`}
        >
            <canvas ref={canvasRef} />
        </div>
    );
}

export function PaymentDoughnutChart({ data = [] }) {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !Array.isArray(data) || data.length === 0) {
            return undefined;
        }

        const reducedMotion = prefersReducedMotion();
        const labels = data.map((item) => item.label ?? item.method ?? '');
        const totals = data.map((item) => Number(item.total ?? 0));
        const grandTotal = totals.reduce((sum, val) => sum + val, 0);
        const colors = data.map(
            (_, idx) => PAYMENT_CHART_COLORS[idx % PAYMENT_CHART_COLORS.length],
        );

        const chart = new Chart(canvas, {
            type: 'doughnut',
            data: {
                labels,
                datasets: [
                    {
                        data: totals,
                        backgroundColor: colors,
                        borderColor: '#FFFFFF',
                        borderWidth: 2,
                        hoverOffset: 4,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '68%',
                animation: reducedMotion ? false : { duration: 320 },
                plugins: {
                    legend: {
                        display: false,
                    },
                    tooltip: {
                        enabled: true,
                        backgroundColor: '#18181B',
                        titleColor: '#FAFAFA',
                        bodyColor: '#E4E4E7',
                        borderColor: '#27272A',
                        borderWidth: 1,
                        padding: 10,
                        cornerRadius: 8,
                        titleFont: {
                            family: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif",
                            size: 12,
                            weight: '700',
                        },
                        bodyFont: {
                            family: "'Inter', system-ui, sans-serif",
                            size: 12,
                            weight: '500',
                        },
                        callbacks: {
                            label: (ctx) => {
                                const idx = ctx.dataIndex;
                                const row = data[idx] ?? {};
                                const val = Number(row.total ?? 0);
                                const count = Number(row.count ?? 0);
                                const pct =
                                    grandTotal > 0 ? Math.round((val / grandTotal) * 100) : 0;
                                return ` ${rupiah(val)} (${count}x · ${pct}%)`;
                            },
                        },
                    },
                },
            },
        });

        return () => {
            chart.destroy();
        };
    }, [data]);

    return (
        <div
            className="relative h-44 w-44 shrink-0"
            role="img"
            aria-label="Grafik donat metode pembayaran POS"
        >
            <canvas ref={canvasRef} />
        </div>
    );
}
