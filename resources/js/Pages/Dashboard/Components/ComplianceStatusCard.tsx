import React from 'react';
import { Link } from '@inertiajs/react';
import { ComplianceSummary } from '../types';
import { FileCheck2, ArrowRight } from 'lucide-react';

interface ComplianceStatusCardProps {
    summary?: ComplianceSummary;
    className?: string;
}

export default function ComplianceStatusCard({ summary, className = '' }: ComplianceStatusCardProps) {
    const reportsCount = summary?.reports_this_month ?? 0;
    const latestReport = summary?.latest_report;
    const descriptionText =
        reportsCount > 0
            ? `${reportsCount.toLocaleString('en-PH')} periodic inspection ${reportsCount === 1 ? 'filing' : 'filings'} submitted.`
            : 'Awaiting scheduled monthly audit report.';

    return (
        <div
            className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-col justify-between h-full min-w-0 ${className}`}
        >
            <div>
                {/* Header */}
                <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2 min-w-0">
                        <div className="p-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 shrink-0">
                            <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </div>
                        <h2 className="break-words text-lg font-semibold normal-case tracking-normal text-slate-900 dark:text-slate-100">
                            Compliance &amp; Filings
                        </h2>
                    </div>
                    <span className="text-sm tabular-nums font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded shrink-0">
                        {reportsCount.toLocaleString('en-PH')} MTD
                    </span>
                </div>

                {/* Compact Filing Summary */}
                <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-lg p-2 sm:p-2.5">
                    {latestReport ? (
                        <div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold normal-case tracking-normal text-slate-500 dark:text-slate-400">
                                    Latest Filing
                                </span>
                                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                    {latestReport.date}
                                </span>
                            </div>
                            <h3
                                className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate mt-1"
                                title={latestReport.title}
                            >
                                {latestReport.title}
                            </h3>
                            <p
                                className="leading-snug text-xs text-slate-500 dark:text-slate-400 truncate mt-1"
                                title={`Ref: ${latestReport.reference}${latestReport.created_by ? ` • ${latestReport.created_by}` : ''}`}
                            >
                                Ref:{' '}
                                <span className="tabular-nums text-slate-700 dark:text-slate-300">
                                    {latestReport.reference}
                                </span>
                                {latestReport.created_by && ` • ${latestReport.created_by}`}
                            </p>
                        </div>
                    ) : (
                        <div className="py-2 text-center text-slate-500 dark:text-slate-400">
                            <p className="leading-relaxed text-sm">
                                No formal compliance reports compiled this cycle.
                            </p>
                        </div>
                    )}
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
                    href={route('compliance.reports')}
                    className="inline-flex min-h-10 items-center gap-1 rounded px-1 text-sm font-medium text-red-950 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-800 dark:focus-visible:ring-red-400 transition-colors"
                >
                    <span>Manage Official Reports</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
            </div>
        </div>
    );
}
