import { formatScreenDate } from '@/utils/displayFormat';
import { Button } from '@/Components/ui/button';
import ConfirmDialog from '@/Components/ui/confirm-dialog';
import TablePagination from '@/Components/ui/table-pagination';
import EmptyState from '@/Components/ui/empty-state';
import DashboardContent from '@/Layouts/DashboardContent';
import { notify } from '@/utils/notifications';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import Select from 'react-select';
import DashboardLayout from '@/Layouts/DashboardLayout';
import PageHeader from '@/Components/PageHeader';
import { getSidebarModules } from '@/utils/sidebarConfig';
import { institutionalSelectStyles } from '@/styles/selectStyles';
import { formatDisplayDate } from '@/utils/dateUtils';
import { RisPreviewModal } from '../Issuance/components/RisPreviewModal';
import { IssuanceRecord } from '../Issuance/types';
import { getFundClusterDisplay } from '../Issuance/constants';
import { RequestDetailsModal } from './components/RequestDetailsModal';
import { RequestFormModal } from './components/RequestFormModal';
import { RequestStatusBadge } from './components/RequestStatusBadge';
import { DivisionGroup, RequestItem, SupplyRequest } from './types';
import { Plus, Search, FileText, X } from 'lucide-react';
import useAuthorization from '@/Hooks/useAuthorization';
import useStockRefresh from '@/Hooks/useStockRefresh';
import CoordinatorRequestsWorkspace from './components/CoordinatorRequestsWorkspace';
import type { RequestSortKey } from './components/CoordinatorRequestsWorkspace';
import SortableTableHeader from '@/Components/ui/sortable-table-header';
import { compareSortValues } from '@/Hooks/useSortableData';

const PAGE_SIZE = 10;
type RequestPage = {
    data: SupplyRequest[];
    current_page: number;
    per_page?: number;
    last_page: number;
    total: number;
    from: number | null;
    to: number | null;
};
const statusOptions = [
    { value: '', label: 'All Statuses' },
    ...['Pending Verification', 'For Correction', 'Under Review', 'Ready for Pickup', 'Released'].map(value => ({ value, label: value })),
    { value: 'Pending', label: 'Pending Review' },
    { value: 'Approved', label: 'Approved · Awaiting Release' },
    { value: 'Issued', label: 'Issued · Released' },
    { value: 'Pre-Requested', label: 'Pre-Requested · Awaiting Replenishment' },
    { value: 'Stock Restocked', label: 'Stock Restocked · Ready for Requisition' },
    { value: 'Rejected', label: 'Rejected' },
    { value: 'Cancelled', label: 'Cancelled' },
];

