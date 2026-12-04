<?php

namespace Tests\Feature\Admin;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Modules\AuditLogs\Models\TransactionTrail;
use Modules\Inventory\Models\Item;
use Modules\Suppliers\Models\Supplier;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class SystemAdminDashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_system_admin_roles_render_dedicated_system_dashboard_with_expected_props(): void
    {
        $inactiveUser = User::factory()->create(['is_active' => false]);

        $supplier = Supplier::create([
            'name' => 'Central Supply Corp',
            'tin' => '111-222-333-000',
            'address' => 'Daet, Camarines Norte',
            'reg_number' => 'REG-ADMIN-001',
            'category' => 'Office Supplies',
            'status' => 'active',
        ]);

        Item::create([
            'name' => 'Bond Paper A4',
            'sku' => 'PAP-A4-ADMIN',
            'supplier_id' => $supplier->id,
            'stock' => 2,
            'unit_cost' => 250.00,
            'status' => 'Low Stock',
            'unit_of_issue' => 'Ream',
        ]);

        TransactionTrail::create([
            'user_id' => $inactiveUser->id,
            'module' => 'System Settings',
            'action' => 'Updated System Policy',
            'resource_ref' => 'SYS-001',
            'details' => 'Policy updated',
            'status' => 'Success',
            'is_parent' => true,
        ]);

        foreach (['System Admin', 'System Administrator'] as $roleName) {
            $admin = User::factory()->create(['is_active' => true, 'email_verified_at' => now()]);
            $admin->assignRole(Role::firstOrCreate(['name' => $roleName, 'guard_name' => 'web']));

            $this->actingAs($admin)
                ->get(route('dashboard'))
                ->assertOk()
                ->assertInertia(fn (Assert $page) => $page
                    ->component('Admin/SystemDashboard')
                    ->has('adminOverview.totalUsers')
                    ->has('adminOverview.activeUsers')
                    ->where('adminOverview.databaseStatus', 'Connected')
                    ->has('adminOverview.emailStatus')
                    ->has('adminOverview.failedJobs')
                    ->has('adminOverview.storageFreeBytes')
                    ->has('adminOverview.systemMode')
                    ->has('adminOverview.backupStatus')
                    ->has('adminOverview.checkedAt')
                    ->has('supplyOverview.summary.total_inventory_value')
                    ->has('supplyOverview.summary.critical_stock')
                    ->has('supplyOverview.summary.unserviceable')
                    ->has('supplyOverview.stats.activeInventoryItems')
                    ->has('supplyOverview.criticalStock')
                    ->has('supplyOverview.recentReceiving')
                    ->has('supplyOverview.recentIssuance')
                    ->has('supplyOverview.requestSummary')
                    ->has('recentAdminActivity')
                );
        }
    }

    public function test_non_system_admin_users_render_standard_dashboard_instead_of_system_dashboard(): void
    {
        foreach (['Property Staff', 'Supply Coordinator'] as $roleName) {
            $user = User::factory()->create(['is_active' => true, 'email_verified_at' => now()]);
            $user->assignRole(Role::firstOrCreate(['name' => $roleName, 'guard_name' => 'web']));

            $this->actingAs($user)
                ->get(route('dashboard'))
                ->assertOk()
                ->assertInertia(fn (Assert $page) => $page
                    ->component('Dashboard')
                    ->missing('adminOverview')
                    ->missing('supplyOverview')
                );
        }
    }
}
