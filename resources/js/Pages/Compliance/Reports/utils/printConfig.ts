/**
 * Standard Print Configuration & Execution Engine for Official COA Compliance Forms
 */

import {
    PaperSizeKey,
    PrintPreferences,
    PAPER_SIZE_OPTIONS,
    resolveEffectivePrintConfig,
    applyDynamicPrintStyle,
    triggerManagedPrint,
} from '@/utils/printPreferences';

export interface CompliancePrintConfig {
    orientation: 'portrait' | 'landscape';
    paperSize: PaperSizeKey | 'A4';
    margin: string;
    pageCssSize?: string;
}

export interface CompliancePdfConfig {
    paper: PaperSizeKey;
    orientation: 'portrait' | 'landscape';
    marginMm: number;
    pageWidthMm: number;
    pageHeightMm: number;
    targetWidthMm: number;
    targetHeightMm: number;
}

export const REPORT_PDF_CONFIG: Record<string, CompliancePdfConfig> = {
    STOCK_CARD: {
        paper: 'a4',
        orientation: 'portrait',
        marginMm: 8,
        pageWidthMm: 210,
        pageHeightMm: 297,
        targetWidthMm: 194,
        targetHeightMm: 281,
    },
    RSMI: {
        paper: 'a4',
        orientation: 'landscape',
        marginMm: 8,
        pageWidthMm: 297,
        pageHeightMm: 210,
        targetWidthMm: 281,
        targetHeightMm: 194,
    },
    RPCI: {
        paper: 'a4',
        orientation: 'landscape',
        marginMm: 8,
        pageWidthMm: 297,
        pageHeightMm: 210,
        targetWidthMm: 281,
        targetHeightMm: 194,
    },
    MR: {
        paper: 'a4',
        orientation: 'portrait',
        marginMm: 8,
        pageWidthMm: 210,
        pageHeightMm: 297,
        targetWidthMm: 194,
        targetHeightMm: 281,
    },
    MOR: {
        paper: 'a4',
        orientation: 'portrait',
        marginMm: 8,
        pageWidthMm: 210,
        pageHeightMm: 297,
        targetWidthMm: 194,
        targetHeightMm: 281,
    },
};

export const getCompliancePdfConfig = (
    type?: string | null,
    prefs?: Partial<PrintPreferences> | null,
): CompliancePdfConfig => {
    const resolved = resolveEffectivePrintConfig(type, prefs);
    const spec = PAPER_SIZE_OPTIONS.find((o) => o.key === resolved.paperSize) || PAPER_SIZE_OPTIONS[0];
    const [pageWidthMm, pageHeightMm] =
        resolved.orientation === 'landscape' ? spec.landscapeMm : spec.portraitMm;
    const marginMm = resolved.marginPreset === 'compact' ? 5 : 8;

    return {
        paper: resolved.paperSize,
        orientation: resolved.orientation,
        marginMm,
        pageWidthMm,
        pageHeightMm,
        targetWidthMm: Math.round((pageWidthMm - marginMm * 2) * 10) / 10,
        targetHeightMm: Math.round((pageHeightMm - marginMm * 2) * 10) / 10,
    };
};

export const REPORT_PRINT_CONFIGS: Record<string, CompliancePrintConfig> = {
    STOCK_CARD: {
        orientation: 'portrait',
        paperSize: 'a4',
        margin: '8mm',
    },
    RSMI: {
        orientation: 'landscape',
        paperSize: 'a4',
        margin: '8mm',
    },
    RPCI: {
        orientation: 'landscape',
        paperSize: 'a4',
        margin: '8mm',
    },
    MR: {
        orientation: 'portrait',
        paperSize: 'a4',
        margin: '8mm',
    },
    MOR: {
        orientation: 'portrait',
        paperSize: 'a4',
        margin: '8mm',
    },
};

export const getCompliancePrintConfig = (
    type?: string | null,
    prefs?: Partial<PrintPreferences> | null,
): CompliancePrintConfig => {
    const resolved = resolveEffectivePrintConfig(type, prefs);
    return {
        orientation: resolved.orientation,
        paperSize: resolved.paperSize,
        margin: resolved.marginCss,
        pageCssSize: resolved.pageCssSize,
    };
};

export const applyCompliancePrintStyle = (config: CompliancePrintConfig): void => {
    const paperKey = String(config.paperSize || 'a4').toLowerCase() as PaperSizeKey;
    const resolved = resolveEffectivePrintConfig(undefined, {
        paperSize: paperKey,
        orientation: config.orientation,
        marginPreset: config.margin === '5mm' ? 'compact' : 'standard',
    });
    applyDynamicPrintStyle(resolved);
};

export const triggerCompliancePrint = (
    type?: string | null,
    onAfterPrint?: () => void,
    prefs?: Partial<PrintPreferences> | null,
): void => {
    triggerManagedPrint('printing-compliance', type, prefs, onAfterPrint);
};
