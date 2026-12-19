<?php

namespace App\Services;

use Carbon\Carbon;
use Carbon\CarbonPeriod;
use Illuminate\Support\Facades\DB;

class DashboardService
{
    public function __construct(
        protected ?ActivityPresentationService $activityPresentationService = null
    ) {
        $this->activityPresentationService = $this->activityPresentationService ?? app(ActivityPresentationService::class);
    }

    /**
     * Get authoritative inventory summary statistics.
     */
    public function getSummaryStats(): array
    {
        $totalInventoryValue = class_exists(\Modules\Inventory\Services\InventoryValuationService::class)
            ? app(\Modules\Inventory\Services\InventoryValuationService::class)->getCurrentInventoryValue()
            : 0.0;

        $activeInventoryItems = class_exists(\Modules\Inventory\Models\Item::class)
            ? (int) \Modules\Inventory\Models\Item::where('stock', '>', 0)->count()
            : 0;

        $totalItemsCount = class_exists(\Modules\Inventory\Models\Item::class)
            ? (int) \Modules\Inventory\Models\Item::count()
            : 0;

        $manilaNow = now('Asia/Manila');
        $monthStart = $manilaNow->copy()->startOfMonth()->toDateString();
        $monthEnd = $manilaNow->copy()->endOfMonth()->toDateString();

        $itemsIssuedMtd = class_exists(\Modules\Inventory\Models\Issuance::class)
            ? (int) \Modules\Inventory\Models\Issuance::whereBetween('date_issued', [$monthStart, $monthEnd])
                ->sum('quantity')
            : 0;

        $totalRisIssuedCount = class_exists(\Modules\Inventory\Models\Issuance::class)
            ? (int) DB::table(DB::raw('(select distinct recipient, date_issued, status, issued_by, created_at from issuances where deleted_at is null) as distinct_issuances'))->count()
            : 0;

        $criticalCutoff = \Modules\Inventory\Services\InventoryPolicy::criticalThreshold();
        $lowCutoff = \Modules\Inventory\Services\InventoryPolicy::lowThreshold();

        $criticalAlertsCount = class_exists(\Modules\Inventory\Models\Item::class)
            ? (int) \Modules\Inventory\Models\Item::where('stock', '>', 0)
                ->where('stock', '<=', $criticalCutoff)->count()
            : 0;

        $lowStockCount = class_exists(\Modules\Inventory\Models\Item::class)
            ? (int) \Modules\Inventory\Models\Item::where('stock', '>', $criticalCutoff)
                ->where('stock', '<=', $lowCutoff)->count()
            : 0;

        $unserviceableCount = class_exists(\Modules\Inventory\Models\Item::class)
            ? (int) \Modules\Inventory\Models\Item::where('status', 'Out of Stock')
                ->orWhere('stock', '<=', 0)
                ->count()
            : 0;

        return [
            'summary' => [
                'total_inventory_value' => $totalInventoryValue,
                'available_items' => $activeInventoryItems,
                'issued_this_month' => $itemsIssuedMtd,
                'critical_stock' => $criticalAlertsCount,
                'low_stock' => $lowStockCount,
                'out_of_stock' => $unserviceableCount,
                'unserviceable' => $unserviceableCount,
            ],
            // Preserved for backward compatibility with existing tests and modules
            'stats' => [
                'totalInventoryValue' => '₱' . number_format($totalInventoryValue, 2),
                'totalRisIssued' => $totalRisIssuedCount,
                'itemsIssuedMtd' => $itemsIssuedMtd,
                'unserviceable' => $unserviceableCount,
                'criticalAlerts' => $criticalAlertsCount,
                'activeInventoryItems' => $totalItemsCount,
            ],
        ];
    }

