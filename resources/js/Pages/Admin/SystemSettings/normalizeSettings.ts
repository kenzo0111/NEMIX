import { SettingItem, SystemSettings, RfidMode } from './types';

export const DEFAULT_SYSTEM_SETTINGS: SystemSettings = {
    // 1. Institution & Branding
    'institution.name': 'University of Camarines Norte',
    'institution.acronym': 'UCN',
    'institution.custodial_office': 'Supply & Property Management Office (SPMO)',
    'institution.campus_address': 'Daet, Camarines Norte',
    'institution.responsibility_center_code': '01-101-00',
    'institution.logo_path': '/images/ucn-crest.png',
    'institution.default_fund_cluster': '01 - Regular Agency Fund',

    // 2. Signatories
    'signatories.ris_approved_by_name': 'ARSENIO GEM A. GARCILLANOSA',
    'signatories.ris_approved_by_designation': 'SUPPLY OFFICER III / ADMIN OFFICER V',
    'signatories.ris_issued_by_name': 'Supply Custodian / Storekeeper',
    'signatories.ris_issued_by_designation': 'Administrative Aide VI / Storekeeper',
    'signatories.ris_oic_active': false,
    'signatories.ris_oic_prefix': 'OIC, ',

    'signatories.rsmi_certified_by_name': 'ARSENIO GEM A. GARCILLANOSA',
    'signatories.rsmi_posted_by_name': 'Accounting Representative / Bookkeeper',

    'signatories.rpci_accountable_officer_name': 'Arsenio Gem A. Garcillanosa',
    'signatories.rpci_accountable_officer_designation': 'Supply Custodian / Supply Officer III',
    'signatories.rpci_certified_by_name': '',
    'signatories.rpci_verified_by_name': '',
    'signatories.rpci_verified_by_position': 'COA Representative',


    // 2.5 MOR / Memorandum Receipt
    'signatories.mor_issued_by_name': 'ARSENIO GEM A. GARCILLANOSA',
    'signatories.mor_issued_by_designation': 'SUPPLY OFFICER III / PROPERTY CUSTODIAN',
    'compliance.mor_appendix_number': 'Appendix 59-A',

    // 3. Inventory & Stock Rules
    'inventory.low_stock_threshold': 10,
    'inventory.critical_stock_threshold': 3,
    'inventory.strict_stock_enforcement': true,
    'inventory.units_of_issue': [
        'piece',
        'box',
        'ream',
        'pack',
        'roll',
        'bottle',
        'gallon',
        'liter',
        'tube',
        'pad',
        'set',
    ],

    // 4. Document Sequences

    // 5. RFID & Storage
    'rfid.scan_debounce_ms': 1200,
    'rfid.active_mode': 'bin_association',

    // 6. Notifications & Mail
    'mail.low_stock_email_alerts': true,
    'mail.alert_recipient_email': '',

    // 7. Security & Operations
    'security.session_timeout_minutes': 30,

    // 8. Print & Paper Conservation Defaults
    'print.default_paper_size': 'a4',
    'print.default_margin_preset': 'standard',
    'print.compact_empty_rows': false,
};

/**
 * Normalizes backend grouped settings into a strongly-typed SystemSettings shape.
 */
