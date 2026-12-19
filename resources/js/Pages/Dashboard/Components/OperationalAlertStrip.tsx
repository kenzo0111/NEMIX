import React from 'react';
import { Link } from '@inertiajs/react';
import { Radio, ArrowRight, FileText, ClipboardList } from 'lucide-react';
import StatusBadge from '@/Components/ui/status-badge';
import { actionLinkProps } from '@/Components/ui/button';

interface OperationalAlertStripProps {
    showRfidAlert?: boolean;
    showSupplierAlert?: boolean;
    showRequestAlert?: boolean;
    untaggedRfidCount?: number;
    pendingSupplierCount?: number;
    pendingRequestCount?: number;
    className?: string;
}

export default function OperationalAlertStrip({
    showRfidAlert = false,
    showSupplierAlert = true,
    showRequestAlert = false,
    untaggedRfidCount = 0,
    pendingSupplierCount = 0,
    pendingRequestCount = 0,
    className = '',
}: OperationalAlertStripProps) {
    const hasRequestAlert = showRequestAlert && pendingRequestCount > 0;
    const hasSupplierAlert = showSupplierAlert && pendingSupplierCount > 0;
    const hasRfidAlert = showRfidAlert && untaggedRfidCount > 0;
    const hasAlerts = hasRequestAlert || hasSupplierAlert || hasRfidAlert;

    if (!hasAlerts) {
        return null;
    }

    const secondaryAction = actionLinkProps('secondary', 'sm');

    return (
        <section aria-label="System Operational Alerts" className={`w-full space-y-2 ${className}`}>
            {/* 1. Actionable Pending Supply Requests */}
            {hasRequestAlert && (
                <div className="bg-amber-50/90 dark:bg-amber-950/35 border border-amber-200/90 dark:border-amber-800/80 rounded-xl px-3.5 py-2.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-sm">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="p-1.5 rounded-md bg-amber-100 dark:bg-amber-900/60 text-amber-900 dark:text-amber-300 shrink-0">
                            <ClipboardList className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <StatusBadge tone="warning">
                                    Supply Requests
                                </StatusBadge>
                                <span className="text-sm font-semibold text-amber-950 dark:text-amber-200">
                                    {pendingRequestCount.toLocaleString('en-PH')} supply {pendingRequestCount === 1 ? 'request awaits' : 'requests await'} review or release.
                                </span>
                            </div>
                        </div>
                    </div>

                    <Link
                        {...secondaryAction}
                        href={route('inventory.issuance')}
                        className={`${secondaryAction.className} shrink-0 self-start sm:self-auto`}
                    >
                        <span>Review Requests</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                </div>
            )}

            {/* 2. Pending Supplier Registrations/Renewals */}
            {hasSupplierAlert && (
                <div className="bg-slate-50/90 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-sm">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="p-1.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-slate-800 dark:text-slate-300 shrink-0">
                            <FileText className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <StatusBadge tone="neutral">
                                    Supplier Notice
                                </StatusBadge>
                                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                    {pendingSupplierCount.toLocaleString('en-PH')} supplier {pendingSupplierCount === 1 ? 'application requires' : 'applications require'} accreditation review.
                                </span>
                            </div>
                        </div>
                    </div>

                    <Link
                        {...secondaryAction}
                        href={route('suppliers.index')}
                        className={`${secondaryAction.className} shrink-0 self-start sm:self-auto`}
                    >
                        <span>Review Suppliers</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                </div>
            )}

            {/* 3. Optional RFID Tagging Informational Notice */}
            {hasRfidAlert && (
                <div className="bg-slate-50/90 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-sm">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="p-1.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 shrink-0">
                            <Radio className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <StatusBadge tone="info">
                                    Optional RFID Tagging
                                </StatusBadge>
                                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                    {untaggedRfidCount.toLocaleString('en-PH')} {untaggedRfidCount === 1 ? 'item is' : 'items are'} managed without RFID tags. Tagging is optional.
                                </span>
                            </div>
                        </div>
                    </div>

                    <Link
                        {...secondaryAction}
                        href={route('rfid-scanner.index')}
                        className={`${secondaryAction.className} shrink-0 self-start sm:self-auto`}
                    >
                        <span>Manage RFID Hardware</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                </div>
            )}
        </section>
    );
}
