import React from 'react';
import { Link } from '@inertiajs/react';
import { ArrowRight, ClipboardList } from 'lucide-react';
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
    showRequestAlert = false,
    pendingRequestCount = 0,
    className = '',
}: OperationalAlertStripProps) {
    // Only surface high-signal actionable supply requests above the fold.
    // Secondary administrative notices (RFID coverage, supplier accreditation)
    // live in their dedicated Tier 3 status cards to prevent banner stacking.
    const hasRequestAlert = showRequestAlert && pendingRequestCount > 0;

    if (!hasRequestAlert) {
        return null;
    }

    const secondaryAction = actionLinkProps('secondary', 'sm');

    return (
        <section aria-label="System Operational Alerts" className={`w-full ${className}`}>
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
                                {pendingRequestCount.toLocaleString('en-PH')} supply{' '}
                                {pendingRequestCount === 1 ? 'request awaits' : 'requests await'} review or release.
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
        </section>
    );
}
