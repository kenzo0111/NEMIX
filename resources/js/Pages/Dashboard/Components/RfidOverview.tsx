import React from 'react';
import { Link } from '@inertiajs/react';
import { RfidSummary } from '../types';
import { Radio, ArrowRight } from 'lucide-react';

interface RfidOverviewProps {
    rfidSummary?: RfidSummary;
    className?: string;
}

export default function RfidOverview({ rfidSummary, className = '' }: RfidOverviewProps) {
    const total = rfidSummary?.total ?? 0;
    const tagged = rfidSummary?.tagged ?? 0;
    const untagged = rfidSummary?.untagged ?? 0;
    const percentage = rfidSummary?.percentage ?? (total > 0 ? Math.round((tagged / total) * 100) : 0);
    const clampedPercentage = Math.min(100, Math.max(0, percentage));

    return (
        <div
            className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm flex flex-col justify-between h-full min-w-0 ${className}`}
        >
            <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                        <div className="p-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                            <Radio className="w-3.5 h-3.5" aria-hidden="true" />
                        </div>
                        <h2 className="break-words text-sm font-semibold normal-case tracking-normal text-slate-900 dark:text-slate-100">
                            RFID Tagging
                        </h2>
                    </div>
                    <span className="text-xs tabular-nums font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded shrink-0">
                        {clampedPercentage}%
                    </span>
                </div>

                <div className="flex items-baseline justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>
                        <strong className="text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                            {tagged.toLocaleString('en-PH')}
                        </strong>{' '}
                        / {total.toLocaleString('en-PH')} tagged
                    </span>
                    <span className="tabular-nums">
                        {untagged.toLocaleString('en-PH')} untagged
                    </span>
                </div>

                <div
                    role="progressbar"
                    aria-label="RFID tagging coverage"
                    aria-valuenow={clampedPercentage}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="mt-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden"
                >
                    <div
                        className="bg-red-900 dark:bg-red-700 h-1.5 rounded-full transition-all duration-500"
                        style={{ width: `${clampedPercentage}%` }}
                    />
                </div>
            </div>

            <div className="pt-1 mt-2.5 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <Link
                    href={route('rfid-scanner.index')}
                    className="inline-flex min-h-10 items-center gap-1 rounded px-1 text-sm font-medium text-red-950 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-800 dark:focus-visible:ring-red-400 transition-colors"
                >
                    <span>Manage RFID</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
            </div>
        </div>
    );
}
