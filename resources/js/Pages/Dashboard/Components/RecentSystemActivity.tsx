import React, { useState } from 'react';
import { useDashboardScope } from '../useDashboardScope';
import { Link } from '@inertiajs/react';
import { RecentActivity } from '../types';
import { normalizeActivity } from '../utils/normalizeActivity';
import { History, ArrowRight, ChevronDown } from 'lucide-react';

interface RecentSystemActivityProps {
    activities?: RecentActivity[];
    canViewAllActivity?: boolean;
    collapsible?: boolean;
    defaultExpanded?: boolean;
    excludeLedgerDuplicates?: boolean;
    className?: string;
}

export default function RecentSystemActivity({
    activities = [],
    canViewAllActivity = true,
    collapsible = false,
    defaultExpanded = true,
    excludeLedgerDuplicates = false,
    className = '',
}: RecentSystemActivityProps) {
    const { isCoordinator } = useDashboardScope();
    const [expanded, setExpanded] = useState<boolean>(!collapsible || defaultExpanded);

    // Filter out routine authentication/session noise (login, logout, session creation)
    const businessActivities = (activities || []).filter((act: any) => {
        const rawAction = String(act.action || act.title || '').toLowerCase();
        const rawEvent = String(act.event_key || '').toLowerCase();

        const isAuthNoise =
            rawAction.includes('login') ||
            rawAction.includes('logout') ||
            rawAction.includes('session') ||
            rawEvent.includes('auth.login') ||
            rawEvent.includes('auth.logout') ||
            rawEvent.includes('session.create');

        return !isAuthNoise;
    });

    // Optionally deduplicate receiving/issuance events already shown in Recent Transactions
    const deduplicatedActivities = excludeLedgerDuplicates
        ? businessActivities.filter((act: any) => {
              const rawAction = String(act.action || act.title || '').toLowerCase();
              const rawEvent = String(act.event_key || '').toLowerCase();
              const isLedgerDup =
                  rawEvent === 'inventory.receiving.created' ||
                  rawEvent === 'inventory.issuance.created' ||
                  rawAction.includes('receiving') ||
                  rawAction.includes('issuance');
              return !isLedgerDup;
          })
        : businessActivities;

    // Fall back gracefully so the feed is never blank if only filtered logs exist
    const candidateActivities =
        deduplicatedActivities.length > 0
            ? deduplicatedActivities
            : businessActivities.length > 0
              ? businessActivities
              : activities;

    const normalizedActivities = candidateActivities
        .map(normalizeActivity)
        .slice(0, 4);

    const headingTitle = isCoordinator ? 'Recent unit activity' : 'Recent System Activity';

    return (
        <div
            className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm w-full min-w-0 flex flex-col justify-between ${className}`}
        >
            <div>
                {/* Section Header */}
                <div
                    className={`flex items-center justify-between gap-2 ${
                        expanded ? 'pb-2.5 mb-1.5 border-b border-slate-100 dark:border-slate-800' : ''
                    }`}
                >
                    {collapsible ? (
                        <button
                            type="button"
                            aria-expanded={expanded}
                            onClick={() => setExpanded((prev) => !prev)}
                            className="group flex flex-1 min-w-0 items-center justify-between gap-2 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-800 dark:focus-visible:ring-red-400"
                        >
                            <div className="flex items-center gap-2 min-w-0">
                                <div className="p-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                                    <History className="w-3.5 h-3.5" aria-hidden="true" />
                                </div>
                                <h2 className="break-words text-sm sm:text-base font-semibold normal-case tracking-normal text-slate-900 dark:text-slate-100">
                                    {headingTitle}
                                </h2>
                                <span className="text-xs tabular-nums font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded shrink-0">
                                    {normalizedActivities.length} {normalizedActivities.length === 1 ? 'event' : 'events'}
                                </span>
                            </div>
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-slate-200 shrink-0">
                                <span>{expanded ? 'Hide' : 'Show'}</span>
                                <ChevronDown
                                    className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
                                    aria-hidden="true"
                                />
                            </span>
                        </button>
                    ) : (
                        <div className="flex items-center gap-2 min-w-0">
                            <div className="p-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                                <History className="w-3.5 h-3.5" aria-hidden="true" />
                            </div>
                            <h2 className="break-words text-lg font-semibold normal-case tracking-normal text-slate-900 dark:text-slate-100">
                                {headingTitle}
                            </h2>
                        </div>
                    )}
                </div>

                {expanded && (
                    <>
                        {/* Empty State */}
                        {normalizedActivities.length === 0 ? (
                            <div className="py-5 text-center text-slate-500 dark:text-slate-400 space-y-1">
                                <p className="leading-relaxed text-sm font-medium text-slate-600 dark:text-slate-300">
                                    No recent system activity.
                                </p>
                                <p className="leading-relaxed text-sm text-slate-500 dark:text-slate-400">
                                    New inventory, compliance, and administrative actions will appear here.
                                </p>
                            </div>
                        ) : (
                            /* Activity Stream with Compact Text Hierarchy */
                            <div className="divide-y divide-slate-100 dark:divide-slate-800 w-full min-w-0">
                                {normalizedActivities.map((act, idx) => {
                                    const statusLower = (act.status || '').toLowerCase();
                                    const isDestructiveOrFailed =
                                        statusLower.includes('fail') ||
                                        statusLower.includes('error') ||
                                        statusLower.includes('reject');

                                    // Resolve clean secondary reference string
                                    const entityName =
                                        typeof act.context?.entity === 'string' ? act.context.entity : null;
                                    const stockNo =
                                        typeof act.context?.stock_no === 'string' ? act.context.stock_no : null;

                                    let displayReference: string | null = act.reference || null;
                                    if (entityName && stockNo) {
                                        displayReference = `${entityName} · ${stockNo}`;
                                    } else if (entityName && act.reference && entityName !== act.reference) {
                                        displayReference = `${entityName} · ${act.reference}`;
                                    }

                                    return (
                                        <div
                                            key={act.id ?? idx}
                                            className="py-2 flex flex-col justify-between gap-0.5 min-w-0 w-full"
                                        >
                                            {/* LINE 1: Main Activity Title + Optional Business Reference */}
                                            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
                                                <span
                                                    className={`text-sm font-semibold tracking-tight ${
                                                        isDestructiveOrFailed
                                                            ? 'text-red-700 dark:text-red-400'
                                                            : 'text-slate-900 dark:text-slate-100'
                                                    }`}
                                                >
                                                    {act.title}
                                                </span>

                                                {displayReference && (
                                                    <span className="text-sm text-slate-500 dark:text-slate-400 tabular-nums font-medium">
                                                        · {displayReference}
                                                    </span>
                                                )}
                                            </div>

                                            {/* LINE 2: Human-Readable Natural Summary */}
                                            {isCoordinator &&
                                            Array.isArray(act.context?.line_items) &&
                                            act.context.line_items.length > 1 ? (
                                                <details className="text-sm text-slate-600 dark:text-slate-300">
                                                    <summary className="min-h-8 cursor-pointer py-1 font-medium hover:text-red-800 dark:hover:text-red-300 dark:text-red-300">
                                                        {act.context.line_items.length} supply lines · View items
                                                    </summary>
                                                    <ul className="space-y-1 pb-2 pl-4">
                                                        {act.context.line_items.map((line, index) => (
                                                            <li key={index}>{String(line)}</li>
                                                        ))}
                                                    </ul>
                                                </details>
                                            ) : (
                                                act.summary && (
                                                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-normal line-clamp-1">
                                                        {act.summary}
                                                    </p>
                                                )
                                            )}

                                            {/* LINE 3: Metadata Line (Module • Time • Actor) */}
                                            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 pt-0.5 min-w-0">
                                                <span className="font-medium text-slate-500 dark:text-slate-400">
                                                    {act.module}
                                                </span>
                                                <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                                                    •
                                                </span>
                                                <span>{act.time || act.timestamp || 'Recently'}</span>
                                                {act.actor?.name && (
                                                    <>
                                                        <span
                                                            className="text-slate-300 dark:text-slate-700"
                                                            aria-hidden="true"
                                                        >
                                                            •
                                                        </span>
                                                        <span className="text-slate-500 dark:text-slate-400">
                                                            {act.actor.name}
                                                        </span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* Standardized Secondary Action */}
            {expanded && (isCoordinator || canViewAllActivity) && (
                <div className="pt-1.5 mt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                    <Link
                        href={
                            isCoordinator
                                ? route('coordinator.inventory.index', { tab: 'history' })
                                : route('audit-logs.transaction-trails')
                        }
                        className="inline-flex min-h-10 items-center gap-1 rounded px-1 text-sm font-medium text-red-950 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-800 dark:focus-visible:ring-red-400 transition-colors shrink-0"
                    >
                        <span>View All Activity</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                </div>
            )}
        </div>
    );
}
