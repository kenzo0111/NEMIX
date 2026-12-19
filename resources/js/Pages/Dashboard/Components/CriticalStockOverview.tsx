import React, { useMemo } from 'react';
import { useDashboardScope } from '../useDashboardScope';
import { Link } from '@inertiajs/react';
import { CriticalStockItem } from '../types';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { useSortableData } from '@/Hooks/useSortableData';
import SortableTableHeader from '@/Components/ui/sortable-table-header';
import StatusBadge from '@/Components/ui/status-badge';

type CriticalSortKey = 'item' | 'stock' | 'status';

interface CriticalStockOverviewProps {
    items?: CriticalStockItem[];
    className?: string;
}

function getStatusSeverityRank(item: CriticalStockItem): number {
    const status = (item.status || '').toLowerCase();
    if (item.current <= 0 || status.includes('out of stock')) return 0;
    if (item.priority === 'Critical' || status.includes('critical')) return 1;
    return 2;
}

export default function CriticalStockOverview({ items = [], className = '' }: CriticalStockOverviewProps) {
    const { inventoryHref, inventoryFilterHref } = useDashboardScope();
    const accessors = useMemo(
        () => ({
            item: (item: CriticalStockItem) => item.name,
            stock: (item: CriticalStockItem) => item.current,
            status: (item: CriticalStockItem) => getStatusSeverityRank(item),
        }),
        []
    );
    const { sortedRows, sort, requestSort } = useSortableData<CriticalStockItem, CriticalSortKey>(
        items,
        accessors,
        { key: 'stock', direction: 'asc' }
    );

    return (
        <div
            className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-col justify-between h-full min-w-0 transition-colors ${className}`}
        >
            <div>
                {/* Header */}
                <div className="flex items-center justify-between gap-2 pb-2.5 mb-2 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2 min-w-0">
                        <div className="p-1 rounded-md bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 shrink-0">
                            <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        </div>
                        <h2 className="break-words text-lg font-semibold normal-case tracking-normal text-slate-900 dark:text-slate-100">
                            Stock Requiring Attention
                        </h2>
                    </div>
                    {items.length > 0 && (
                        <span className="text-xs tabular-nums font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded shrink-0">
                            Showing top {items.length.toLocaleString('en-PH')}
                        </span>
                    )}
                </div>

                {/* Compact Table */}
                {items.length === 0 ? (
                    <div className="py-5 text-center text-slate-500 dark:text-slate-400">
                        <p className="leading-relaxed text-sm">
                            All tracked inventory items are currently above their critical thresholds.
                        </p>
                    </div>
                ) : (
                    <div className="w-full min-w-0 overflow-x-auto">
                        <table className="w-full border-collapse text-left text-sm min-w-[26rem]">
                            <thead>
                                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold normal-case text-sm tracking-normal">
                                    <SortableTableHeader
                                        column="item"
                                        activeColumn={sort.key}
                                        direction={sort.direction}
                                        onSort={requestSort}
                                        className="py-2 pr-3 w-auto align-middle"
                                    >
                                        Item
                                    </SortableTableHeader>
                                    <SortableTableHeader
                                        column="stock"
                                        activeColumn={sort.key}
                                        direction={sort.direction}
                                        onSort={requestSort}
                                        align="center"
                                        className="py-2 px-2 w-36 sm:w-44 align-middle"
                                    >
                                        Available / Min
                                    </SortableTableHeader>
                                    <SortableTableHeader
                                        column="status"
                                        activeColumn={sort.key}
                                        direction={sort.direction}
                                        onSort={requestSort}
                                        align="right"
                                        className="py-2 pl-2 w-28 sm:w-32 align-middle"
                                    >
                                        Status
                                    </SortableTableHeader>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {sortedRows.map((item, idx) => {
                                    const severityRank = getStatusSeverityRank(item);
                                    const isDanger = severityRank <= 1;
                                    const itemSearch =
                                        item.sku && item.sku !== 'No SKU' ? item.sku : item.name;
                                    const itemHref = inventoryFilterHref({ search: itemSearch });

                                    return (
                                        <tr
                                            key={item.id ?? idx}
                                            className="hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors"
                                        >
                                            <td className="py-3 pr-3 min-w-0 align-middle">
                                                <Link
                                                    href={itemHref}
                                                    title={item.name}
                                                    className="block font-semibold text-slate-900 dark:text-slate-100 hover:text-red-900 dark:hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-800 dark:focus-visible:ring-red-400 rounded truncate max-w-[220px] sm:max-w-[360px]"
                                                >
                                                    {item.name}
                                                </Link>
                                                <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                                                    {item.sku}
                                                </div>
                                            </td>
                                            <td className="py-3 px-2 text-center tabular-nums whitespace-nowrap align-middle">
                                                <span
                                                    className={`font-semibold ${
                                                        isDanger
                                                            ? 'text-red-700 dark:text-red-400'
                                                            : 'text-slate-900 dark:text-slate-100'
                                                    }`}
                                                >
                                                    {item.current.toLocaleString('en-PH')}
                                                </span>
                                                <span className="text-slate-500 dark:text-slate-400 mx-1">/</span>
                                                <span className="text-slate-600 dark:text-slate-300">
                                                    {item.min.toLocaleString('en-PH')}
                                                </span>
                                                <span className="text-sm text-slate-500 dark:text-slate-400 ml-1">
                                                    {item.unit}
                                                </span>
                                            </td>
                                            <td className="py-3 pl-2 text-right whitespace-nowrap align-middle">
                                                <StatusBadge tone={isDanger ? 'danger' : 'warning'}>
                                                    {item.status || (isDanger ? 'Critical' : 'Low')}
                                                </StatusBadge>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Standardized Secondary Action */}
            <div className="pt-1.5 mt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <Link
                    href={inventoryHref}
                    className="inline-flex min-h-10 items-center gap-1 rounded px-1 text-sm font-medium text-red-950 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-800 dark:focus-visible:ring-red-400 transition-colors"
                >
                    <span>View All Inventory</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
            </div>
        </div>
    );
}