    /**
     * Get inventory movement trends (Monthly, Yearly, and Custom).
     */
    public function getInventoryMovement(?string $chartFilter = 'monthly', ?string $startDate = null, ?string $endDate = null): array
    {
        $chartData = [
            'monthly' => [],
            'yearly' => [],
            'custom' => [],
        ];

        $currentTotalStock = class_exists(\Modules\Inventory\Models\Item::class)
            ? (int) \Modules\Inventory\Models\Item::sum('stock')
            : 0;

        if (class_exists(\Modules\Inventory\Models\Receiving::class) && class_exists(\Modules\Inventory\Models\Issuance::class)) {
            // Load compact daily aggregates in 2 queries total (database-agnostic across SQLite/MySQL)
            $receivingsByDate = \Modules\Inventory\Models\Receiving::query()
                ->selectRaw('date_received as dt, SUM(quantity) as total')
                ->groupBy('date_received')
                ->get()
                ->mapWithKeys(fn ($row) => [Carbon::parse($row->dt)->toDateString() => (int) $row->total])
                ->all();

            $issuancesByDate = \Modules\Inventory\Models\Issuance::query()
                ->selectRaw('date_issued as dt, SUM(quantity) as total')
                ->groupBy('date_issued')
                ->get()
                ->mapWithKeys(fn ($row) => [Carbon::parse($row->dt)->toDateString() => (int) $row->total])
                ->all();

            $sumBetween = static function (array $map, string $start, string $end): int {
                $sum = 0;
                foreach ($map as $date => $qty) {
                    if ($date >= $start && $date <= $end) {
                        $sum += $qty;
                    }
                }
                return $sum;
            };

            $sumSince = static function (array $map, string $start): int {
                $sum = 0;
                foreach ($map as $date => $qty) {
                    if ($date >= $start) {
                        $sum += $qty;
                    }
                }
                return $sum;
            };

            // Monthly view: last 6 months
            for ($i = 5; $i >= 0; $i--) {
                $monthDate = now()->subMonths($i);
                $startStr = $monthDate->copy()->startOfMonth()->toDateString();
                $endStr = $monthDate->copy()->endOfMonth()->toDateString();

                $stockIn = $sumBetween($receivingsByDate, $startStr, $endStr);
                $risIssued = $sumBetween($issuancesByDate, $startStr, $endStr);
                $starting = max(0, $currentTotalStock - $sumSince($receivingsByDate, $startStr) + $sumSince($issuancesByDate, $startStr));

                $chartData['monthly'][] = [
                    'label' => $monthDate->format('M Y'),
                    'starting' => $starting,
                    'stockIn' => $stockIn,
                    'risIssued' => $risIssued,
                ];
            }

            // Yearly view: last 5 years
            for ($i = 4; $i >= 0; $i--) {
                $yearDate = now()->subYears($i);
                $startStr = $yearDate->copy()->startOfYear()->toDateString();
                $endStr = $yearDate->copy()->endOfYear()->toDateString();

                $stockIn = $sumBetween($receivingsByDate, $startStr, $endStr);
                $risIssued = $sumBetween($issuancesByDate, $startStr, $endStr);
                $starting = max(0, $currentTotalStock - $sumSince($receivingsByDate, $startStr) + $sumSince($issuancesByDate, $startStr));

                $chartData['yearly'][] = [
                    'label' => (string) $yearDate->year,
                    'starting' => $starting,
                    'stockIn' => $stockIn,
                    'risIssued' => $risIssued,
                ];
            }

            // Custom date range view
            if ($startDate && $endDate) {
                $start = Carbon::parse($startDate);
                $end = Carbon::parse($endDate);
                $daysDiff = $start->diffInDays($end);

                if ($daysDiff <= 31) {
                    $period = CarbonPeriod::create($start, '1 day', $end);
                    foreach ($period as $dt) {
                        $dayStr = $dt->toDateString();
                        $stockIn = $receivingsByDate[$dayStr] ?? 0;
                        $risIssued = $issuancesByDate[$dayStr] ?? 0;
                        $starting = max(0, $currentTotalStock - $sumSince($receivingsByDate, $dayStr) + $sumSince($issuancesByDate, $dayStr));

                        $chartData['custom'][] = [
                            'label' => $dt->format('M d'),
                            'starting' => $starting,
                            'stockIn' => $stockIn,
                            'risIssued' => $risIssued,
                        ];
                    }
                } else {
                    $period = CarbonPeriod::create($start->copy()->startOfMonth(), '1 month', $end->copy()->endOfMonth());
                    foreach ($period as $dt) {
                        $startStr = $dt->copy()->startOfMonth()->toDateString();
                        $endStr = $dt->copy()->endOfMonth()->toDateString();
                        $stockIn = $sumBetween($receivingsByDate, $startStr, $endStr);
                        $risIssued = $sumBetween($issuancesByDate, $startStr, $endStr);
                        $starting = max(0, $currentTotalStock - $sumSince($receivingsByDate, $startStr) + $sumSince($issuancesByDate, $startStr));

                        $chartData['custom'][] = [
                            'label' => $dt->format('M Y'),
                            'starting' => $starting,
                            'stockIn' => $stockIn,
                            'risIssued' => $risIssued,
                        ];
                    }
                }
            } else {
                $chartData['custom'] = $chartData['monthly'];
            }
        }

        $activeSet = $chartData[$chartFilter] ?? $chartData['monthly'];
        $totalReceived = collect($activeSet)->sum('stockIn');
        $totalIssued = collect($activeSet)->sum('risIssued');
        $startingBalance = !empty($activeSet) ? ($activeSet[0]['starting'] ?? 0) : 0;

        return [
            'chartData' => $chartData,
            'movement' => $activeSet,
            'movementSummary' => [
                'received' => $totalReceived,
                'issued' => $totalIssued,
                'starting_balance' => $startingBalance,
                'ending_balance' => $currentTotalStock,
            ],
            'chartLabels' => collect($activeSet)->pluck('label')->all(),
            'stockInData' => collect($activeSet)->pluck('stockIn')->all(),
            'risIssuedData' => collect($activeSet)->pluck('risIssued')->all(),
        ];
    }

