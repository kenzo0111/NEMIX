import { Button } from '@/Components/ui/button';
import { DialogBody, DialogFooter } from '@/Components/ui/dialog-frame';
import Modal from '@/Components/Modal';
import { Info } from 'lucide-react';

interface OptionalRFIDModalProps {
    show: boolean;
    canGoToReceiving: boolean;
    onGoToReceiving: () => void;
    onClose: () => void;
}

export default function OptionalRFIDModal({
    show,
    canGoToReceiving,
    onGoToReceiving,
    onClose,
}: OptionalRFIDModalProps) {
    return (
        <Modal
            show={show}
            onClose={onClose}
            maxWidth="sm"
            ariaLabel="Optional RFID Tag Provisioning"
        >
            <div className="h-1.5 w-full bg-amber-500 shrink-0" />

            <DialogBody className="text-center">
                <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 mb-3.5 border border-amber-200/80 dark:border-amber-900/50">
                    <Info className="h-6 w-6" />
                </div>

                <h3 className="break-words text-lg font-semibold text-slate-900 dark:text-slate-100 mb-1 tracking-tight">
                    Optional RFID Tag Provisioning
                </h3>

                <p className="text-sm text-slate-600 dark:text-slate-300 mb-4 leading-relaxed max-w-xs mx-auto break-words">
                    This module is strictly optional and is only required to enable automated inventory receiving. Standard inventory operations and manual receiving remain fully functional without assigned transponders.
                </p>

                <div className="p-3 rounded-lg bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-900/50 text-amber-900 dark:text-amber-300 text-sm leading-relaxed text-left">
                    Pair RFID tags here if you intend to use hardware-assisted check-in during automated receiving. Otherwise, dismiss this notice and proceed directly to Receiving.
                </div>
            </DialogBody>

            <DialogFooter className="flex-col-reverse sm:flex-row">
                {canGoToReceiving && (
                    <Button
                        variant="secondary"
                        type="button"
                        onClick={onGoToReceiving}
                        className="w-full sm:flex-1"
                    >
                        Proceed to Receiving
                    </Button>
                )}
                <Button
                    variant="primary"
                    type="button"
                    onClick={onClose}
                    className="w-full sm:flex-1"
                >
                    Continue to Scanner
                </Button>
            </DialogFooter>
        </Modal>
    );
}
