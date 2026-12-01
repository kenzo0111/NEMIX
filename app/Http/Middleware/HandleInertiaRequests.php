<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $isSystemAdmin = (bool) ($user && method_exists($user, 'isSystemAdmin') ? $user->isSystemAdmin() : false);

        if ($user) {
            $user->loadMissing('roles');
            $primaryRole = $isSystemAdmin
                ? 'System Admin'
                : ($user->roles->first()?->name ?? (is_string($user->role ?? null) ? $user->role : 'Supply Officer'));
            $userArray = [
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username ?? \Illuminate\Support\Str::before($user->email, '@'),
                'email' => $user->email,
                'email_verified_at' => $user->email_verified_at,
                'is_active' => (bool) $user->is_active,
                'is_demo_account' => (bool) $user->is_demo_account,
                'role' => $primaryRole,
                'primary_role' => $primaryRole,
                'roles' => $user->getRoleNames()->toArray(),
                'department' => $user->department,
                'designation' => $user->designation,
                'created_at' => $user->created_at?->toIso8601String(),
                'created_at_formatted' => $user->created_at?->format('F d, Y'),
            ];

            $effectivePermissions = \App\Services\AccessControl\PermissionResolver::resolveEffectivePermissions($user);

            $hasPerm = function (string $routeName, bool $default = false) use ($isSystemAdmin, $user, $effectivePermissions) {
                if ($isSystemAdmin) {
                    return true;
                }
                if (in_array('route:' . $routeName, $effectivePermissions, true) || in_array($routeName, $effectivePermissions, true)) {
                    return true;
                }
                if (\App\Services\AccessControl\PermissionResolver::hasPermission($user, $routeName)) {
                    return true;
                }
                return $default;
            };

            // Non-admin operational staff fallback if no route permissions seeded yet
            $hasAnyConfiguredPerms = count($effectivePermissions) > 0;
            $defaultForStaff = ! $hasAnyConfiguredPerms;

            $capabilities = [
                'dashboard' => true,
                'requiresSupportingDocument' => $user->requiresSupportingDocument(),
                'coordinatorInventory' => $user->usesCoordinatorInventory(),
                'requests' => ! $isSystemAdmin && $hasPerm('inventory.requests.index', false),
                'inventory' => [
                    'view' => ! $isSystemAdmin && $hasPerm('inventory.index', $defaultForStaff),
                    'receiving' => ! $isSystemAdmin && $hasPerm('inventory.receiving', $defaultForStaff),
                    'issuance' => ! $isSystemAdmin && ($hasPerm('inventory.issuance', $defaultForStaff)
                        || $hasPerm('inventory.requests.approve')
                        || $hasPerm('inventory.requests.reject')
                        || $hasPerm('inventory.requests.release')
                        || $hasPerm('inventory.requests.verify-document')),
                    'requests' => ! $isSystemAdmin && $hasPerm('inventory.requests.index', false),
                ],
                'rfid' => [
                    'view' => ! $isSystemAdmin && $hasPerm('rfid-scanner.index', $defaultForStaff),
                ],
                'suppliers' => [
                    'view' => ! $isSystemAdmin && $hasPerm('suppliers.index', $defaultForStaff),
                ],
                'compliance' => [
                    'reports' => ! $isSystemAdmin && $hasPerm('compliance.reports', $defaultForStaff),
                    'analytics' => ! $isSystemAdmin && $hasPerm('compliance.analytics', $defaultForStaff),
                ],
                'audit' => [
                    'login' => $hasPerm('audit-logs.login-trails', false),
                    'transactions' => $hasPerm('audit-logs.transaction-trails', false),
                ],
                'accessControl' => [
                    'roles' => $isSystemAdmin || $hasPerm('access-control.role-permission', false),
                    'staff' => $isSystemAdmin || $hasPerm('access-control.staffs', false),
                ],
                'systemSettings' => $isSystemAdmin || $hasPerm('system.settings.index', false),
            ];
            if ($user->usesCoordinatorInventory()) {
                $capabilities['inventory'] = ['view' => false, 'receiving' => false, 'issuance' => false, 'requests' => $capabilities['requests']];
                $capabilities['rfid'] = ['view' => false];
                $capabilities['suppliers'] = ['view' => false];
                $capabilities['compliance'] = ['reports' => false, 'analytics' => false];
                $capabilities['audit']['transactions'] = false;
            }
        } else {
            $userArray = null;
            $capabilities = null;
            $effectivePermissions = [];
        }

        $sysConfig = \App\Models\SystemConfiguration::current();
        $sysConfig->loadMissing('changedBy');

        $publicSettings = [];
        try {
            if (\Illuminate\Support\Facades\Schema::hasTable('system_settings')) {
                $publicSettings = \App\Models\SystemSetting::getPublicSettings();
            }
        } catch (\Throwable $e) {
            // Fallback gracefully if table not yet migrated
        }

        $publicBranding = [
            'institutionName' => $publicSettings['institution_name'] ?? 'University of Camarines Norte',
            'acronym' => $publicSettings['institution_acronym'] ?? 'UCN',
            'officeName' => $publicSettings['institution_custodial_office'] ?? 'Supply & Property Management Office (SPMO)',
            'logoUrl' => $publicSettings['institution_logo_path'] ?? '/images/ucnlogo.png',
        ];

        $issuanceSignatories = [];
        try {
            $issuanceSignatories = app(\App\Services\SystemSettingsService::class)->getIssuanceSignatories();
        } catch (\Throwable $e) {
            // Fallback gracefully
        }

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $userArray,
                'roles' => $user ? $user->getRoleNames()->values()->all() : [],
                'permissions' => $effectivePermissions,
                'is_system_admin' => $isSystemAdmin,
                'capabilities' => $capabilities,
            ],
            'demoAccountNotice' => (bool) $request->session()->get('show_demo_account_notice', false),
            'branding' => $publicBranding,
            'systemSettings' => [
                'entity_name' => $publicSettings['entity_name'] ?? 'University of Camarines Norte',
                'default_fund_cluster' => $publicSettings['default_fund_cluster'] ?? '01 - Regular Agency Fund',
                'approved_by_name' => $issuanceSignatories['approved_by_name'] ?? ($publicSettings['approved_by_name'] ?? 'ARSENIO GEM A. GARCILLANOSA'),
                'approved_by_position' => $issuanceSignatories['approved_by_designation'] ?? ($publicSettings['approved_by_position'] ?? 'SUPPLY OFFICER III/ADMIN OFFICER V'),
                'approved_by_designation' => $issuanceSignatories['approved_by_designation'] ?? ($publicSettings['approved_by_designation'] ?? 'SUPPLY OFFICER III/ADMIN OFFICER V'),
                'issued_by_name' => $issuanceSignatories['issued_by_name'] ?? ($publicSettings['issued_by_name'] ?? 'Supply Custodian / Storekeeper'),
                'issued_by_position' => $issuanceSignatories['issued_by_position'] ?? ($publicSettings['issued_by_position'] ?? 'Administrative Aide VI / Storekeeper'),
                'issued_by_designation' => $issuanceSignatories['issued_by_designation'] ?? ($publicSettings['issued_by_designation'] ?? 'Administrative Aide VI / Storekeeper'),
                'print_defaults' => \App\Support\PrintLayoutConfig::systemDefaults(),
            ],
            'system' => $user ? [
                'mode' => $sysConfig->active_mode,
                'previous_mode' => $sysConfig->previous_mode,
                'env' => $sysConfig->environment,
                'status' => $sysConfig->status,
                'server_node' => $sysConfig->server_node,
                'ping_ms' => $sysConfig->ping_ms,
                'security_status' => $sysConfig->security_status,
                'changed_by' => $sysConfig->changedBy?->name ?? ($sysConfig->changed_by_user_id ? 'Administrator' : 'System Administrator'),
                'changed_at' => $sysConfig->changed_at ? $sysConfig->changed_at->diffForHumans() : 'Initial System Setup',
                'changed_at_iso' => $sysConfig->changed_at ? $sysConfig->changed_at->toIso8601String() : null,
                'change_reason' => $sysConfig->change_reason,
                'version' => 'v2.4.0-Enterprise',
                'settings' => $publicSettings,
            ] : null,
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'warning' => fn () => $request->session()->get('warning'),
                'status' => fn () => $request->session()->get('status'),
            ],
        ];
    }
}

