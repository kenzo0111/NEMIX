import React from 'react';
import { SystemSettings } from '../types';
import Field from '@/Components/ui/field';

interface InstitutionSettingsProps {
    settings: SystemSettings;
    onChange: <K extends keyof SystemSettings>(key: K, value: SystemSettings[K]) => void;
    errors?: Record<string, string>;
}

export default function InstitutionSettings({
    settings,
    onChange,
    errors = {},
}: InstitutionSettingsProps) {
    return (
        <div className="space-y-6">
            <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 font-sans">
                    University Official Identification
                </h3>
                <p className="leading-relaxed text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Official university naming, office identity, and legal letterhead used across official SPMO forms.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <Field
                    id="institution-name"
                    label="Entity Name (Official COA Header)"
                    required
                    error={errors['settings.institution.name']}
                    hint="Centralized agency/entity title displayed on all Compliance forms (RIS, RSMI, RPCI, Stock Card, MOR)."
                >
                    <input
                        type="text"
                        value={settings['institution.name']}
                        onChange={(e) => onChange('institution.name', e.target.value)}
                        className="ui-field w-full"
                        placeholder="University of Camarines Norte"
                    />
                </Field>

                <Field
                    id="institution-default-fund-cluster"
                    label="Default Fund Cluster"
                    required
                    error={errors['settings.institution.default_fund_cluster']}
                    hint="Default fund cluster auto-populated across newly generated compliance reports."
                >
                    <input
                        type="text"
                        value={settings['institution.default_fund_cluster'] || '01 - Regular Agency Fund'}
                        onChange={(e) => onChange('institution.default_fund_cluster', e.target.value)}
                        className="ui-field w-full"
                        placeholder="01 - Regular Agency Fund"
                    />
                </Field>

                <Field
                    id="institution-acronym"
                    label="Agency Acronym"
                    required
                    error={errors['settings.institution.acronym']}
                    hint="Short identification acronym used for bin tags and summary headers."
                >
                    <input
                        type="text"
                        value={settings['institution.acronym']}
                        onChange={(e) => onChange('institution.acronym', e.target.value)}
                        className="ui-field w-full"
                        placeholder="UCN"
                    />
                </Field>

                <Field
                    id="institution-custodial-office"
                    label="Custodial Supply Office"
                    required
                    error={errors['settings.institution.custodial_office']}
                    hint="Office in primary custody of consumable inventory and issuance."
                >
                    <input
                        type="text"
                        value={settings['institution.custodial_office']}
                        onChange={(e) => onChange('institution.custodial_office', e.target.value)}
                        className="ui-field w-full"
                        placeholder="Supply & Property Management Office (SPMO)"
                    />
                </Field>

                <Field
                    id="institution-campus-address"
                    label="Campus / Postal Address"
                    required
                    error={errors['settings.institution.campus_address']}
                    hint="Physical campus location printed on official compliance reports."
                >
                    <input
                        type="text"
                        value={settings['institution.campus_address']}
                        onChange={(e) => onChange('institution.campus_address', e.target.value)}
                        className="ui-field w-full"
                        placeholder="Daet, Camarines Norte"
                    />
                </Field>

                <Field
                    id="institution-rcc"
                    label="Responsibility Center Code (RCC)"
                    error={errors['settings.institution.responsibility_center_code']}
                    hint="Official government accounting station code for SPMO disbursements."
                >
                    <input
                        type="text"
                        value={settings['institution.responsibility_center_code']}
                        onChange={(e) => onChange('institution.responsibility_center_code', e.target.value)}
                        className="ui-field w-full tabular-nums"
                        placeholder="01-101-00"
                    />
                </Field>

                <Field
                    id="institution-logo-path"
                    label="Institutional Crest / Logo Asset Path"
                    error={errors['settings.institution.logo_path']}
                    hint="Asset path for the official university seal displayed on print forms."
                >
                    <input
                        type="text"
                        value={settings['institution.logo_path']}
                        onChange={(e) => onChange('institution.logo_path', e.target.value)}
                        className="ui-field w-full tabular-nums"
                        placeholder="/images/ucn-crest.png"
                    />
                </Field>
            </div>

            <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-5">
                <div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 font-sans">
                        Print &amp; Paper Conservation Defaults
                    </h3>
                    <p className="leading-relaxed text-sm text-slate-500 dark:text-slate-400 mt-1">
                        System-wide default paper size and paper-saving layout settings applied to all printable forms and PDF exports across every role. Users can still override these per print or download.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <Field
                        id="print-default-paper-size"
                        label="Default Paper Size"
                        error={errors['settings.print.default_paper_size']}
                        hint="Wide landscape reports (RSMI, RPCI, Audit Ledgers) automatically stay on A4 if Half-Sheet (A5) is selected."
                    >
                        <select
                            id="print-default-paper-size"
                            value={settings['print.default_paper_size'] || 'a4'}
                            onChange={(e) =>
                                onChange(
                                    'print.default_paper_size',
                                    e.target.value as SystemSettings['print.default_paper_size']
                                )
                            }
                            className="ui-field w-full"
                        >
                            <option value="a4">A4 (210 × 297 mm) — Standard</option>
                            <option value="letter">Short / Letter (8.5 × 11 in)</option>
                            <option value="folio">Long / Folio (8.5 × 13 in)</option>
                            <option value="legal">Legal (8.5 × 14 in)</option>
                            <option value="a5">Half-Sheet / A5 (148 × 210 mm) — Compact Slips</option>
                        </select>
                    </Field>

                    <Field
                        id="print-default-margin-preset"
                        label="Default Page Margins"
                        error={errors['settings.print.default_margin_preset']}
                        hint="Compact margins (5mm) fit more rows per page and reduce multi-page spillover."
                    >
                        <select
                            id="print-default-margin-preset"
                            value={settings['print.default_margin_preset'] || 'standard'}
                            onChange={(e) =>
                                onChange(
                                    'print.default_margin_preset',
                                    e.target.value as SystemSettings['print.default_margin_preset']
                                )
                            }
                            className="ui-field w-full"
                        >
                            <option value="standard">Standard (8 mm)</option>
                            <option value="compact">Compact / Paper-Saving (5 mm)</option>
                        </select>
                    </Field>
                </div>

                <label className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-4 cursor-pointer">
                    <input
                        id="print-compact-empty-rows"
                        type="checkbox"
                        checked={Boolean(settings['print.compact_empty_rows'])}
                        onChange={(e) => onChange('print.compact_empty_rows', e.target.checked)}
                        className="mt-1 h-4 w-4 rounded border-slate-300 text-red-900 focus:ring-red-800"
                    />
                    <div className="text-sm">
                        <span className="font-semibold text-slate-900 dark:text-slate-100 block">
                            Trim Excess Blank Padding Rows (Paper Conservation Mode)
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 leading-relaxed">
                            Reduces empty filler rows on short forms (such as RIS, Stock Card, MR, and RSMI) so forms and signature blocks fit cleanly on a single sheet or half-sheet.
                        </span>
                    </div>
                </label>
            </div>
        </div>
    );
}
