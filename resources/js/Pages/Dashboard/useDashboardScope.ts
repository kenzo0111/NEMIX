import { usePage } from '@inertiajs/react';

export function useDashboardScope() {
    const isCoordinator = usePage().props.inventoryScope === 'coordinator';
    return {
        isCoordinator,
        inventoryHref: route(isCoordinator ? 'coordinator.inventory.index' : 'inventory.index'),
        inventoryFilterHref: (params: { status?: string; search?: string } = {}) =>
            isCoordinator
                ? route('coordinator.inventory.index')
                : route('inventory.index', params),
        receivingHref: route(isCoordinator ? 'coordinator.inventory.index' : 'inventory.receiving'),
        issuanceHref: route(isCoordinator ? 'coordinator.inventory.index' : 'inventory.issuance'),
        analyticsHref: route(isCoordinator ? 'coordinator.inventory.index' : 'compliance.analytics'),
    };
}
