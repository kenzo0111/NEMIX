import React from 'react';
import { Printer, Minimize2 } from 'lucide-react';
import {
    PAPER_SIZE_OPTIONS,
    PaperSizeKey,
    MarginPreset,
    OrientationPreference,
    PrintPreferences,
    isWideFormType,
    savePrintPreferences,
} from '@/utils/printPreferences';

interface PrintSettingsBarProps {
    formType?: string | null;
    value: PrintPreferences;
    onChange: (next: PrintPreferences) => void;
    showCompactRows?: boolean;
    showOrientation?: boolean;
    compact?: boolean;
    className?: string;
}

export const PrintSettingsBar: React.FC<PrintSettingsBarProps> = ({
    formType,
    value,
    onChange,
    showCompactRows = true,
    showOrientation = false,
    compact = false,
    className = '',
}) => {
    const wideForm = isWideFormType(formType);
    const effectivePaperSize: PaperSizeKey = wideForm && value.paperSize === 'a5' ? 'a4' : value.paperSize;

    const update = (patch: Partial<PrintPreferences>) => {
        const next: PrintPreferences = { ...value, ...patch };
        savePrintPreferences(next);
        onChange(next);
    };

    return (
        <div
            className={`print:hidden compliance-print-hide ris-print-hide audit-print-hide flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 ${
                compact ? 'px-3 py-2' : 'px-3.5 py-2.5'
            } text-xs sm:text-sm shadow-sm ${className}`}
        >
            <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200 shrink-0">
                <Printer className="w-3.5 h-3.5 text-red-900 dark:text-red-400" aria-hidden="true" />
                <span>Paper Setup</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 flex-1">
                <label className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                    <span className="sr-only">Paper Size</span>
                    <select
                        aria-label="Paper size"
                        value={effectivePaperSize}
                        onChange={(e) => update({ paperSize: e.target.value as PaperSizeKey })}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 focus:border-red-800 focus:ring-red-800"
                    >
                        {PAPER_SIZE_OPTIONS.map((option) => {
                            const disabled = wideForm && option.key === 'a5';
                            return (
                                <option key={option.key} value={option.key} disabled={disabled}>
                                    {option.label}
                                    {disabled ? ' (Portrait slips only)' : ''}
                                </option>
                            );
                        })}
                    </select>
                </label>

                <label className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                    <span className="sr-only">Margins</span>
                    <select
                        aria-label="Page margins"
                        value={value.marginPreset}
                        onChange={(e) => update({ marginPreset: e.target.value as MarginPreset })}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 focus:border-red-800 focus:ring-red-800"
                    >
                        <option value="standard">Margins: Standard (8mm)</option>
                        <option value="compact">Margins: Compact (5mm)</option>
                    </select>
                </label>

                {showOrientation && (
                    <label className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                        <span className="sr-only">Orientation</span>
                        <select
                            aria-label="Page orientation"
                            value={value.orientation}
                            onChange={(e) => update({ orientation: e.target.value as OrientationPreference })}
                            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 focus:border-red-800 focus:ring-red-800"
                        >
                            <option value="auto">Orientation: Auto</option>
                            <option value="portrait">Portrait</option>
                            <option value="landscape">Landscape</option>
                        </select>
                    </label>
                )}

                {showCompactRows && (
                    <label className="inline-flex items-center gap-1.5 cursor-pointer select-none rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-950 px-2.5 py-1.5 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
                        <input
                            type="checkbox"
                            checked={value.compactRows}
                            onChange={(e) => update({ compactRows: e.target.checked })}
                            className="h-3.5 w-3.5 rounded border-slate-300 text-red-900 focus:ring-red-800"
                        />
                        <Minimize2 className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                        <span>Trim blank rows</span>
                    </label>
                )}
            </div>
        </div>
    );
};

export default PrintSettingsBar;
