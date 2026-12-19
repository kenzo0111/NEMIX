import React, { useMemo } from 'react';
import { useDashboardScope } from '../useDashboardScope';
import {
    Bar,
    Line,
    ComposedChart,
    CartesianGrid,
    XAxis,
    YAxis,
} from 'recharts';
import {
    ChartContainer,
    ChartTooltip,
    ChartTooltipContent,
    type ChartConfig,
} from '@/Components/ui/chart';
import { MovementPoint } from '../types';

interface InventoryMovementChartProps {
    data: MovementPoint[];
}

const chartConfig: ChartConfig = {
    stockIn: {
        label: 'Stock Received',
        color: '#10b981', // Emerald Green
    },
    risIssued: {
        label: 'Items Issued (RIS)',
        color: '#f59e0b', // Amber
    },
    balance: {
        label: 'Stock Balance',
        theme: {
            light: '#7f1d1d',
            dark: '#f87171',
        },
    },
};

function formatAxisTick(value: unknown): string {
    const num = Number(value);
    if (!Number.isFinite(num)) return String(value ?? '');
    if (Math.abs(num) >= 1_000_000) {
        return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
    }
    if (Math.abs(num) >= 100_000) {
        return `${Math.round(num / 1_000)}k`;
    }
    return num.toLocaleString('en-PH');
}

export default function InventoryMovementChart({ data }: InventoryMovementChartProps) {
    const { isCoordinator } = useDashboardScope();
    const activeConfig = isCoordinator
        ? { ...chartConfig, risIssued: { ...chartConfig.risIssued, label: 'Unit Items Issued' } }
        : chartConfig;
    const chartData = useMemo(() => {
        return data.map((d) => ({
            label: d.label,
            stockIn: d.stockIn,
            risIssued: d.risIssued,
            balance: Math.max(0, d.starting + d.stockIn - d.risIssued),
        }));
    }, [data]);

    if (data.length === 0) {
        return (
            <div className="flex-1 min-h-[260px] flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
                <p className="leading-relaxed text-sm font-medium">No inventory movement recorded for this period.</p>
            </div>
        );
    }

    const totalIn = chartData.reduce((acc, point) => acc + point.stockIn, 0);
    const totalOut = chartData.reduce((acc, point) => acc + point.risIssued, 0);

    return (
        <div
            role="img"
            aria-label={`Inventory movement chart across ${chartData.length} periods: ${totalIn.toLocaleString('en-PH')} units received and ${totalOut.toLocaleString('en-PH')} units issued.`}
            className="min-h-[260px] h-full w-full flex-1"
        >
            <ChartContainer config={activeConfig} className="min-h-[260px] h-full w-full aspect-auto">
                <ComposedChart data={chartData} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--chart-grid)" />
                    <XAxis
                        dataKey="label"
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                        tick={{ fill: 'var(--chart-tick)', fontSize: 12, fontWeight: 500 }}
                    />
                    <YAxis
                        yAxisId="movement"
                        width={54}
                        tickLine={false}
                        axisLine={false}
                        tickMargin={6}
                        tick={{ fill: 'var(--chart-tick-muted)', fontSize: 12, fontWeight: 500 }}
                        tickFormatter={formatAxisTick}
                    />
                    <YAxis
                        yAxisId="balance"
                        orientation="right"
                        width={56}
                        tickLine={false}
                        axisLine={false}
                        tickMargin={6}
                        tick={{ fill: 'var(--chart-tick-muted)', fontSize: 12, fontWeight: 500 }}
                        tickFormatter={formatAxisTick}
                    />
                    <ChartTooltip
                        content={
                            <ChartTooltipContent
                                indicator="dot"
                                labelFormatter={(label) => `Period: ${label}`}
                            />
                        }
                    />
                    <Bar
                        yAxisId="movement"
                        dataKey="stockIn"
                        fill="var(--color-stockIn)"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={28}
                    />
                    <Bar
                        yAxisId="movement"
                        dataKey="risIssued"
                        fill="var(--color-risIssued)"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={28}
                    />
                    <Line
                        yAxisId="balance"
                        type="monotone"
                        dataKey="balance"
                        stroke="var(--color-balance)"
                        strokeWidth={2.2}
                        dot={{ fill: 'var(--color-balance)', r: 3.5, strokeWidth: 1.5, stroke: 'var(--chart-pie-stroke)' }}
                        activeDot={{ r: 5, strokeWidth: 2, stroke: 'var(--chart-pie-stroke)' }}
                    />
                </ComposedChart>
            </ChartContainer>
        </div>
    );
}
