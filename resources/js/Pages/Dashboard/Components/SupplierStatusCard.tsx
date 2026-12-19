import React from 'react';
import { Link } from '@inertiajs/react';
import { SupplierSummary } from '../types';
import { Building2, ArrowRight } from 'lucide-react';

interface SupplierStatusCardProps {
    summary?: SupplierSummary;
    className?: string;
}

export default function SupplierStatusCard({ summary, className = '' }: SupplierStatusCardProps) {
    const total = summary?.total ?? 0;
    const active = summary?.active ?? 0;
    const pending = summary?.pending ?? 0;
    const blacklisted = summary?.blacklisted ?? 0;
    const descriptionText = `${active.toLocaleString('en-PH')} verified active ${active === 1 ? 'vendor' : 'vendors'} on official registry.`;

    return (
        <div
            className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-col justify-between h-full min-w-0 ${className}`}
        >
            <div>
                {/* Header */}
                <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2 min-w-0">
                        <div className="p-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 shrink-0">
                            <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </div>
                        <h2 className="break-words text-lg font-semibold normal-case tracking-normal text-slate-900 dark:text-slate-100">
                            Supplier Registry Status
                        </h2>
                    </div>
                    <span className="text-sm tabular-nums font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded shrink-0">
                        {total.toLocaleString('en-PH')} Total
                    </span>
                </div>

                {/* Compact Grid Summary */}
                <div className="grid grid-cols-3 gap-2 py-0.5 text-center">
                    <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-lg p-2 sm:p-2.5">
                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 normal-case tracking-normal block">
                            Active
                        </span>
                        <span className="text-base font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5 block truncate">
                            {active.toLocaleString('en-PH')}
                        </span>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-lg p-2 sm:p-2.5">
                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 normal-case tracking-normal block">
                            Pending
                        </span>
                        <span className="text-base font-semibold tabular-nums text-amber-700 dark:text-amber-400 mt-0.5 block truncate">
                            {pending.toLocaleString('en-PH')}
                        </span>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-lg p-2 sm:p-2.5">
                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 normal-case tracking-normal block">
                            Blacklisted
                        </span>
                        <span className="text-base font-semibold tabular-nums text-slate-700 dark:text-slate-300 mt-0.5 block truncate">
                            {blacklisted.toLocaleString('en-PH')}
                        </span>
                    </div>
                </div>

                {/* Subtle description */}
                <p
                    className="leading-relaxed text-xs text-slate-500 dark:text-slate-400 mt-2 truncate"
                    title={descriptionText}
                >
                    {descriptionText}
                </p>
            </div>

            {/* Standardized Secondary Action */}
            <div className="pt-1.5 mt-2.5 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <Link
                    href={route('suppliers.index')}
                    className="inline-flex min-h-10 items-center gap-1 rounded px-1 text-sm font-medium text-red-950 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-800 dark:focus-visible:ring-red-400 transition-colors"
                >
                    <span>View Registry</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
            </div>
        </div>
    );
}
