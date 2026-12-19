export interface DashboardSummary {
    total_inventory?: number;
    total_received?: number;
    received_this_month?: number;
    movements_this_month?: number;
    total_inventory_value: number;
    available_items: number;
    issued_this_month: number;
    critical_stock: number;
    low_stock?: number;
    out_of_stock?: number;
    unserviceable: number;
}

export interface DashboardStats {
    totalInventoryValue?: string;
    totalRisIssued?: number;
    itemsIssuedMtd?: number;
    unserviceable?: number;
    criticalAlerts?: number;
    activeInventoryItems?: number;
}

export interface MovementPoint {
    label: string;
    starting: number;
    stockIn: number;
    risIssued: number;
}

export interface MovementSummary {
    received: number;
    issued: number;
    starting_balance: number;
    ending_balance: number;
}

export interface RecentReceiving {
    id: number;
    item_name: string;
    quantity: number;
    unit: string;
    supplier: string;
    received_at: string;
    received_at_formatted?: string;
    received_by?: string;
}

export interface CentralReceivingRecord {
    id: number;
    item_name: string;
    stock_no: string;
    quantity: number;
    unit: string;
    date_received?: string | null;
    date_received_formatted: string;
    recorded_at?: string | null;
    recorded_at_formatted: string;
    recorded_by: string;
}

export interface CentralReceivingSummary {
    period_label: string;
    total_quantity: number;
    quantities_by_unit: Array<{ unit: string; quantity: number }>;
    record_count: number;
    item_types: number;
    latest_recorded_at?: string | null;
    recent_records: CentralReceivingRecord[];
}

export interface RecentIssuance {
    id: number;
    ris_number: string;
    item_name?: string;
    recipient: string;
    department?: string;
    total_items: number;
    unit?: string;
    issued_at: string;
    issued_at_formatted?: string;
    issued_by?: string;
    status?: string;
}

export interface CriticalStockItem {
    id?: number;
    item_id?: number;
    name: string;
    sku: string;
    current: number;
    min: number;
    unit: string;
    priority: string;
    status?: string;
}

export interface RfidSummary {
    tagged: number;
    untagged: number;
    total: number;
    percentage: number;
}

export interface SupplierSummary {
    active: number;
    pending: number;
    blacklisted: number;
    total: number;
}

export interface ComplianceSummary {
    reports_this_month: number;
    latest_report?: {
        id: number;
        title: string;
        type: string;
        reference: string;
        date: string;
        created_by: string;
    } | null;
}

export interface DashboardActivityActor {
    id?: number | null;
    name: string;
    role?: string;
}

export interface DashboardActivity {
    id: number | string;
    event_key?: string;
    title: string;
    summary?: string | null;
    reference?: string | null;
    module: string;
    occurred_at?: string;
    time?: string;
    timestamp?: string;
    actor?: DashboardActivityActor | null;
    group_id?: string | null;
    context?: Record<string, unknown>;

    // Backward compatibility fields for legacy components
    user?: string;
    role?: string;
    action?: string;
    details?: string | null;
    status?: string;
    badge?: string;
}

export type RecentActivity = DashboardActivity;

export interface DashboardFilters {
    chartFilter?: string;
    customStartDate?: string;
    customEndDate?: string;
}

export interface DashboardPageProps {
    inventoryScope?: 'coordinator';
    coordinatorName?: string;
    requestSummary?: Record<string, number>;
    recentRequests?: CoordinatorRequest[];
    centralReceivingSummary?: CentralReceivingSummary;
    auth: {
        user: {
            id: number;
            name: string;
            email: string;
            role?: string;
            roles?: string[];
            is_active?: boolean;
        };
        permissions?: string[];
        capabilities?: Record<string, any>;
        is_system_admin?: boolean;
    };
    summary?: DashboardSummary;
    stats?: DashboardStats;
    movement?: MovementPoint[];
    movementSummary?: MovementSummary;
    chartData?: {
        monthly: MovementPoint[];
        yearly: MovementPoint[];
        custom?: MovementPoint[];
    };
    recentReceiving?: RecentReceiving[];
    recentIssuance?: RecentIssuance[];
    criticalStock?: CriticalStockItem[];
    lowStockAlerts?: CriticalStockItem[];
    rfidSummary?: RfidSummary;
    showRfidAlert?: boolean;
    supplierSummary?: SupplierSummary;
    complianceSummary?: ComplianceSummary;
    recentActivity?: RecentActivity[];
    auditLogs?: RecentActivity[];
    filters?: DashboardFilters;
    roles?: Array<{ value: string; label: string }>;
}

export interface CoordinatorRequest {
    id: number;
    reference: string;
    status: 'Pending' | 'Approved' | 'Issued' | 'Rejected' | 'Cancelled';
    date: string;
    items: string;
}
