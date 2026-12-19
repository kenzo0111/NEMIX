import React, { useState } from 'react';
import { Link } from '@inertiajs/react';
import { ArrowDownLeft, ArrowUpRight, ArrowRight } from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { formatRisNumber } from '@/utils/risFormatter';
import { useDashboardScope } from '../useDashboardScope';
import type {
    RecentReceiving as RecentReceivingType,
    RecentIssuance as RecentIssuanceType,
} from '../types';

interface RecentOperationsCardProps {
    receivings?: RecentReceivingType[];
    issuances?: RecentIssuanceType[];
    className?: string;
}

type OperationsTab = 'receiving' | 'issuance';

export default function RecentOperationsCard({
    receivings = [],
    issuances = [],
    className = '',
}: RecentOperationsCardProps) {
    const { receivingHref, issuanceHref, isCoordinator } = useDashboardScope();
    const [activeTab, setActiveTab] = useState<OperationsTab>(() =>
        receivings.length === 0 && issuances.length > 0 ? 'issuance' : 'receiving'
    );

    const visibleReceivings = receivings.slice(0, 5);
    const visibleIssuances = issuances.slice(0, 5);
    const isReceiving = activeTab === 'receiving';

    return (
        <div
            className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-col justify-between h-full min-w-0 ${className}`}
        >
            <div className="min-w-0">
                {/* Header + Tab Switcher */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2 min-w-0">
                        <div
                            className={`p-1 rounded-md shrink-0 ${
                                isReceiving
                                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400'
                                    : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400'
                            }`}
                        >
                            {isReceiving ? (
                                <ArrowDownLeft className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                        </div>
                        <h2 className="break-words text-lg font-semibold normal-case tracking-normal text-slate-900 dark:text-slate-100">
                            Recent Transactions
                        </h2>
                    </div>

                    <div
                        role="tablist"
                        aria-label="Recent inventory transactions"
                        className="inline-flex items-center gap-1 rounded-lg p-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0"
                    >
                        <Button
                            role="tab"
                            variant="tab"
                            size="sm"
                            type="button"
                            aria-selected={isReceiving}
                            onClick={() => setActiveTab('receiving')}
                        >
                            Receiving
                        </Button>
                        <Button
                            role="tab"
                            variant="tab"
                            size="sm"
                            type="button"
                            aria-selected={!isReceiving}
                            onClick={() => setActiveTab('issuance')}
                        >
                            Issuance
                        </Button>
                    </div>
                </div>

                {/* Tab Panel */}
                <div role="tabpanel" aria-label={isReceiving ? 'Recent Receiving' : 'Recent Issuance (RIS)'}>
                    {isReceiving ? (
                        visibleReceivings.length === 0 ? (
                            <div className="py-8 text-center text-slate-500 dark:text-slate-400">
                                <p className="leading-relaxed text-sm">No receiving activity recorded recently.</p>
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                {visibleReceivings.map((rec) => (
                                    <div key={rec.id} className="py-2.5 flex items-center justify-between gap-3">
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
                        )
                    ) : visibleIssuances.length === 0 ? (
                        <div className="py-8 text-center text-slate-500 dark:text-slate-400">
                            <p className="leading-relaxed text-sm">No recent issuance transactions.</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800">
                            {visibleIssuances.map((iss) => {
                                const formattedRis = isCoordinator
                                    ? iss.ris_number
                                    : formatRisNumber(iss.ris_number);
                                const primaryLine = iss.item_name
                                    ? `${formattedRis} · ${iss.item_name}`
                                    : formattedRis;
                                const recipientText =
                                    iss.department || iss.recipient
                                        ? [iss.department, iss.recipient].filter(Boolean).join(' • ')
                                        : 'General Dispersal';

                                return (
                                    <div key={iss.id} className="py-2.5 flex items-center justify-between gap-3">
                                        <div className="min-w-0 flex-1">
                                            <h3
                                                className="text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100 truncate"
                                                title={primaryLine}
                                            >
                                                {primaryLine}
                                            </h3>
                                            <p
                                                className="leading-snug text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5 pr-1"
                                                title={recipientText}
                                            >
                                                {recipientText}
                                            </p>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <span className="text-sm font-semibold tabular-nums text-amber-800 dark:text-amber-400 block">
                                                {iss.total_items.toLocaleString('en-PH')} {iss.unit || 'units'}
                                            </span>
                                            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium block mt-0.5">
                                                {iss.issued_at}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* Single Contextual Ledger Link */}
            <div className="pt-1.5 mt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <Link
                    href={isReceiving ? receivingHref : issuanceHref}
                    className="inline-flex min-h-10 items-center gap-1 rounded px-1 text-sm font-medium text-red-950 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-800 dark:focus-visible:ring-red-400 transition-colors"
                >
                    <span>{isReceiving ? 'View Receiving Ledger' : 'View Issuance Ledger'}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
            </div>
        </div>
    );
}
