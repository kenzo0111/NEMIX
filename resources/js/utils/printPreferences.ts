/**
 * Centralized Print Paper Size & Paper Conservation Engine
 * Shared across all roles: System Admin, Supply Officer, Delivery Unit Coordinator, and Authorized Personnel.
 */

export type PaperSizeKey = 'a4' | 'letter' | 'folio' | 'legal' | 'a5';
export type MarginPreset = 'standard' | 'compact';
export type OrientationPreference = 'auto' | 'portrait' | 'landscape';

export interface PrintPreferences {
    paperSize: PaperSizeKey;
    marginPreset: MarginPreset;
    compactRows: boolean;
    orientation: OrientationPreference;
}

export interface SystemPrintDefaults {
    paper_size?: PaperSizeKey | string;
    margin_preset?: MarginPreset | string;
    compact_rows?: boolean;
}

export interface PaperSizeOption {
    key: PaperSizeKey;
    label: string;
    shortLabel: string;
    css: string;
    portraitMm: [number, number];
    landscapeMm: [number, number];
    halfSheet?: boolean;
}

export const PAPER_SIZE_OPTIONS: PaperSizeOption[] = [
    {
        key: 'a4',
        label: 'A4 (210 × 297 mm)',
        shortLabel: 'A4',
        css: 'A4',
        portraitMm: [210, 297],
        landscapeMm: [297, 210],
    },
    {
        key: 'letter',
        label: 'Short / Letter (8.5 × 11 in)',
        shortLabel: 'Short (Letter)',
        css: 'letter',
        portraitMm: [215.9, 279.4],
        landscapeMm: [279.4, 215.9],
    },
    {
        key: 'folio',
        label: 'Long / Folio (8.5 × 13 in)',
        shortLabel: 'Long (Folio)',
        css: '8.5in 13in',
        portraitMm: [215.9, 330.2],
        landscapeMm: [330.2, 215.9],
    },
    {
        key: 'legal',
        label: 'Legal (8.5 × 14 in)',
        shortLabel: 'Legal',
        css: 'legal',
        portraitMm: [215.9, 355.6],
        landscapeMm: [355.6, 215.9],
    },
    {
        key: 'a5',
        label: 'Half-Sheet / A5 (148 × 210 mm)',
        shortLabel: 'Half-Sheet (A5)',
        css: 'A5',
        portraitMm: [148, 210],
        landscapeMm: [210, 148],
        halfSheet: true,
    },
];

export const WIDE_FORM_TYPES = new Set(['RSMI', 'RPCI', 'AUDIT']);

const STORAGE_KEY = 'nemix_print_preferences_v1';

const VALID_PAPER_SIZES = new Set<string>(PAPER_SIZE_OPTIONS.map((o) => o.key));

export const normalizeFormType = (type?: string | null): string =>
    String(type || 'GENERIC')
        .trim()
        .toUpperCase()
        .replace(/[\s-]+/g, '_');

export const isWideFormType = (type?: string | null): boolean =>
    WIDE_FORM_TYPES.has(normalizeFormType(type));

export const getDefaultOrientationForForm = (type?: string | null): 'portrait' | 'landscape' =>
    isWideFormType(type) ? 'landscape' : 'portrait';

export const getSystemPrintDefaults = (raw?: SystemPrintDefaults | null): PrintPreferences => {
    const rawPaper = String(raw?.paper_size || 'a4').toLowerCase();
    const paperSize: PaperSizeKey = VALID_PAPER_SIZES.has(rawPaper) ? (rawPaper as PaperSizeKey) : 'a4';
    const marginPreset: MarginPreset = raw?.margin_preset === 'compact' ? 'compact' : 'standard';
    const compactRows = Boolean(raw?.compact_rows);

    return {
        paperSize,
        marginPreset,
        compactRows,
        orientation: 'auto',
    };
};

export const loadPrintPreferences = (systemDefaults?: SystemPrintDefaults | null): PrintPreferences => {
    const base = getSystemPrintDefaults(systemDefaults);
    if (typeof window === 'undefined') {
        return base;
    }

    try {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        if (!stored) return base;
        const parsed = JSON.parse(stored);
        return {
            paperSize: VALID_PAPER_SIZES.has(parsed?.paperSize) ? parsed.paperSize : base.paperSize,
            marginPreset: parsed?.marginPreset === 'compact' || parsed?.marginPreset === 'standard'
                ? parsed.marginPreset
                : base.marginPreset,
            compactRows: typeof parsed?.compactRows === 'boolean' ? parsed.compactRows : base.compactRows,
            orientation:
                parsed?.orientation === 'portrait' ||
                parsed?.orientation === 'landscape' ||
                parsed?.orientation === 'auto'
                    ? parsed.orientation
                    : 'auto',
        };
    } catch {
        return base;
    }
};