    /**
     * Get recent stock receiving records (latest 5).
     */
    public function getRecentReceivings(int $limit = 5): array
    {
        if (!class_exists(\Modules\Inventory\Models\Receiving::class)) {
            return [];
        }

        return \Modules\Inventory\Models\Receiving::with(['item', 'supplier', 'creator'])
            ->latest('date_received')
            ->latest('id')
            ->take($limit)
            ->get()
            ->map(function ($r) {
                $receivedDate = $r->date_received;
                $recordedAt = $r->created_at;
                return [
                    'id' => $r->id,
                    'item_name' => $r->item?->name ?? 'Inventory Stock',
                    'quantity' => (int) $r->quantity,
                    'unit' => $r->item?->unit_of_issue ?? 'Units',
                    'supplier' => $r->supplier?->name ?? 'Unassigned Supplier',
                    'received_at' => $receivedDate
                        ? $receivedDate->format('M d, Y')
                        : ($recordedAt ? $recordedAt->timezone('Asia/Manila')->diffForHumans() : 'Recently'),
                    'received_at_formatted' => $recordedAt
                        ? $recordedAt->timezone('Asia/Manila')->format('M d, Y • h:i A')
                        : ($receivedDate ? $receivedDate->format('M d, Y') : ''),
                    'received_by' => $r->creator?->name ?? 'Property Staff',
                ];
            })
            ->all();
    }

