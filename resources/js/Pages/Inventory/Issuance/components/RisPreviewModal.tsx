import { DialogHeader, DialogBody, DialogFooter } from '@/Components/ui/dialog-frame';
import { Button } from '@/Components/ui/button';
import React, { useState } from 'react';
import { formatRisNumber, getRisCalendarDate } from '@/utils/risFormatter';
import Modal from '@/Components/Modal';
import PrintSettingsBar from '@/Components/PrintSettingsBar';
import {
    PrintPreferences,
    SystemPrintDefaults,
    appendPrintParamsToUrl,
    loadPrintPreferences,
    triggerManagedPrint,
} from '@/utils/printPreferences';
import { IssuanceRecord } from '../types';
import { getFundClusterDisplay } from '../constants';
import RequisitionIssueSlip from '../../../../../Official Forms/RequisitionIssueSlip';
import { X, Printer } from 'lucide-react';

interface RisPreviewModalProps {
    show: boolean;
    issuance: IssuanceRecord | null;
    onClose: () => void;
    institutionName: string;
    responsibilityCenterCode: string;
    defaultApprovedBy: string;
    defaultApprovedByDesignation: string;
    defaultIssuedBy: string;
    defaultIssuedByDesignation: string;
    downloadUrl?: string;
    printDefaults?: SystemPrintDefaults;
}

export const RisPreviewModal: React.FC<RisPreviewModalProps> = ({
    show,
    issuance,
    onClose,
    institutionName,
    responsibilityCenterCode,
    defaultApprovedBy,
    defaultApprovedByDesignation,
    defaultIssuedBy,
    defaultIssuedByDesignation,
    downloadUrl,
    printDefaults,
}) => {
    const [printPrefs, setPrintPrefs] = useState<PrintPreferences>(() =>
        loadPrintPreferences(printDefaults),
    );

    if (!issuance) return null;

    const items = issuance.items && issuance.items.length > 0 ? issuance.items : issuance.items_list || [];
    const awaitingRelease = issuance.status === 'Approved';
    const printDate = getRisCalendarDate();
    const releaseDate = awaitingRelease ? printDate : getRisCalendarDate(issuance.date_issued || issuance.date);

    const handlePrint = () => {
        triggerManagedPrint('printing-ris', 'RIS', printPrefs);
    };

    const effectiveDownloadUrl = downloadUrl
        ? appendPrintParamsToUrl(downloadUrl, 'RIS', printPrefs)
        : undefined;

    const risData = {
        entity_name: institutionName || 'University of Camarines Norte',
        fund_cluster: getFundClusterDisplay(issuance.fund_cluster),
        division: issuance.department || '',
        responsibility_center_code: responsibilityCenterCode || '',
        office: issuance.department || '',
        ris_no: formatRisNumber(issuance.ris_number),
        purpose: issuance.purpose || '',
        items: items.flatMap((line) => {
            const allocations = line.allocations || [];
            const rows = allocations.map((allocation) => ({
                stock_no: allocation.supplier_stock_no || line.stock_no || '-',
                unit: line.unit || 'pcs',
                description: line.item || line.item_name,
                quantity: allocation.quantity,
                stock_available: true,
                issue_quantity: awaitingRelease ? '' : allocation.quantity,
                remarks: '',
            }));
            const unallocatedQuantity = line.quantity - allocations.reduce((total, allocation) => total + allocation.quantity, 0);

            if (unallocatedQuantity > 0 || rows.length === 0) {
                rows.push({
                    stock_no: (line.stock_no && line.stock_no !== '-') ? line.stock_no : (rows.length === 0 ? line.stock_no || '-' : '-'),
                    unit: line.unit || 'pcs',
                    description: line.item || line.item_name,
                    quantity: rows.length === 0 ? line.quantity : unallocatedQuantity,
                    stock_available: true,
                    issue_quantity: awaitingRelease ? '' : (rows.length === 0 ? line.quantity : unallocatedQuantity),
                    remarks: '',
                });
            }

            return rows;
        }),
        requested_by_name: issuance.recipient,
        requested_by_designation: issuance.recipient_designation?.trim() || 'Requesting Personnel',
        requested_by_date: getRisCalendarDate(issuance.requested_at || issuance.date_issued || issuance.date),
        approved_by_name: issuance.approved_by || defaultApprovedBy,
        approved_by_designation: issuance.approved_by_designation || defaultApprovedByDesignation,
        approved_by_date: getRisCalendarDate(issuance.reviewed_at || issuance.date_issued || issuance.date),
        issued_by_name: issuance.issued_by_name || issuance.issued_by || defaultIssuedBy,
        issued_by_designation: issuance.issued_by_position || defaultIssuedByDesignation,
        // Pre-release copies use the print date; released copies retain the recorded date.
        issued_by_date: releaseDate,
        received_by_name: issuance.recipient,
        received_by_designation: issuance.recipient_designation?.trim() || 'Requesting Personnel',
        received_by_date: releaseDate,
    };

    return (
        <Modal show={show} onClose={onClose} maxWidth="4xl" ariaLabel="Requisition and Issue Slip">
            <div className="ris-print-modal bg-white dark:bg-slate-900 rounded-xl shadow-none overflow-hidden border border-slate-200 dark:border-slate-800 flex flex-col max-h-[92vh]">
                {/* Neutral Administrative Header */}
                <DialogHeader className="ris-print-hide flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/75 flex-shrink-0">
                    <div>
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 font-sans tracking-tight">
                            Requisition and Issue Slip
                        </h3>
                        <p className="leading-relaxed text-sm text-slate-500 dark:text-slate-400 tabular-nums">
                            RIS Reference: <span className="font-semibold text-red-950 dark:text-red-400">{formatRisNumber(issuance.ris_number)}</span>
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="ghost" size="icon"
                            type="button"
                            onClick={onClose}
                            className=""
                            aria-label="Close"
                        >
                            <X className="w-5 h-5" />
                        </Button>
                    </div>
                </DialogHeader>

                {/* Form Document View Area - Neutral canvas backdrop; ris-print-area remains pure white paper */}
                <DialogBody className="p-3 sm:p-6 overflow-y-auto max-h-[80vh] bg-slate-100 dark:bg-slate-950 flex flex-col items-center gap-3">
                    <PrintSettingsBar
                        formType="RIS"
                        value={printPrefs}
                        onChange={setPrintPrefs}
                        showCompactRows
                        compact
                        className="w-full max-w-[210mm]"
                    />
                    <div className="ris-print-area bg-white border border-slate-300 rounded shadow-sm w-full max-w-[210mm] p-2 sm:p-4 overflow-x-auto print-zoom-fit dark:bg-slate-900">
                        {/* Preserve exact RequisitionIssueSlip component layout */}
                        <RequisitionIssueSlip data={risData} />
                    </div>
                </DialogBody>

                {/* Modal Footer */}
                <DialogFooter className="ris-print-hide px-4 sm:px-6 py-3.5 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5 flex-shrink-0">
                    {effectiveDownloadUrl && <a href={effectiveDownloadUrl} className="px-4 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">Download PDF</a>}
                    <Button variant="primary"
                        type="button"
                        onClick={handlePrint}
                        className="flex items-center gap-1.5"
                    >
                        <Printer className="w-4 h-4 text-amber-300 shrink-0" />
                        Print
                    </Button>
                    <Button variant="secondary"
                        type="button"
                        onClick={onClose}
                        className=""
                    >
                        Close
                    </Button>
                </DialogFooter>
            </div>
        </Modal>
    );
};
