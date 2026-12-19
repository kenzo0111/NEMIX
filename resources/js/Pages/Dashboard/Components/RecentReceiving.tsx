import React from 'react';
import { useDashboardScope } from '../useDashboardScope';
import { Link } from '@inertiajs/react';
import { RecentReceiving as RecentReceivingType } from '../types';
import { ArrowDownLeft, ArrowRight } from 'lucide-react';

interface RecentReceivingProps {
    receivings?: RecentReceivingType[];
    className?: string;
}

export default function RecentReceiving({ receivings = [], className = '' }: RecentReceivingProps) {
    const { receivingHref } = useDashboardScope();
    return (
        <div
            className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-col justify-between h-full min-w-0 ${className}`}
        >
            <div>
                {/* Card Header */}
                <div className="flex items-center justify-between gap-2 pb-2.5 mb-2 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2 min-w-0">
                        <div className="p-1 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 shrink-0">
                            <ArrowDownLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        </div>
                        <h2 className="break-words text-lg font-semibold normal-case tracking-normal text-slate-900 dark:text-slate-100">
                            Recent Receiving
                        </h2>
                    </div>
                </div>

                {/* Content Rows - strictly capped at 4 */}
                {receivings.length === 0 ? (
                    <div className="py-5 text-center text-slate-500 dark:text-slate-400">
                        <p className="leading-relaxed text-sm">No receiving activity recorded recently.</p>
                    </div>
                ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {receivings.slice(0, 4).map((rec) => (
                            <div key={rec.id} className="py-2 flex items-center justify-between gap-3">
                                <div className="min-w-0 flex-1">
                                    <h3
                                        className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate"
                                        title={rec.item_name}
                                    >
                                        {rec.item_name}
                                    </h3>
                                    <p
                                        className="leading-snug text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5"
                                        title={rec.supplier}
                                    >
                                        {rec.supplier}
                                    </p>
                                </div>
                                <div className="text-right shrink-0">
                                    <span className="text-sm font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 block">
                                        +{rec.quantity.toLocaleString('en-PH')} {rec.unit}
                                    </span>
                                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium block mt-0.5">
                                        {rec.received_at}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Standardized Secondary Action */}
            <div className="pt-1.5 mt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <Link
                    href={receivingHref}
                    className="inline-flex min-h-10 items-center gap-1 rounded px-1 text-sm font-medium text-red-950 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-800 dark:focus-visible:ring-red-400 transition-colors"
                >
                    <span>View Ledger</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
            </div>
        </div>
    );
}