    /**
     * Summarize central-office receiving records for Supply Coordinators.
     */
    public function getCentralReceivingSummary(int $limit = 6): array
    {
        $period = now('Asia/Manila');
        $emptySummary = [
            'period_label' => $period->format('F Y'),
            'total_quantity' => 0,
            'quantities_by_unit' => [],
            'record_count' => 0,
            'item_types' => 0,
            'latest_recorded_at' => null,
            'recent_records' => [],
        ];

        if (! class_exists(\Modules\Inventory\Models\Receiving::class)) {
            return $emptySummary;
        }

        $monthStart = $period->copy()->startOfMonth()->toDateString();
        $monthEnd = $period->copy()->endOfMonth()->toDateString();
        $monthly = \Modules\Inventory\Models\Receiving::query()
            ->whereBetween('date_received', [$monthStart, $monthEnd]);

        $quantitiesByUnit = (clone $monthly)
            ->leftJoin('items', 'items.id', '=', 'receivings.item_id')
            ->selectRaw("LOWER(COALESCE(NULLIF(TRIM(items.unit_of_issue), ''), 'units')) as unit, SUM(receivings.quantity) as quantity")
            ->groupBy('unit')
            ->orderBy('unit')
            ->get()
            ->map(fn ($row) => ['unit' => $row->unit, 'quantity' => (int) $row->quantity])
            ->all();

        $recent = (clone $monthly)
            ->select(['id', 'item_id', 'supplier_stock_no', 'quantity', 'date_received', 'created_at', 'created_by'])
            ->with([
                'item' => fn ($query) => $query->withTrashed()->select(['id', 'name', 'sku', 'unit_of_issue']),
                'creator:id,name',
            ])
            ->latest('created_at')
            ->latest('id')
            ->take($limit)
            ->get();

        return [
            'period_label' => $period->format('F Y'),
            'total_quantity' => (int) (clone $monthly)->sum('quantity'),
            'quantities_by_unit' => $quantitiesByUnit,
            'record_count' => (int) (clone $monthly)->count(),
            'item_types' => (int) (clone $monthly)->distinct()->count('item_id'),
            'latest_recorded_at' => $recent->first()?->created_at
                ?->timezone('Asia/Manila')->format('M d, Y • h:i A'),
            'recent_records' => $recent->map(function ($receiving) {
                return [
                    'id' => $receiving->id,
                    'item_name' => $receiving->item?->name ?? 'Archived supply item',
                    'stock_no' => trim((string) $receiving->getRawOriginal('supplier_stock_no'))
                        ?: ($receiving->item?->sku ?? '—'),
                    'quantity' => (int) $receiving->quantity,
                    'unit' => trim($receiving->item?->unit_of_issue ?? '') ?: 'Units',
                    'date_received' => $receiving->date_received?->toDateString(),
                    'date_received_formatted' => $receiving->date_received?->format('M d, Y') ?? '',
                    'recorded_at' => $receiving->created_at?->toIso8601String(),
                    'recorded_at_formatted' => $receiving->created_at
                        ?->timezone('Asia/Manila')->format('M d, Y • h:i A') ?? '',
                    'recorded_by' => $receiving->creator?->name ?? 'Not recorded',
                ];
            })->values()->all(),
        ];
    }

    /**
     * Get recent stock issuance records (latest 5).
     */
    public function getRecentIssuances(int $limit = 5): array
    {
        if (!class_exists(\Modules\Inventory\Models\Issuance::class)) {
            return [];
        }

        return \Modules\Inventory\Models\Issuance::with(['item', 'issuer'])
            ->latest('date_issued')
            ->latest('id')
            ->take($limit)
            ->get()
            ->map(function ($i) {
                $issuedDate = $i->date_issued;
                $recordedAt = $i->created_at;
                return [
                    'id' => $i->id,
                    'ris_number' => $i->ris_number ?: ('RIS-' . str_pad((string)$i->id, 5, '0', STR_PAD_LEFT)),
                    'item_name' => $i->item?->name ?? 'Assorted Supplies',
                    'recipient' => $i->recipient ?: 'Department Staff',
                    'department' => $i->department ?: 'Academic / Admin Unit',
                    'total_items' => (int) ($i->quantity ?? 0),
                    'unit' => $i->item?->unit_of_issue ?? 'Units',
                    'issued_at' => $issuedDate
                        ? $issuedDate->format('M d, Y')
                        : ($recordedAt ? $recordedAt->timezone('Asia/Manila')->diffForHumans() : 'Recently'),
                    'issued_at_formatted' => $recordedAt
                        ? $recordedAt->timezone('Asia/Manila')->format('M d, Y • h:i A')
                        : ($issuedDate ? $issuedDate->format('M d, Y') : ''),
                    'issued_by' => $i->issuer?->name ?? 'Supply Officer',
                    'status' => $i->status ?: 'Issued',
                ];
            })
            ->all();
    }

