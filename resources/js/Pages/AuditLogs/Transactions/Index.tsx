import { Button } from '@/Components/ui/button';
import DashboardContent from '@/Layouts/DashboardContent';
import React, { useState, useMemo, useEffect } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import PageHeader from '@/Components/PageHeader';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { getSidebarModules } from '@/utils/sidebarConfig';
import { ScrollText, Printer } from 'lucide-react';
import {
    TransactionAuditPageProps,
    TransactionAuditRecord,
    PaginatedData,
    TransactionAuditFilters,
} from './types';
import { TransactionAuditSummary } from './Components/TransactionAuditSummary';
import { TransactionAuditToolbar } from './Components/TransactionAuditToolbar';
import { TransactionAuditTable } from './Components/TransactionAuditTable';
import { TransactionAuditPagination } from './Components/TransactionAuditPagination';
import { TransactionPrintableLedger } from './Components/TransactionPrintableLedger';
import PrintSettingsBar from '@/Components/PrintSettingsBar';
import {
    PrintPreferences,
    applyDynamicPrintStyle,
    loadPrintPreferences,
    resolveEffectivePrintConfig,
    triggerManagedPrint,
} from '@/utils/printPreferences';

export default function TransactionAuditIndex({
    auth,
    logs,
    summary,
    filters = {},
    availableModules = [],
    availableActions = [],
}: TransactionAuditPageProps) {
    const page = usePage();
    const user = auth?.user || (page.props.auth as any)?.user;
    const [printPrefs, setPrintPrefs] = useState<PrintPreferences>(() =>
        loadPrintPreferences((page.props.systemSettings as any)?.print_defaults),
    );

    const modules = getSidebarModules('Audit Logs', 'Transaction Audit');

    // Handle before/after print events so native Ctrl+P also triggers clean printable ledger
    useEffect(() => {
        const handleBeforePrint = () => {
            applyDynamicPrintStyle(resolveEffectivePrintConfig('AUDIT', printPrefs));
            document.body.classList.add('printing-audit');
        };
        const handleAfterPrint = () => {
            document.body.classList.remove('printing-audit');
        };

        window.addEventListener('beforeprint', handleBeforePrint);
        window.addEventListener('afterprint', handleAfterPrint);

        return () => {
            window.removeEventListener('beforeprint', handleBeforePrint);
            window.removeEventListener('afterprint', handleAfterPrint);
            document.body.classList.remove('printing-audit');
        };
    }, [printPrefs]);

    // Determine whether logs is PaginatedData or plain array
    const isPaginated =
        !Array.isArray(logs) &&
        logs !== null &&
        typeof logs === 'object' &&
        'data' in logs;

    const records: TransactionAuditRecord[] = useMemo(() => {
        if (isPaginated) {
            return (logs as PaginatedData<TransactionAuditRecord>).data || [];
        }
        return Array.isArray(logs) ? logs : [];
    }, [logs, isPaginated]);

    const paginationData: PaginatedData<TransactionAuditRecord> = useMemo(() => {
        if (isPaginated) {
            return logs as PaginatedData<TransactionAuditRecord>;
        }
        return {
            data: records,
            current_page: 1,
            last_page: 1,
            per_page: records.length || 25,
            total: records.length,
            from: records.length > 0 ? 1 : 0,
            to: records.length,
            links: [],
            prev_page_url: null,
            next_page_url: null,
        };
    }, [isPaginated, logs, records]);

    const hasActiveFilters = Boolean(
        filters.search ||
        filters.module ||
        filters.action ||
        filters.date_from ||
        filters.date_to ||
        (filters.view_mode && filters.view_mode !== 'business')
    );

    const handleFilterChange = (newFilters: TransactionAuditFilters) => {
        const queryParams: Record<string, string | number> = {
            sort: newFilters.sort || filters.sort || 'date',
            direction: newFilters.direction || filters.direction || 'desc',
            per_page: paginationData.per_page,
        };

        if (newFilters.search) queryParams.search = newFilters.search;
        if (newFilters.module) queryParams.module = newFilters.module;
        if (newFilters.action) queryParams.action = newFilters.action;
        if (newFilters.date_from) queryParams.date_from = newFilters.date_from;
        if (newFilters.date_to) queryParams.date_to = newFilters.date_to;
        if (newFilters.view_mode && newFilters.view_mode !== 'business') queryParams.view_mode = newFilters.view_mode;
        if (newFilters.sort) queryParams.sort = newFilters.sort;
        if (newFilters.direction) queryParams.direction = newFilters.direction;
        if (newFilters.page && newFilters.page > 1) queryParams.page = newFilters.page;

        router.get(route('audit-logs.transaction-trails'), queryParams, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
            only: ['logs', 'summary', 'filters'],
        });
    };

    const handleReset = () => {
        router.get(route('audit-logs.transaction-trails'), { sort: filters.sort || 'date', direction: filters.direction || 'desc', per_page: paginationData.per_page }, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
            only: ['logs', 'summary', 'filters'],
        });
    };

    const handlePrintLedger = () => {
        triggerManagedPrint('printing-audit', 'AUDIT', printPrefs);
    };

    return (
        <>
            <Head title="Transaction Audit Logs" />

            <DashboardLayout modules={modules} user={user}>
                <DashboardContent className="print:p-0 print:m-0 print:space-y-0 print:max-w-none print:w-full">
                    <div className="print:hidden audit-print-hide">
                        <PageHeader
                            embedded
                            title="Transaction Audit Logs"
                            description="Review inventory changes and system activity."
                            breadcrumbs={[
                                { name: 'Audit Logs' },
                                { name: 'Transaction Audit Logs' },
                            ]}
                            actions={
                                <Button
                                    variant="secondary"
                                    type="button"
                                    onClick={handlePrintLedger}
                                    title="Print or export official transaction audit ledger"
                                >
                                    <Printer className="w-4 h-4" aria-hidden="true" />
                                    <span>Print Ledger</span>
                                </Button>
                            }
                        />
                    </div>
                    {/* Screen View (Interactive Dashboard Controls) - Hidden on Print */}
                    <div data-tour="system-admin-activity-audit" className="space-y-6 print:hidden audit-print-hide">
                        <PrintSettingsBar
                            formType="AUDIT"
                            value={printPrefs}
                            onChange={setPrintPrefs}
                            showCompactRows={false}
                            showOrientation
                            compact
                        />
                        {/* Institutional Header Banner */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl shadow-sm">
                            <div className="flex items-center gap-2.5">
                                <div className="p-1.5 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-300 rounded-md border border-red-100 dark:border-red-900/50">
                                    <ScrollText className="w-4 h-4" />
                                </div>
                                <div>
                                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 normal-case tracking-normal">
                                        Transaction Audit Ledger
                                    </span>
                                    <span className="hidden sm:inline-block mx-2 text-slate-300 dark:text-slate-400">•</span>
                                    <span className="text-sm text-slate-500 dark:text-slate-400 font-medium">
                                        Official read-only system activity and audit trail
                                    </span>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 self-end sm:self-auto">
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-sm font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400 animate-pulse motion-reduce:animate-none"></span>
                                    Active Ledger
                                </span>
                            </div>
                        </div>

                        {/* Compact Summary Strip */}
                        <TransactionAuditSummary
                            summary={summary}
                            hasActiveFilters={hasActiveFilters}
                        />

                        {/* Filter Toolbar */}
                        <TransactionAuditToolbar
                            filters={filters}
                            availableModules={availableModules}
                            availableActions={availableActions}
                            onFilterChange={handleFilterChange}
                            onReset={handleReset}
                        />

                        {/* Audit Ledger Table */}
                        <TransactionAuditTable
                            records={records}
                            hasActiveFilters={hasActiveFilters}
                            onResetFilters={handleReset}
                            sort={filters.sort || 'date'}
                            direction={filters.direction || 'desc'}
                            onSort={(sort) => handleFilterChange({
                                ...filters,
                                sort,
                                direction: filters.sort === sort && filters.direction === 'asc' ? 'desc' : 'asc',
                                page: 1,
                            })}
                        />

                        {/* Pagination */}
                        <TransactionAuditPagination
                            pagination={paginationData}
                            filters={filters}
                        />
                    </div>

                    {/* Official Printable Audit Ledger for Print Media / PDF */}
                    <div className="hidden print:block">
                        <TransactionPrintableLedger
                            records={records}
                            summary={summary}
                            filters={filters}
                            currentUser={user}
                            branding={(page.props as any).branding}
                        />
                    </div>
                </DashboardContent>
            </DashboardLayout>
        </>
    );
}