export default function MyRequests({
    auth,
    readOnly = false,
    requests = [],
    items = [],
    preRequestableItems = [],
    initialMode = 'requisition',
    divisions = [],
    initialItemId = null,
    requestSummary = {},
    requestFilters = {},
    focusedRequest = null,
    defaultApprovedBy: propApprovedBy,
    defaultApprovedByDesignation: propApprovedByDesignation,
    defaultIssuedBy: propIssuedBy,
    defaultIssuedByDesignation: propIssuedByDesignation,
}: {
    auth: { user: { id: number; name: string; email: string } };
    readOnly?: boolean;
    requests: SupplyRequest[] | RequestPage;
    items: RequestItem[];
    preRequestableItems?: RequestItem[];
    initialMode?: 'requisition' | 'pre_request';
    divisions?: DivisionGroup[];
    initialItemId?: number | null;
    requestSummary?: Record<string, number>;
    requestFilters?: { search?: string; status?: string; sort?: RequestSortKey; direction?: 'asc' | 'desc' };
    focusedRequest?: SupplyRequest | null;
    defaultApprovedBy?: string;
    defaultApprovedByDesignation?: string;
    defaultIssuedBy?: string;
    defaultIssuedByDesignation?: string;
}) {
    const { can } = useAuthorization();
    useStockRefresh(['items', 'requests', 'requestSummary', 'focusedRequest', 'minimumStockThreshold']);
    const canCreateRequest = can('inventory.requests.store');
    const canUpdateRequest = can('inventory.requests.update');
    const pageProps = usePage().props as any;
    const isCoordinator = Boolean(pageProps.auth?.capabilities?.coordinatorInventory);
    const coordinatorPage = !Array.isArray(requests) ? requests : null;
    const requestList = Array.isArray(requests) ? requests : requests.data;
    const systemSettings = (pageProps.systemSettings || {}) as Record<string, any>;
    const publicSettings = pageProps.system?.settings || {};

    const defaultApprovedBy =
        propApprovedBy ||
        systemSettings?.approved_by_name ||
        ((publicSettings['signatories_ris_oic_active']
            ? publicSettings['signatories_ris_oic_prefix'] || 'OIC, '
            : '') +
        (publicSettings['approved_by_name'] ||
            publicSettings['signatories_ris_approved_by_name'] ||
            publicSettings['signatories.ris_approved_by_name'] ||
            'ARSENIO GEM A. GARCILLANOSA'));

    const defaultApprovedByDesignation =
        propApprovedByDesignation ||
        systemSettings?.approved_by_designation ||
        systemSettings?.approved_by_position ||
        publicSettings['approved_by_position'] ||
        publicSettings['signatories_ris_approved_by_designation'] ||
        publicSettings['signatories.ris_approved_by_designation'] ||
        'SUPPLY OFFICER III/ADMIN OFFICER V';

    const defaultIssuedBy =
        propIssuedBy ||
        systemSettings?.issued_by_name ||
        publicSettings['issued_by_name'] ||
        publicSettings['signatories_ris_issued_by_name'] ||
        publicSettings['signatories.ris_issued_by_name'] ||
        'Supply Custodian / Storekeeper';

    const defaultIssuedByDesignation =
        propIssuedByDesignation ||
        systemSettings?.issued_by_position ||
        systemSettings?.issued_by_designation ||
        publicSettings['issued_by_position'] ||
        publicSettings['signatories_ris_issued_by_designation'] ||
        publicSettings['signatories.ris_issued_by_designation'] ||
        'Administrative Aide VI / Storekeeper';
    const [searchTerm, setSearchTerm] = useState(() => isCoordinator ? requestFilters.search || '' : '');
    const [statusFilter, setStatusFilter] = useState(() => {
        if (isCoordinator && requestFilters.status !== undefined) return requestFilters.status || '';
        const value = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('status') : '';
        return statusOptions.some(option => option.value === value) ? value || '' : '';
    });
    const [currentPage, setCurrentPage] = useState(() => coordinatorPage?.current_page || 1);
    const [formOpen, setFormOpen] = useState(() => !readOnly && canCreateRequest && typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('create') === '1');
    const [editingRequest, setEditingRequest] = useState<SupplyRequest | null>(null);
    const [detailsRequest, setDetailsRequest] = useState<SupplyRequest | null>(() => {
        const id = typeof window !== 'undefined' ? Number(new URLSearchParams(window.location.search).get('request_id')) : 0;
        return focusedRequest || requestList.find(request => request.id === id) || null;
    });
    const [preview, setPreview] = useState<IssuanceRecord | null>(null);
    const [previewRequestId, setPreviewRequestId] = useState<number | null>(null);
    const [busy, setBusy] = useState<number | null>(null);
    const [requestSort, setRequestSort] = useState<RequestSortKey>(() => requestFilters.sort || 'date');
    const [requestDirection, setRequestDirection] = useState<'asc' | 'desc'>(() => requestFilters.direction || 'desc');
    const initialCoordinatorSearch = useRef(true);
    const coordinatorSearchTimer = useRef<number | null>(null);

    useEffect(() => {
        if (!isCoordinator) return;
        if (coordinatorSearchTimer.current) return;
        setSearchTerm(requestFilters.search || '');
        setStatusFilter(requestFilters.status || '');
        setCurrentPage(coordinatorPage?.current_page || 1);
        setRequestSort(requestFilters.sort || 'date');
        setRequestDirection(requestFilters.direction || 'desc');
    }, [isCoordinator, requestFilters.search, requestFilters.status, requestFilters.sort, requestFilters.direction, coordinatorPage?.current_page]);

    useEffect(() => {
        if (focusedRequest) setDetailsRequest(focusedRequest);
    }, [focusedRequest?.id]);

    useEffect(() => {
        if (!readOnly && canCreateRequest && typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('create') === '1') {
            setFormOpen(true);
        }
    }, [initialMode, initialItemId, readOnly, canCreateRequest]);

    useEffect(() => {
        setEditingRequest(current => current ? requestList.find(record => record.id === current.id) || current : null);
        setDetailsRequest(current => current ? requestList.find(record => record.id === current.id) || current : null);
    }, [requests]);

    const visitCoordinatorRequests = (next: { search?: string; status?: string; sort?: RequestSortKey; direction?: 'asc' | 'desc'; page?: number }) => {
        if (coordinatorSearchTimer.current) clearTimeout(coordinatorSearchTimer.current);
        coordinatorSearchTimer.current = null;
        router.get(route('inventory.requests.index'), {
            per_page: coordinatorPage?.per_page,
            ...(next.search?.trim() ? { search: next.search.trim() } : {}),
            ...(next.status ? { status: next.status } : {}),
            ...(next.sort ? { sort: next.sort } : {}),
            ...(next.direction ? { direction: next.direction } : {}),
            ...(next.page && next.page > 1 ? { page: next.page } : {}),
        }, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
            only: ['requests', 'requestSummary', 'requestFilters', 'focusedRequest'],
        });
    };

    useEffect(() => {
        if (!isCoordinator) return;
        if (initialCoordinatorSearch.current) {
            initialCoordinatorSearch.current = false;
            return;
        }
        if (searchTerm === (requestFilters.search || '')) return;
        const timeout = window.setTimeout(() => visitCoordinatorRequests({ search: searchTerm, status: statusFilter, sort: requestSort, direction: requestDirection }), 350);
        coordinatorSearchTimer.current = timeout;
        return () => {
            window.clearTimeout(timeout);
            if (coordinatorSearchTimer.current === timeout) coordinatorSearchTimer.current = null;
        };
    }, [isCoordinator, searchTerm]);
    useEffect(() => {
        const cancelPending = () => {
            if (coordinatorSearchTimer.current) clearTimeout(coordinatorSearchTimer.current);
            coordinatorSearchTimer.current = null;
        };
        window.addEventListener('popstate', cancelPending);
        return () => { cancelPending(); window.removeEventListener('popstate', cancelPending); };
    }, []);

    // Summary counts
    const counts = useMemo(() => {
        return {
            total: isCoordinator
                ? Object.values(requestSummary).reduce((sum, count) => sum + Number(count || 0), 0)
                : requestList.length,
            pending: isCoordinator
                ? Number(requestSummary.Pending || 0) + Number(requestSummary['Pending Verification'] || 0) + Number(requestSummary['Under Review'] || 0)
                : requestList.filter((r) => ['Pending', 'Pending Verification', 'Under Review'].includes(r.status)).length,
            correction: isCoordinator
                ? Number(requestSummary['For Correction'] || 0)
                : requestList.filter((r) => r.status === 'For Correction').length,
            approved: isCoordinator
                ? Number(requestSummary.Approved || 0) + Number(requestSummary['Ready for Pickup'] || 0)
                : requestList.filter((r) => ['Approved', 'Ready for Pickup'].includes(r.status)).length,
            issued: isCoordinator
                ? Number(requestSummary.Issued || 0) + Number(requestSummary.Released || 0)
                : requestList.filter((r) => ['Issued', 'Released'].includes(r.status)).length,
            rejectedOrCancelled: isCoordinator
                ? Number(requestSummary.Rejected || 0) + Number(requestSummary.Cancelled || 0)
                : requestList.filter((r) => ['Rejected', 'Cancelled'].includes(r.status)).length,
            pre_requested: isCoordinator
                ? Number(requestSummary['Pre-Requested'] || 0)
                : requestList.filter((r) => r.status === 'Pre-Requested').length,
            stock_restocked: isCoordinator
                ? Number(requestSummary['Stock Restocked'] || 0)
                : requestList.filter((r) => r.status === 'Stock Restocked').length,
        };
    }, [isCoordinator, requestList, requestSummary]);

    const filtered = useMemo(() => {
        const query = searchTerm.trim().toLowerCase();
        if (isCoordinator) return requestList;
        return requestList.filter((request) => {
            const groupedStatuses: Record<string, string[]> = { Pending: ['Pending', 'Pending Verification', 'Under Review'], Approved: ['Approved', 'Ready for Pickup'], Issued: ['Issued', 'Released'] };
            if (statusFilter && !(groupedStatuses[statusFilter] || [statusFilter]).includes(request.status)) return false;
            if (!query) return true;
            return [
                String(request.id),
                request.ris_number || '',
                request.recipient || '',
                request.recipient_designation || '',
                request.department,
                request.purpose,
                ...request.items.map((line) => line.item?.name || ''),
                ...request.items.map((line) => line.item?.sku || ''),
            ].some((value) => value.toLowerCase().includes(query));
        });
    }, [isCoordinator, requestList, searchTerm, statusFilter]);

    const sortedFiltered = useMemo(() => {
        if (isCoordinator) return filtered;
        const accessors: Record<RequestSortKey, (request: SupplyRequest) => import('@/Hooks/useSortableData').SortValue> = {
            reference: request => request.ris_number || request.id,
            purpose: request => request.purpose,
            recipient: request => request.recipient || request.requester?.name || '',
            status: request => request.status,
            date: request => new Date(request.date_requested || request.created_at),
            items: request => request.items.length,
        };
        return filtered.map((request, index) => ({ request, index })).sort((left, right) => {
            const comparison = compareSortValues(accessors[requestSort](left.request), accessors[requestSort](right.request), requestDirection);
            if (comparison === 0) return left.index - right.index;
            return comparison;
        }).map(({ request }) => request);
    }, [filtered, isCoordinator, requestDirection, requestSort]);

    const lastPage = isCoordinator ? Math.max(1, coordinatorPage?.last_page || 1) : Math.max(1, Math.ceil(sortedFiltered.length / PAGE_SIZE));
    const safePage = isCoordinator ? coordinatorPage?.current_page || 1 : Math.min(currentPage, lastPage);
    const visible = isCoordinator ? requestList : sortedFiltered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
    const from = isCoordinator ? coordinatorPage?.from || 0 : filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
    const to = isCoordinator ? coordinatorPage?.to || 0 : Math.min(safePage * PAGE_SIZE, sortedFiltered.length);

    const changeRequestSort = (sort: RequestSortKey) => {
        const direction = requestSort === sort && requestDirection === 'asc' ? 'desc' : 'asc';
        setRequestSort(sort);
        setRequestDirection(direction);
        setCurrentPage(1);
        if (isCoordinator) visitCoordinatorRequests({ search: searchTerm, status: statusFilter, sort, direction });
    };

    const openCreate = () => {
        if (!canCreateRequest) return;
        setEditingRequest(null);
        setFormOpen(true);
    };

    const openEdit = (request: SupplyRequest) => {
        if (!canUpdateRequest) return;
        setEditingRequest(request);
        setFormOpen(true);
    };

    const closeForm = () => {
        setFormOpen(false);
        setEditingRequest(null);
        if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('create') === '1') {
            const url = new URL(window.location.href);
            url.searchParams.delete('create');
            url.searchParams.delete('mode');
            url.searchParams.delete('item_id');
            window.history.replaceState({}, '', url.pathname + (url.search ? url.search : ''));
        }
    };

    const [cancelTarget, setCancelTarget] = useState<SupplyRequest | null>(null);

    const cancel = (request: SupplyRequest) => {
        setCancelTarget(request);
    };

    const confirmCancel = () => {
        if (!cancelTarget) return;
        const target = cancelTarget;
        setBusy(target.id);
        router.post(
            route('inventory.requests.cancel', target.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    setCancelTarget(null);
                    notify({ type: 'success', message: 'Supply request cancelled.' });
                },
                onError: (errors) => notify({ type: 'error', message: Object.values(errors).join(' ') }),
                onFinish: () => setBusy(null),
            }
        );
    };

    const openRis = (request: SupplyRequest) => {
        const issued = ['Issued', 'Released'].includes(request.status);
        const recipientDesignation = request.recipient_designation?.trim() || request.issuance?.recipient_designation?.trim() || '';
        const lines = request.items
            .filter((line) => (line.approved_quantity ?? 0) > 0)
            .map((line) => {
                const issuanceItem = request.issuance?.items?.find((i: any) => i.item_id === line.item_id);
                const allocatedStockNos = issuanceItem?.allocations
                    ?.map((a: any) => a.inventory_batch?.supplier_stock_no || a.supplier_stock_no)
                    ?.filter(Boolean);
                const stockNoFromAllocations = allocatedStockNos && allocatedStockNos.length > 0
                    ? Array.from(new Set(allocatedStockNos)).join(', ')
                    : undefined;

                const stockNo = stockNoFromAllocations || line.item?.stock_no || line.item?.supplier_stock_no || '-';

                return {
                    id: line.id,
                    item_id: line.item_id,
                    item: line.item?.name || '',
                    sku: line.item?.sku || '',
                    quantity: line.approved_quantity || line.quantity,
                    unit: line.item?.unit_of_issue || 'pcs',
                    stock_no: stockNo,
                    unit_cost: line.item?.unit_cost || 0,
                    amount: (line.approved_quantity || line.quantity) * (line.item?.unit_cost || 0),
                    allocations: issuanceItem?.allocations || [],
                };
            });

        setPreview({
            id: request.id,
            ris_number: request.ris_number || '',
            recipient: request.recipient || auth.user.name,
            recipient_designation: recipientDesignation,
            department: request.department,
            purpose: request.purpose,
            fund_cluster: request.fund_cluster || '01',
            status: issued ? 'Issued' : 'Approved',
            requested_at: request.date_requested || request.created_at,
            reviewed_at: request.reviewed_at,
            date_issued: issued ? request.issuance?.date_issued || '' : '',
            date: '',
            approved_by: defaultApprovedBy,
            approved_by_designation: defaultApprovedByDesignation,
            issued_by: '',
            issued_by_name: issued ? (request.issuance?.issued_by_name || defaultIssuedBy) : defaultIssuedBy,
            issued_by_position: issued ? (request.issuance?.issued_by_position || defaultIssuedByDesignation) : defaultIssuedByDesignation,
            total_quantity: lines.reduce((sum, line) => sum + line.quantity, 0),
            total_amount: lines.reduce((sum, line) => sum + line.amount, 0),
            items: lines,
        });
        setPreviewRequestId(request.id);
    };

    return (
        <>
            <Head title="My Requests" />


            <DashboardLayout modules={getSidebarModules('My Requests')} user={auth.user}>
                {isCoordinator ? <CoordinatorRequestsWorkspace
                    userName={auth.user.name}
                    counts={counts}
                    requests={visible}
                    search={searchTerm}
                    status={statusFilter}
                    statusOptions={statusOptions}
                    filteredCount={isCoordinator ? coordinatorPage?.total || 0 : filtered.length}
                    page={safePage}
                    lastPage={lastPage}
                    from={from}
                    to={to}
                    busy={busy}
                    sort={requestSort}
                    direction={requestDirection}
                    onSearch={value => { setSearchTerm(value); setCurrentPage(1); }}
                    onStatus={value => {
                        setStatusFilter(value);
                        setCurrentPage(1);
                        visitCoordinatorRequests({ search: searchTerm, status: value, sort: requestSort, direction: requestDirection });
                    }}
                    onSort={changeRequestSort}
                    onPage={page => {
                        setCurrentPage(page);
                        visitCoordinatorRequests({ search: searchTerm, status: statusFilter, sort: requestSort, direction: requestDirection, page });
                    }}
                    onCreate={openCreate}
                    onDetails={setDetailsRequest}
                    onEdit={openEdit}
                    onRis={openRis}
                    onCancel={cancel}
                /> : <>
                <DashboardContent className="overflow-x-hidden">
                    <PageHeader
                        embedded
                        title="My Requests"
                        description="Supply requests, requisition tracking, and approval history."
                        breadcrumbs={[{ name: 'Overview' }, { name: 'My Requests' }]}
                    />

                    {/* Operational Summary Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                        <div className="bg-white dark:bg-slate-900 px-4 py-3 sm:py-3.5 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                            <span className="block text-sm font-semibold normal-case tracking-normal text-slate-500 dark:text-slate-400 tabular-nums">
                                Total Submissions
                            </span>
                            <div className="mt-1.5 flex items-baseline justify-between">
                                <span className="text-2xl font-semibold tabular-nums tracking-tight text-slate-900 dark:text-slate-100">
                                    {counts.total}
                                </span>
                                <span className="text-sm text-slate-500 dark:text-slate-400 font-sans">
                                    requisitions
                                </span>
                            </div>
                        </div>

                        <div className="bg-white dark:bg-slate-900 px-4 py-3 sm:py-3.5 rounded-xl border border-amber-200/80 dark:border-amber-900/40 shadow-sm flex flex-col justify-between">
                            <span className="block text-sm font-semibold normal-case tracking-normal text-amber-700 dark:text-amber-400 tabular-nums">
                                Pending Custodian Review
                            </span>
                            <div className="mt-1.5 flex items-baseline justify-between">
                                <span className="text-2xl font-semibold tabular-nums tracking-tight text-amber-600 dark:text-amber-400">
                                    {counts.pending}
                                </span>
                                <span className="text-sm text-amber-600/80 dark:text-amber-400/80 font-sans">
                                    awaiting
                                </span>
                            </div>
                        </div>

                        <div className="bg-white dark:bg-slate-900 px-4 py-3 sm:py-3.5 rounded-xl border border-blue-200/80 dark:border-blue-900/40 shadow-sm flex flex-col justify-between">
                            <span className="block text-sm font-semibold normal-case tracking-normal text-blue-700 dark:text-blue-400 tabular-nums">
                                Approved · Ready for Release
                            </span>
                            <div className="mt-1.5 flex items-baseline justify-between">
                                <span className="text-2xl font-semibold tabular-nums tracking-tight text-blue-600 dark:text-blue-400">
                                    {counts.approved}
                                </span>
                                <span className="text-sm text-blue-600/80 dark:text-blue-400/80 font-sans">
                                    for pickup
                                </span>
                            </div>
                        </div>

                        <div className="bg-white dark:bg-slate-900 px-4 py-3 sm:py-3.5 rounded-xl border border-emerald-200/80 dark:border-emerald-900/40 shadow-sm flex flex-col justify-between">
                            <span className="block text-sm font-semibold normal-case tracking-normal text-emerald-700 dark:text-emerald-400 tabular-nums">
                                Completed Issuances
                            </span>
                            <div className="mt-1.5 flex items-baseline justify-between">
                                <span className="text-2xl font-semibold tabular-nums tracking-tight text-emerald-600 dark:text-emerald-400">
                                    {counts.issued}
                                </span>
                                <span className="text-sm text-emerald-600/80 dark:text-emerald-400/80 font-sans">
                                    released
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Main Requisitions Table Card */}
                    <div data-tour="system-admin-requests-workspace" className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200/90 dark:border-slate-800 overflow-hidden">
                        {/* Toolbar */}
                        <div className="table-toolbar p-4 sm:px-6 py-4 border-b border-slate-200/80 dark:border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-slate-50/50 dark:bg-slate-900/50">
                            <div>
                                <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 font-sans tracking-tight">
                                    My Supply Requests
                                </h2>
                                <p className="leading-relaxed text-sm text-slate-500 dark:text-slate-400 font-medium mt-1">
                                    Track submitted supply requisitions, custodian review remarks, final approved quantities, and RIS vouchers.
                                </p>
                            </div>

                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full xl:w-auto">
                                <div className="relative w-full sm:w-64">
                                    <label htmlFor="request-search-input" className="sr-only">
                                        Search my requests
                                    </label>
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500 dark:text-slate-400">
                                        <Search className="w-4 h-4" />
                                    </div>
                                    <input
                                        id="request-search-input"
                                        type="search"
                                        value={searchTerm}
                                        onChange={(e) => {
                                            setSearchTerm(e.target.value);
                                            setCurrentPage(1);
                                        }}
                                        placeholder="Search by RIS, recipient, item..."
                                        className="ui-field w-full h-10 pl-9 pr-3 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg text-sm font-medium focus:border-red-900 dark:focus:border-red-600 focus:ring-1 focus:ring-red-900 dark:focus:ring-red-600 shadow-sm placeholder-slate-400 dark:placeholder-slate-500"
                                    />
                                </div>

                                <div className="w-full sm:w-52">
                                    <Select
                                        value={statusOptions.find((option) => option.value === statusFilter) || statusOptions[0]}
                                        onChange={(option) => {
                                            setStatusFilter(option?.value || '');
                                            setCurrentPage(1);
                                        }}
                                        options={statusOptions}
                                        placeholder="Status"
                                        styles={institutionalSelectStyles}
                                        classNamePrefix="react-select"
                                        aria-label="Filter requests by status"
                                    />
                                </div>

                                {!readOnly && can('inventory.requests.store') && <Button variant="primary"
                                    type="button"
                                    onClick={openCreate}
                                    className="w-full sm:w-auto h-10 flex items-center justify-center gap-2 tabular-nums shrink-0"
                                >
                                    <Plus className="w-4 h-4 text-amber-300" />
                                    New Request
                                </Button>}
                            </div>
                        </div>

                        {/* Table */}
                        <div className="w-full min-w-0 overflow-x-auto">
                            <table className="ui-data-table w-full text-left border-collapse min-w-[60rem]">
                                <thead className="bg-slate-50 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800">
                                    <tr>
                                        <SortableTableHeader column="reference" activeColumn={requestSort} direction={requestDirection} onSort={changeRequestSort} className="px-4 py-3.5 text-sm font-semibold text-slate-600 lg:px-5 dark:text-slate-400 whitespace-nowrap min-w-[7.5rem] align-middle">RIS No.</SortableTableHeader>
                                        <SortableTableHeader column="recipient" activeColumn={requestSort} direction={requestDirection} onSort={changeRequestSort} className="px-4 py-3.5 text-sm font-semibold text-slate-600 lg:px-5 dark:text-slate-400 whitespace-nowrap min-w-[11.25rem] align-middle">Recipient &amp; Department</SortableTableHeader>
                                        <SortableTableHeader column="purpose" activeColumn={requestSort} direction={requestDirection} onSort={changeRequestSort} className="px-4 py-3.5 text-sm font-semibold text-slate-600 lg:px-5 dark:text-slate-400 whitespace-nowrap min-w-[11.25rem] align-middle">Fund Cluster / Purpose</SortableTableHeader>
                                        <SortableTableHeader column="items" activeColumn={requestSort} direction={requestDirection} onSort={changeRequestSort} className="px-4 py-3.5 text-sm font-semibold text-slate-600 lg:px-5 dark:text-slate-400 whitespace-nowrap min-w-[8.75rem] align-middle">Items</SortableTableHeader>
                                        <SortableTableHeader column="date" activeColumn={requestSort} direction={requestDirection} onSort={changeRequestSort} className="px-4 py-3.5 text-sm font-semibold text-slate-600 lg:px-5 dark:text-slate-400 whitespace-nowrap min-w-[8.125rem] align-middle">Date Requested</SortableTableHeader>
                                        <SortableTableHeader column="status" activeColumn={requestSort} direction={requestDirection} onSort={changeRequestSort} className="px-4 py-3.5 text-sm font-semibold text-slate-600 lg:px-5 dark:text-slate-400 whitespace-nowrap min-w-[8.125rem] align-middle">Approval Status</SortableTableHeader>

                                        <th scope="col" className="px-4 lg:px-5 py-3.5 text-sm font-semibold text-slate-600 dark:text-slate-400 text-right whitespace-nowrap min-w-[7.5rem] align-middle">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                                    {visible.length === 0 ? (
                                        <tr>
                                            <td colSpan={7} className="p-0">
                                                <EmptyState
                                                    icon={<FileText className="w-6 h-6" />}
                                                    title="No supply requests found"
                                                    description={
                                                        searchTerm || statusFilter
                                                            ? 'Try adjusting your search criteria or status filter.'
                                                            : 'Submit a new supply requisition to begin tracking approval from the Property Custodian.'
                                                    }
                                                    actionLabel={searchTerm || statusFilter ? 'Reset filters' : undefined}
                                                    onAction={
                                                        searchTerm || statusFilter
                                                            ? () => {
                                                                  setSearchTerm('');
                                                                  setStatusFilter('');
                                                              }
                                                            : undefined
                                                    }
                                                />
                                            </td>
                                        </tr>
                                    ) : (
                                        visible.map((request) => {
                                            const totalRequestedQty = request.items.reduce((sum, line) => sum + line.quantity, 0);
                                            const totalApprovedQty = request.items.reduce(
                                                (sum, line) => sum + (line.approved_quantity ?? 0),
                                                0
                                            );
                                            const isReviewed = ['Approved', 'Issued', 'Ready for Pickup', 'Released'].includes(request.status);
                                            const hasQuantityAdjustment =
                                                isReviewed &&
                                                request.items.some(
                                                    (line) => line.approved_quantity !== null && line.approved_quantity !== line.quantity
                                                );

                                            return (
                                                <tr
                                                    key={request.id}
                                                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors border-b border-slate-100 dark:border-slate-800/80 last:border-0"
                                                >
                                                    {/* RIS No. */}
                                                    <td className="px-4 lg:px-5 py-3.5 align-middle whitespace-nowrap">
                                                        <div className="flex flex-col">
                                                            <span className="tabular-nums font-semibold text-sm text-slate-800 dark:text-slate-200 tracking-tight">
                                                                {request.ris_number || `RIS-${String(request.id).padStart(4, '0')}`}
                                                            </span>
                                                            <span className="text-sm tabular-nums text-slate-500 dark:text-slate-400 font-normal">
                                                                Req #{request.id}
                                                            </span>
                                                        </div>
                                                    </td>

                                                    {/* Recipient & Department */}
                                                    <td className="px-4 lg:px-5 py-3.5 align-middle">
                                                        <div className="flex flex-col min-w-0 max-w-xs sm:max-w-sm">
                                                            <span
                                                                className="font-semibold text-sm text-slate-900 dark:text-slate-100 leading-snug break-words"
                                                                title={request.recipient || request.requester?.name || 'Supply Coordinator'}
                                                            >
                                                                {request.recipient || request.requester?.name || 'Supply Coordinator'}
                                                            </span>
                                                            <span
                                                                className="text-sm text-slate-600 dark:text-slate-400 font-medium leading-snug line-clamp-2 mt-0.5"
                                                                title={request.department}
                                                            >
                                                                {request.department}
                                                            </span>
                                                            {request.recipient_designation && (
                                                                <span
                                                                    className="text-sm text-slate-500 dark:text-slate-400 font-normal mt-0.5 break-words"
                                                                    title={request.recipient_designation}
                                                                >
                                                                    {request.recipient_designation}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </td>

                                                    {/* Fund Cluster / Purpose */}
                                                    <td className="px-4 lg:px-5 py-3.5 align-middle">
                                                        <div className="flex flex-col min-w-0 max-w-xs">
                                                            <span className="tabular-nums text-sm text-slate-500 dark:text-slate-400 break-words">
                                                                {(getFundClusterDisplay(request.fund_cluster) || '01 · Regular Agency Fund').replace(' - ', ' · ')}
                                                            </span>
                                                            <span
                                                                className="text-sm text-slate-700 dark:text-slate-300 font-medium line-clamp-2 mt-0.5"
                                                                title={request.purpose}
                                                            >
                                                                {request.purpose}
                                                            </span>
                                                        </div>
                                                    </td>

                                                    {/* Items */}
                                                    <td className="px-4 lg:px-5 py-3.5 align-middle">
                                                        <div className="flex flex-col min-w-0">
                                                            <div className="flex items-center gap-1.5 tabular-nums text-sm">
                                                                <span className="font-semibold text-slate-900 dark:text-slate-100">
                                                                    {request.items.length} {request.items.length === 1 ? 'item' : 'items'}
                                                                </span>
                                                                {hasQuantityAdjustment && (
                                                                    <span className="px-1.5 py-0.5 rounded text-sm font-sans font-semibold bg-amber-50 text-amber-700 border border-amber-200/60 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60 leading-none">
                                                                        Adjusted
                                                                    </span>
                                                                )}
                                                            </div>
                                                            {isReviewed ? (
                                                                <div className="text-sm tabular-nums mt-0.5 flex items-center gap-1">
                                                                    <span className="text-slate-500 dark:text-slate-400">
                                                                        {totalRequestedQty} requested
                                                                    </span>
                                                                    <span className="text-slate-300 dark:text-slate-400">·</span>
                                                                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                                                        {totalApprovedQty} approved
                                                                    </span>
                                                                </div>
                                                            ) : (
                                                                <div className="text-sm tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
                                                                    <span>{totalRequestedQty} requested</span>
                                                                    {request.items[0]?.item?.name && (
                                                                        <span className="block truncate max-w-[180px] font-sans text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                                                            {request.items[0].item.name}
                                                                            {request.items.length > 1 && ` +${request.items.length - 1} more`}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </td>

                                                    {/* Date Requested */}
                                                    <td className="px-4 lg:px-5 py-3.5 align-middle whitespace-nowrap text-sm text-slate-600 dark:text-slate-400 tabular-nums">
                                                        {formatScreenDate(request.date_requested || request.created_at) ||
                                                            request.date_requested ||
                                                            request.created_at}
                                                    </td>

                                                    {/* Approval Status */}
                                                    <td className="px-4 lg:px-5 py-3.5 align-middle whitespace-nowrap min-w-[8.125rem]">
                                                        <RequestStatusBadge status={request.status} />
                                                    </td>

                                                    {/* Actions */}
                                                    <td className="px-4 lg:px-5 py-3.5 align-middle whitespace-nowrap min-w-[7.5rem] text-right">
                                                        <div className="inline-flex items-center justify-end gap-2 shrink-0">
                                                            <Button variant="secondary"
                                                                type="button"
                                                                onClick={() => setDetailsRequest(request)}
                                                                size="sm" className="inline-flex items-center justify-center"
                                                            >
                                                                Details
                                                            </Button>
                                                            {!readOnly && can('inventory.requests.cancel') && ['Pending', 'Approved', 'Pending Verification', 'For Correction', 'Under Review', 'Ready for Pickup', 'Pre-Requested', 'Stock Restocked'].includes(request.status) && (
                                                                <Button
                                                                    variant="secondary"
                                                                    type="button"
                                                                    aria-label={`Cancel request ${request.ris_number || `#${request.id}`}`}
                                                                    disabled={busy === request.id}
                                                                    onClick={() => cancel(request)}
                                                                    size="sm"
                                                                    className="inline-flex items-center justify-center gap-1.5"
                                                                >
                                                                    <X size={14} />Cancel
                                                                </Button>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        <TablePagination
                            currentPage={safePage}
                            totalPages={lastPage}
                            totalRecords={filtered.length}
                            from={from}
                            to={to}
                            onPageChange={setCurrentPage}
                            recordLabel="records"
                        />
                    </div>
                </DashboardContent>
                </>}
            </DashboardLayout>

            {/* Request Creation / Editing Modal */}
            {!readOnly && (canCreateRequest || canUpdateRequest) && <RequestFormModal
                show={formOpen}
                initialItemId={initialItemId}
                initialMode={initialMode}
                request={editingRequest}
                items={items}
                preRequestableItems={preRequestableItems}
                divisions={divisions}
                defaultRecipient={auth.user.name}
                defaultApprovedBy={defaultApprovedBy}
                defaultApprovedByDesignation={defaultApprovedByDesignation}
                defaultIssuedBy={defaultIssuedBy}
                defaultIssuedByDesignation={defaultIssuedByDesignation}
                onClose={closeForm}
                onSaved={(message) => notify({ type: 'success', message })}
            />}

            {/* Request Details Modal */}
            <RequestDetailsModal
                show={!!detailsRequest}
                request={detailsRequest}
                defaultIssuedBy={defaultIssuedBy}
                defaultIssuedByDesignation={defaultIssuedByDesignation}
                onClose={() => setDetailsRequest(null)}
                readOnly={readOnly}
                busy={busy === detailsRequest?.id}
                onEdit={(request) => { setDetailsRequest(null); openEdit(request); }}
                onCancel={cancel}
                onOpenRis={(req) => {
                    setDetailsRequest(null);
                    openRis(req);
                }}
            />

            {/* RIS Preview & Print Modal */}
            <RisPreviewModal
                show={!!preview}
                issuance={preview}
                onClose={() => {
                    setPreview(null);
                    setPreviewRequestId(null);
                }}
                downloadUrl={previewRequestId ? route('inventory.requests.ris-pdf', previewRequestId) : undefined}
                institutionName={pageProps.systemSettings?.entity_name || 'University of Camarines Norte'}
                responsibilityCenterCode={pageProps.system?.settings?.institution_responsibility_center_code || ''}
                defaultApprovedBy={defaultApprovedBy}
                defaultApprovedByDesignation={defaultApprovedByDesignation}
                defaultIssuedBy={defaultIssuedBy}
                defaultIssuedByDesignation={defaultIssuedByDesignation}
                printDefaults={pageProps.systemSettings?.print_defaults}
            />
            <ConfirmDialog
                show={Boolean(cancelTarget)}
                title="Cancel Supply Request"
                message={cancelTarget ? `Are you sure you want to cancel supply request #${cancelTarget.id}?` : ''}
                confirmLabel="Cancel Request"
                variant="danger"
                loading={Boolean(cancelTarget && busy === cancelTarget.id)}
                onConfirm={confirmCancel}
                onClose={() => setCancelTarget(null)}
            />
        </>
    );
}