    /**
     * Get top stock items requiring attention (Low or Critical stock, latest 5).
     */
    public function getCriticalStock(int $limit = 5): array
    {
        if (!class_exists(\Modules\Inventory\Models\Item::class)) {
            return [];
        }

        $lowStockThreshold = class_exists(\App\Models\SystemSetting::class)
            ? (int) \App\Models\SystemSetting::get('inventory.low_stock_threshold', 10)
            : 10;

        return \Modules\Inventory\Models\Item::where(function ($q) use ($lowStockThreshold) {
                $q->whereIn('status', ['Low Stock', 'Critical Stock'])
                    ->orWhere('status', 'Out of Stock')
                    ->orWhere('stock', '<=', $lowStockThreshold);
            })
            ->orderBy('stock', 'asc')
            ->take($limit)
            ->get()
            ->map(function ($item) use ($lowStockThreshold) {
                $criticalCutoff = \Modules\Inventory\Services\InventoryPolicy::criticalThreshold();
                $priority = $item->stock <= 0 ? 'Critical' : ($item->stock <= $criticalCutoff ? 'Critical' : 'Low');
                return [
                    'id' => $item->id,
                    'name' => $item->name,
                    'sku' => $item->sku ?? 'No SKU',
                    'current' => (int) $item->stock,
                    'min' => $lowStockThreshold,
                    'unit' => $item->unit_of_issue ?? 'Pcs',
                    'priority' => $priority,
                    'status' => $item->stock <= 0 ? 'Out of Stock' : ($priority === 'Critical' ? 'Critical' : 'Low Stock'),
                ];
            })
            ->all();
    }

    /**
     * Get authoritative RFID tagging coverage statistics.
     */
    public function getRfidSummary(): array
    {
        if (!class_exists(\Modules\Inventory\Models\Item::class)) {
            return [
                'tagged' => 0,
                'untagged' => 0,
                'total' => 0,
                'percentage' => 0,
            ];
        }

        $total = (int) \Modules\Inventory\Models\Item::count();
        $tagged = (int) \Modules\Inventory\Models\Item::whereNotNull('rfid_tag')
            ->where('rfid_tag', '!=', '')
            ->count();
        $untagged = max(0, $total - $tagged);
        $percentage = $total > 0 ? (int) round(($tagged / $total) * 100) : 0;

        return [
            'tagged' => $tagged,
            'untagged' => $untagged,
            'total' => $total,
            'percentage' => $percentage,
        ];
    }

    /**
     * Get high-level supplier compliance status summary.
     */
    public function getSupplierSummary(): array
    {
        if (!class_exists(\Modules\Suppliers\Models\Supplier::class)) {
            return [
                'active' => 0,
                'pending' => 0,
                'blacklisted' => 0,
                'total' => 0,
            ];
        }

        $active = (int) \Modules\Suppliers\Models\Supplier::where('status', 'active')->count();
        $pending = (int) \Modules\Suppliers\Models\Supplier::where('status', 'pending')->count();
        $blacklisted = (int) \Modules\Suppliers\Models\Supplier::where('status', 'blacklisted')->count();
        $total = (int) \Modules\Suppliers\Models\Supplier::count();

        return [
            'active' => $active,
            'pending' => $pending,
            'blacklisted' => $blacklisted,
            'total' => $total,
        ];
    }

    /**
     * Get high-level compliance & reporting summary.
     */
    public function getComplianceSummary(): array
    {
        if (!class_exists(\App\Models\ComplianceReport::class)) {
            return [
                'reports_this_month' => 0,
                'latest_report' => null,
            ];
        }

        $reportsThisMonth = (int) \App\Models\ComplianceReport::whereMonth('created_at', now()->month)
            ->whereYear('created_at', now()->year)
            ->count();

        $latest = \App\Models\ComplianceReport::with('creator')->latest()->first();

        return [
            'reports_this_month' => $reportsThisMonth,
            'latest_report' => $latest ? [
                'id' => $latest->id,
                'title' => $latest->title ?: ($latest->type . ' Report'),
                'type' => $latest->type ?: 'Compliance',
                'reference' => $latest->reference ?: ('REP-' . $latest->id),
                'date' => $latest->date ? $latest->date->format('M d, Y') : ($latest->created_at ? $latest->created_at->format('M d, Y') : ''),
                'created_by' => $latest->creator?->name ?? 'System',
            ] : null,
        ];
    }

    /**
     * Get recent business-meaningful audit activity (latest 8).
     */
    public function getRecentActivity($user = null, int $limit = 8): array
    {
        return $this->activityPresentationService->getRecentDashboardActivities($user, $limit);
    }
}
