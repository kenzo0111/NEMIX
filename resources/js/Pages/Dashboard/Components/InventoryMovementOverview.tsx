import { Button } from '@/Components/ui/button';
import React, { useState } from 'react';
import { useDashboardScope } from '../useDashboardScope';
import { Link, router } from '@inertiajs/react';
import { MovementPoint, MovementSummary } from '../types';
import InventoryMovementChart from '../Charts/InventoryMovementChart';
import { ArrowRight } from 'lucide-react';

interface InventoryMovementOverviewProps {
    movement?: MovementPoint[];
    movementSummary?: MovementSummary;
    currentFilter?: string;
    canViewAnalytics?: boolean;
    className?: string;
}

export default function InventoryMovementOverview({
    movement = [],
    movementSummary,
    currentFilter = 'monthly',
    canViewAnalytics = true,
    className = '',
}: InventoryMovementOverviewProps) {
    const { analyticsHref, isCoordinator } = useDashboardScope();
    const [pendingFilter, setPendingFilter] = useState<'monthly' | 'yearly' | null>(null);

    const handleFilterChange = (newFilter: 'monthly' | 'yearly') => {
        if (pendingFilter || currentFilter === newFilter) return;
        router.get(
            route('dashboard'),
            { chart_filter: newFilter },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                onStart: () => setPendingFilter(newFilter),
                onFinish: () => setPendingFilter(null),
            }
        );
    };

    const receivedCount = movementSummary?.received ?? movement.reduce((acc, m) => acc + m.stockIn, 0);
    const issuedCount = movementSummary?.issued ?? movement.reduce((acc, m) => acc + m.risIssued, 0);
    const endingBalance = movementSummary?.ending_balance ?? 0;

    const trackingLabel =
        currentFilter === 'yearly'
            ? 'Annual Consolidated'
            : currentFilter === 'custom'
              ? 'Custom Period'
              : 'Monthly Tracking';

    return (
        <div
            className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-col justify-between h-full min-w-0 transition-colors ${className}`}
        >
            {/* Header & Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800 min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                    <span className="h-2 w-2 rounded-full bg-red-900 dark:bg-red-400 shrink-0" aria-hidden="true" />
                    <h2 className="break-words text-xl font-semibold text-slate-900 dark:text-slate-100 normal-case tracking-normal">
                        Inventory Movement Overview
                    </h2>
                </div>

                <div className="flex max-w-full flex-wrap items-center gap-2.5">
                    {/* Period Toggle: Monthly / Yearly */}
                    <div
                        role="group"
                        aria-label="Movement chart period"
                        className="inline-flex items-center gap-1 rounded-lg p-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm shrink-0"
                    >
                        <Button
                            variant="tab"
                            size="sm"
                            type="button"
                            loading={pendingFilter === 'monthly'}
                            disabled={pendingFilter !== null}
                            aria-pressed={currentFilter === 'monthly'}
                            onClick={() => handleFilterChange('monthly')}
                        >
                            Last 6 Months
                        </Button>
                        <Button
                            variant="tab"
                            size="sm"
                            type="button"
                            loading={pendingFilter === 'yearly'}
                            disabled={pendingFilter !== null}
                            aria-pressed={currentFilter === 'yearly'}
                            onClick={() => handleFilterChange('yearly')}
                        >
                            Last 5 Years
                        </Button>
                    </div>

                    {(isCoordinator || canViewAnalytics) && (
                        <Link
                            href={analyticsHref}
                            className="inline-flex min-h-10 items-center gap-1 rounded px-1 text-sm font-medium text-red-950 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-800 dark:focus-visible:ring-red-400 transition-colors shrink-0"
                        >
                            <span>{isCoordinator ? 'Unit Stock Cards' : 'Analytics'}</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </Link>
                    )}
                </div>
            </div>

            {/* Visual Movement Chart */}
            <div className={`pt-2.5 flex-1 flex flex-col min-w-0 transition-opacity ${pendingFilter ? 'opacity-60' : ''}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    {/* Custom Legend */}
                    <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs font-medium">
                        <div className="flex items-center gap-1.5 shrink-0">
                            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" aria-hidden="true" />
                            <span className="text-slate-600 dark:text-slate-300">Stock Received (left)</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                            <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" aria-hidden="true" />
                            <span className="text-slate-600 dark:text-slate-300">Items Issued (left)</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                            <span className="w-3 h-0.5 rounded-full bg-red-900 dark:bg-red-400" aria-hidden="true" />
                            <span className="text-slate-600 dark:text-slate-300">Stock Balance (right)</span>
                        </div>
                    </div>

                    <div className="text-xs text-slate-500 dark:text-slate-400 font-medium shrink-0">
                        {trackingLabel}
                    </div>
                </div>

                <div className="w-full flex-1 flex flex-col min-h-[260px]">
                    <InventoryMovementChart data={movement} />
                </div>
            </div>

            {/* Concise Period Movement Summary Row */}
            <div className="mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-2 sm:gap-3 text-left shrink-0">
                <div className="border-r border-slate-100 dark:border-slate-800 pr-2 sm:pr-3">
                    <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400 normal-case tracking-normal">
                        Total Received
                    </span>
                    <span className="text-sm sm:text-base font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5 block truncate">
                        +{receivedCount.toLocaleString('en-PH')}{' '}
                        <span className="text-xs font-sans text-slate-500 dark:text-slate-400 font-normal">units</span>
                    </span>
                </div>

                <div className="border-r border-slate-100 dark:border-slate-800 pr-2 sm:pr-3">
                    <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400 normal-case tracking-normal">
                        Total Dispatched
                    </span>
                    <span className="text-sm sm:text-base font-semibold tabular-nums text-amber-700 dark:text-amber-400 mt-0.5 block truncate">
                        -{issuedCount.toLocaleString('en-PH')}{' '}
                        <span className="text-xs font-sans text-slate-500 dark:text-slate-400 font-normal">units</span>
                    </span>
                </div>

                <div>
                    <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400 normal-case tracking-normal">
                        Current Balance
                    </span>
                    <span className="text-sm sm:text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5 block truncate">
                        {endingBalance.toLocaleString('en-PH')}{' '}
                        <span className="text-xs font-sans text-slate-500 dark:text-slate-400 font-normal">units</span>
                    </span>
                </div>
            </div>
        </div>
    );
}