export const savePrintPreferences = (prefs: PrintPreferences): void => {
    if (typeof window === 'undefined') return;
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
        // Ignore storage quota or private-mode errors
    }
};

export interface ResolvedPrintConfig {
    paperSize: PaperSizeKey;
    orientation: 'portrait' | 'landscape';
    marginPreset: MarginPreset;
    marginCss: string;
    pageCssSize: string;
    compactRows: boolean;
    isHalfSheet: boolean;
}

export const resolveEffectivePrintConfig = (
    formType?: string | null,
    prefs?: Partial<PrintPreferences> | null,
): ResolvedPrintConfig => {
    const normalizedType = normalizeFormType(formType);
    const wide = isWideFormType(normalizedType);

    let paperSize: PaperSizeKey =
        prefs?.paperSize && VALID_PAPER_SIZES.has(prefs.paperSize) ? prefs.paperSize : 'a4';
    if (wide && paperSize === 'a5') {
        paperSize = 'a4';
    }

    const defaultOrientation = getDefaultOrientationForForm(normalizedType);
    const orientation: 'portrait' | 'landscape' =
        prefs?.orientation === 'portrait' || prefs?.orientation === 'landscape'
            ? prefs.orientation
            : defaultOrientation;

    const marginPreset: MarginPreset = prefs?.marginPreset === 'compact' ? 'compact' : 'standard';
    const marginCss = marginPreset === 'compact' ? '5mm' : '8mm';
    const compactRows = Boolean(prefs?.compactRows);
    const isHalfSheet = paperSize === 'a5';

    const spec = PAPER_SIZE_OPTIONS.find((o) => o.key === paperSize) || PAPER_SIZE_OPTIONS[0];
    const pageCssSize =
        paperSize === 'folio'
            ? orientation === 'landscape'
                ? '13in 8.5in'
                : '8.5in 13in'
            : `${spec.css} ${orientation}`;

    return {
        paperSize,
        orientation,
        marginPreset,
        marginCss,
        pageCssSize,
        compactRows,
        isHalfSheet,
    };
};

export const buildPrintQueryParams = (
    formType?: string | null,
    prefs?: Partial<PrintPreferences> | null,
): Record<string, string | number> => {
    const resolved = resolveEffectivePrintConfig(formType, prefs);
    return {
        paper_size: resolved.paperSize,
        orientation: prefs?.orientation || 'auto',
        margin_preset: resolved.marginPreset,
        compact_rows: resolved.compactRows ? 1 : 0,
    };
};

export const appendPrintParamsToUrl = (
    url: string,
    formType?: string | null,
    prefs?: Partial<PrintPreferences> | null,
): string => {
    const params = buildPrintQueryParams(formType, prefs);
    const separator = url.includes('?') ? '&' : '?';
    const query = new URLSearchParams(
        Object.entries(params).map(([k, v]) => [k, String(v)]),
    ).toString();
    return `${url}${separator}${query}`;
};

export const applyDynamicPrintStyle = (config: ResolvedPrintConfig): void => {
    const styleId = 'nemix-dynamic-print-style';
    let style = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!style) {
        style = document.createElement('style');
        style.id = styleId;
        style.setAttribute('media', 'print');
    }
    // Always move to the end of <head> so it overrides any component-scoped @page rules
    document.head.appendChild(style);
    style.textContent = `@page { size: ${config.pageCssSize} !important; margin: ${config.marginCss} !important; }`;
};

export const triggerManagedPrint = (
    bodyClass: 'printing-compliance' | 'printing-ris' | 'printing-audit',
    formType?: string | null,
    prefs?: Partial<PrintPreferences> | null,
    onAfterPrint?: () => void,
): void => {
    const config = resolveEffectivePrintConfig(formType, prefs);
    applyDynamicPrintStyle(config);

    const modifierClasses = [
        bodyClass,
        `print-paper-${config.paperSize}`,
        `print-margin-${config.marginPreset}`,
    ];
    if (config.compactRows) {
        modifierClasses.push('print-compact-rows');
    }
    if (config.isHalfSheet) {
        modifierClasses.push('print-half-sheet');
    }

    document.body.classList.add(...modifierClasses);

    let cleaned = false;
    const handleCleanup = () => {
        if (cleaned) return;
        cleaned = true;
        document.body.classList.remove(...modifierClasses);
        window.removeEventListener('afterprint', handleCleanup);
        if (onAfterPrint) {
            onAfterPrint();
        }
    };

    window.addEventListener('afterprint', handleCleanup);
    window.print();
    setTimeout(handleCleanup, 1500);
};