export function normalizeSystemSettings(
    groupedSettings?: Record<string, SettingItem[]> | null
): SystemSettings {
    const normalized: SystemSettings = { ...DEFAULT_SYSTEM_SETTINGS };

    if (!groupedSettings || typeof groupedSettings !== 'object') {
        return normalized;
    }

    const flatValues: Record<string, unknown> = {};

    Object.values(groupedSettings).forEach((categoryItems) => {
        if (Array.isArray(categoryItems)) {
            categoryItems.forEach((item) => {
                if (item && item.key) {
                    flatValues[item.key] = item.value;
                }
            });
        }
    });

    // Helper to safely assign string
    const assignString = (key: keyof SystemSettings) => {
        if (typeof flatValues[key] === 'string') {
            (normalized[key] as string) = flatValues[key] as string;
        }
    };

    // Helper to safely assign number
    const assignNumber = (key: keyof SystemSettings, min: number, max: number) => {
        const val = Number(flatValues[key]);
        if (!isNaN(val) && val >= min && val <= max) {
            (normalized[key] as number) = Math.round(val);
        }
    };

    // Helper to safely assign boolean
    const assignBool = (key: keyof SystemSettings) => {
        if (key in flatValues) {
            const raw = flatValues[key];
            (normalized[key] as boolean) =
                raw === true || raw === 1 || raw === '1' || raw === 'true';
        }
    };

    // Institution
    assignString('institution.name');
    assignString('institution.acronym');
    assignString('institution.custodial_office');
    assignString('institution.campus_address');
    assignString('institution.responsibility_center_code');
    assignString('institution.logo_path');
    assignString('institution.default_fund_cluster');

    // Helper to safely assign optional numeric ID or null
    const assignNullableId = (key: keyof SystemSettings) => {
        if (key in flatValues) {
            const val = flatValues[key];
            if (val === null || val === undefined || val === '') {
                (normalized[key] as any) = null;
            } else {
                const num = Number(val);
                (normalized[key] as any) = !isNaN(num) && num > 0 ? num : null;
            }
        }
    };

    // Signatories
    assignString('signatories.ris_approved_by_name');
    assignString('signatories.ris_approved_by_designation');
    assignNullableId('signatories.ris_approved_by_id');
    assignString('signatories.ris_issued_by_name');
    assignString('signatories.ris_issued_by_designation');
    assignNullableId('signatories.ris_issued_by_id');
    assignBool('signatories.ris_oic_active');
    assignString('signatories.ris_oic_prefix');
    assignString('signatories.rsmi_certified_by_name');
    assignNullableId('signatories.rsmi_certified_by_id');
    assignString('signatories.rsmi_posted_by_name');
    assignNullableId('signatories.rsmi_posted_by_id');
    assignString('signatories.rpci_accountable_officer_name');
    assignString('signatories.rpci_accountable_officer_designation');
    assignNullableId('signatories.rpci_accountable_officer_id');
    assignString('signatories.rpci_certified_by_name');
    assignNullableId('signatories.rpci_certified_by_id');
    // Promote a legacy chair only when no canonical certifier is configured.
    // Retired controls must not be submitted as hidden settings on an unrelated save.
    const legacyChair = flatValues['signatories.rpci_committee_chair'];
    if (!normalized['signatories.rpci_certified_by_name'].trim() && typeof legacyChair === 'string' && legacyChair.trim()) {
        normalized['signatories.rpci_certified_by_name'] = legacyChair;
        const legacyId = Number(flatValues['signatories.rpci_committee_chair_id']);
        normalized['signatories.rpci_certified_by_id'] = Number.isInteger(legacyId) && legacyId > 0 ? legacyId : null;
    }

    assignString('signatories.rpci_verified_by_name');
    assignString('signatories.rpci_verified_by_position');
    assignNullableId('signatories.rpci_verified_by_id');

    // MOR Signatories
    assignString('signatories.mor_issued_by_name');
    assignString('signatories.mor_issued_by_designation');
    assignNullableId('signatories.mor_issued_by_id');
    assignString('compliance.mor_appendix_number');

    // Inventory
    assignNumber('inventory.low_stock_threshold', 1, 1000);
    assignNumber('inventory.critical_stock_threshold', 0, 1000);
    assignBool('inventory.strict_stock_enforcement');

    if (Array.isArray(flatValues['inventory.units_of_issue'])) {
        normalized['inventory.units_of_issue'] = flatValues[
            'inventory.units_of_issue'
        ] as string[];
    }

    // Numbering

    // RFID
    assignNumber('rfid.scan_debounce_ms', 300, 10000);
    if (
        flatValues['rfid.active_mode'] === 'bin_association' ||
        flatValues['rfid.active_mode'] === 'issuance_verification' ||
        flatValues['rfid.active_mode'] === 'rpci_stocktake'
    ) {
        normalized['rfid.active_mode'] = flatValues['rfid.active_mode'] as RfidMode;
    }

    // Mail
    assignBool('mail.low_stock_email_alerts');
    assignString('mail.alert_recipient_email');

    // Security
    assignNumber('security.session_timeout_minutes', 5, 480);

    // Print & Paper Conservation
    if (
        flatValues['print.default_paper_size'] === 'a4' ||
        flatValues['print.default_paper_size'] === 'letter' ||
        flatValues['print.default_paper_size'] === 'folio' ||
        flatValues['print.default_paper_size'] === 'legal' ||
        flatValues['print.default_paper_size'] === 'a5'
    ) {
        normalized['print.default_paper_size'] = flatValues['print.default_paper_size'];
    }
    if (
        flatValues['print.default_margin_preset'] === 'standard' ||
        flatValues['print.default_margin_preset'] === 'compact'
    ) {
        normalized['print.default_margin_preset'] = flatValues['print.default_margin_preset'];
    }
    assignBool('print.compact_empty_rows');

    return normalized;
}
