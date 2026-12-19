import PageHeader from '@/Components/PageHeader';
import DashboardContent from '@/Layouts/DashboardContent';
import React from 'react';
import { Head, Link } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { getSidebarModules } from '@/utils/sidebarConfig';
import { actionLinkProps } from '@/Components/ui/button';
import { ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';
import { DashboardPageProps } from './types';

import OperationalAlertStrip from './Components/OperationalAlertStrip';
import SystemSummary from './Components/SystemSummary';
import InventoryMovementOverview from './Components/InventoryMovementOverview';
import RecentOperationsCard from './Components/RecentOperationsCard';
import CriticalStockOverview from './Components/CriticalStockOverview';
import RfidOverview from './Components/RfidOverview';
import SupplierStatusCard from './Components/SupplierStatusCard';
import ComplianceStatusCard from './Components/ComplianceStatusCard';
import RecentSystemActivity from './Components/RecentSystemActivity';
import CoordinatorDashboardWorkspace from './Components/CoordinatorDashboardWorkspace';

export default function DashboardIndex({
    auth,
    summary,
    stats,
    movement = [],
    movementSummary,
    chartData,
    recentReceiving = [],
    recentIssuance = [],
    criticalStock = [],
    lowStockAlerts = [],
    rfidSummary,
    showRfidAlert = false,
    supplierSummary,
    complianceSummary,
    recentActivity = [],
    auditLogs = [],
    filters,
    inventoryScope,
    coordinatorName,
    requestSummary = {},
    recentRequests = [],
    centralReceivingSummary,
}: DashboardPageProps) {
    const isCoordinator = inventoryScope === 'coordinator';
    const modules = getSidebarModules();

    // Prefer modern props, fallback cleanly to legacy props
    const activeCriticalStock = criticalStock.length > 0 ? criticalStock : lowStockAlerts;
    const activeRecentActivity = recentActivity.length > 0 ? recentActivity : auditLogs;
    const activeMovement = movement.length > 0 ? movement : (chartData?.monthly || []);

    const criticalCount = summary?.critical_stock ?? stats?.criticalAlerts ?? activeCriticalStock.length;
    const untaggedRfid = rfidSummary?.untagged ?? 0;
    const pendingSuppliers = supplierSummary?.pending ?? 0;
    const pendingRequests =
        (requestSummary.Pending ?? 0) +
        (requestSummary['Pending Verification'] ?? 0) +
        (requestSummary['Under Review'] ?? 0) +
        (requestSummary.Approved ?? 0) +
        (requestSummary['Ready for Pickup'] ?? 0);

    const isInventoryStaff = [auth.user.role, ...(auth.user.roles || [])]
        .filter((role): role is string => typeof role === 'string')
        .some((role) => ['inventory staff', 'spmo personnel'].includes(role.trim().toLowerCase()));

    const caps = auth.capabilities;
    const canReceiveInventory = caps ? Boolean(caps.inventory?.receiving) : true;
    const canIssueInventory = caps ? Boolean(caps.inventory?.issuance) : true;
    const canViewRfid = caps ? Boolean(caps.rfid?.view) : true;
    const canViewSuppliers = caps ? Boolean(caps.suppliers?.view) : true;
    const canViewReports = caps ? Boolean(caps.compliance?.reports) : true;
    const canViewAnalytics = caps ? Boolean(caps.compliance?.analytics) : true;
    const canViewAuditTrails = caps ? Boolean(caps.audit?.transactions) : true;
    const hasTier3Cards = canViewRfid || canViewSuppliers || canViewReports;

    const overviewTitle = isInventoryStaff ? 'Inventory Overview' : 'Supply Overview';
    const pageTitle = isCoordinator ? 'Dashboard' : overviewTitle;

    const headerActions =
        canReceiveInventory || canIssueInventory ? (
            <>
                {canReceiveInventory && (
                    <Link {...actionLinkProps('secondary', 'sm')} href={route('inventory.receiving')}>
                        <ArrowDownToLine className="w-4 h-4" aria-hidden="true" />
                        <span>Record Receiving</span>
                    </Link>
                )}
                {canIssueInventory && (
                    <Link {...actionLinkProps('primary', 'sm')} href={route('inventory.issuance')}>
                        <ArrowUpFromLine className="w-4 h-4" aria-hidden="true" />
                        <span>Process Issuance</span>
                    </Link>
                )}
            </>
        ) : undefined;

    return (
        <>
            <Head title={pageTitle} />

            <DashboardLayout modules={modules} user={auth.user}>
                {isCoordinator ? (
                    <CoordinatorDashboardWorkspace
                        auth={auth}
                        coordinatorName={coordinatorName}
                        summary={summary}
                        stats={stats}
                        movement={activeMovement}
                        movementSummary={movementSummary}
                        criticalStock={activeCriticalStock}
                        recentActivity={activeRecentActivity}
                        filters={filters}
                        requestSummary={requestSummary}
                        recentRequests={recentRequests}
                        centralReceivingSummary={centralReceivingSummary}
                    />
                ) : (
                    <>
                        {/* Dashboard Main Canvas with Clear 4-Tier Hierarchy */}
                        <DashboardContent>
                            <PageHeader
                                embedded
                                title={overviewTitle}
                                description="Monitor stock levels, receiving, issuance, and supply activity across the system."
                                actions={headerActions}
                            />

                            {/* Operational Alert Banner (Pending Requests / Supplier Notices / Optional RFID) */}
                            <OperationalAlertStrip
                                showRequestAlert={canIssueInventory}
                                showRfidAlert={showRfidAlert && canViewRfid}
                                showSupplierAlert={canViewSuppliers}
                                pendingRequestCount={pendingRequests}
                                untaggedRfidCount={untaggedRfid}
                                pendingSupplierCount={pendingSuppliers}
                            />

                            {/* ========================================================================= */}
                            {/* TIER 1: IMMEDIATE OPERATIONAL STATUS (5 Unified Responsive Metrics)       */}
                            {/* ========================================================================= */}
                            <SystemSummary
                                summary={summary}
                                stats={stats}
                                criticalStockCount={criticalCount}
                            />

                            {/* ========================================================================= */}
                            {/* TIER 2: OPERATIONAL ACTIVITY & ATTENTION                                 */}
                            {/* ========================================================================= */}
                            <section aria-label="Operational Activity and Stock Attention" className="space-y-4">
                                {/* Dominant Visualization & Recent Operations */}
                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                                    {/* Dominant Chart: 7 of 12 cols on desktop, full width on smaller screens */}
                                    <div className="lg:col-span-7 xl:col-span-8 flex flex-col">
                                        <InventoryMovementOverview
                                            movement={activeMovement}
                                            movementSummary={movementSummary}
                                            currentFilter={filters?.chartFilter}
                                            canViewAnalytics={canViewAnalytics}
                                        />
                                    </div>

                                    {/* Recent Operations: Single tabbed card (Receiving | Issuance) */}
                                    <div className="lg:col-span-5 xl:col-span-4 flex flex-col">
                                        <RecentOperationsCard
                                            receivings={recentReceiving}
                                            issuances={recentIssuance}
                                        />
                                    </div>
                                </div>

                                {/* Actionable Critical Stock Table */}
                                <div>
                                    <CriticalStockOverview items={activeCriticalStock} />
                                </div>
                            </section>

                            {/* ========================================================================= */}
                            {/* TIER 3: ADMINISTRATIVE STATUS (Matched Height 3-Column Row)              */}
                            {/* ========================================================================= */}
                            {hasTier3Cards && (
                                <section aria-label="Administrative Status">
                                    <div
                                        className={`grid grid-cols-1 gap-4 items-stretch ${
                                            [canViewRfid, canViewSuppliers, canViewReports].filter(Boolean).length === 3
                                                ? 'md:grid-cols-3'
                                                : [canViewRfid, canViewSuppliers, canViewReports].filter(Boolean).length === 2
                                                  ? 'md:grid-cols-2'
                                                  : 'md:grid-cols-1'
                                        }`}
                                    >
                                        {canViewRfid && <RfidOverview rfidSummary={rfidSummary} />}
                                        {canViewSuppliers && <SupplierStatusCard summary={supplierSummary} />}
                                        {canViewReports && <ComplianceStatusCard summary={complianceSummary} />}
                                    </div>
                                </section>
                            )}

                            {/* ========================================================================= */}
                            {/* TIER 4: AUDIT / SUPPORTING ACTIVITY (Collapsible Low-Profile Feed)       */}
                            {/* ========================================================================= */}
                            <section aria-label="Recent System Activity">
                                <RecentSystemActivity
                                    activities={activeRecentActivity}
                                    canViewAllActivity={canViewAuditTrails}
                                    collapsible
                                    defaultExpanded={false}
                                    excludeLedgerDuplicates
                                />
                            </section>
                        </DashboardContent>
                    </>
                )}
            </DashboardLayout>
        </>
    );
}
