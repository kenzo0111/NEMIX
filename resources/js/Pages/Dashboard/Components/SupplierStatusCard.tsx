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

    return (
        <div
            className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between h-full min-w-0 ${className}`}
        >
            <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                        <div className="p-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                            <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </div>
                        <h2 className="break-words text-sm font-semibold normal-case tracking-normal text-slate-900 dark:text-slate-100">
                            Supplier Registry
                        </h2>
                    </div>
                    <span className="text-xs tabular-nums font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded shrink-0">
                        {total.toLocaleString('en-PH')} Total
                    </span>
                </div>

                <div className="grid grid-cols-3 divide-x divide-slate-100 dark:divide-slate-800 text-center">
                    <div className="pr-2">
                        <span className="text-base font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 block">
                            {active.toLocaleString('en-PH')}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">Active</span>
                    </div>
                    <div className="px-2">
                        <span className="text-base font-semibold tabular-nums text-amber-700 dark:text-amber-400 block">
                            {pending.toLocaleString('en-PH')}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">Pending</span>
                    </div>
                    <div className="pl-2">
                        <span className="text-base font-semibold tabular-nums text-slate-700 dark:text-slate-300 block">
                            {blacklisted.toLocaleString('en-PH')}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">Blacklisted</span>
                    </div>
                </div>
            </div>

            <div className="pt-1 mt-2.5 border-t border-slate-100 dark:border-slate-800 flex justify-end">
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
