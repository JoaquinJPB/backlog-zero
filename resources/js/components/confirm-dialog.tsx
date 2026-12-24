import { useEffect, useId, useRef } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { useTranslation } from '@/lib/i18n';
import { buttonClass, dialogClass } from '@/lib/ui';
import { cn } from '@/lib/utils';

interface ConfirmDialogProps {
    open: boolean;
    title: string;
    children?: ReactNode;
    confirmLabel: string;
    /** `danger` for destructive actions: red confirm, focus starts on Cancel. */
    tone?: 'default' | 'danger';
    processing?: boolean;
    /** Replaces the confirm label while `processing` (e.g. "Quitando…"). */
    processingLabel?: string;
    onConfirm: () => void;
    onCancel: () => void;
}

/**
 * Replacement for window.confirm(). Built on the native <dialog> opened with
 * showModal(): the browser gives us the top layer, Esc to close, a focus trap
 * and an inert page behind it, so no dialog library is needed.
 */
export default function ConfirmDialog({
    open,
    title,
    children,
    confirmLabel,
    tone = 'default',
    processing = false,
    processingLabel,
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
    const { t } = useTranslation();
    const dialogRef = useRef<HTMLDialogElement>(null);
    const titleId = useId();
    const bodyId = useId();

    useEffect(() => {
        const dialog = dialogRef.current;

        if (dialog === null) {
            return;
        }

        if (open && !dialog.open) {
            dialog.showModal();
        } else if (!open && dialog.open) {
            dialog.close();
        }
    }, [open]);

    // A click whose target is the <dialog> itself landed on the backdrop.
    function closeOnBackdrop(event: MouseEvent<HTMLDialogElement>): void {
        if (event.target === event.currentTarget && !processing) {
            onCancel();
        }
    }

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            aria-describedby={children ? bodyId : undefined}
            onCancel={(event) => {
                // Esc: keep React as the source of truth for `open`.
                event.preventDefault();

                if (!processing) {
                    onCancel();
                }
            }}
            onClick={closeOnBackdrop}
            className={cn(dialogClass, 'max-w-md')}
        >
            <div className="space-y-3 p-5 sm:p-6">
                <h2
                    id={titleId}
                    className="type-headline text-3xl wrap-anywhere"
                >
                    {title}
                </h2>
                {children && (
                    <div id={bodyId} className="text-ink-muted">
                        {children}
                    </div>
                )}
            </div>
            <div className="flex flex-col-reverse gap-2 px-5 pb-5 sm:flex-row sm:justify-end sm:px-6 sm:pb-6">
                <button
                    type="button"
                    autoFocus={tone === 'danger'}
                    disabled={processing}
                    onClick={onCancel}
                    className={buttonClass('secondary', 'md')}
                >
                    {t('dialog.cancel')}
                </button>
                <button
                    type="button"
                    autoFocus={tone !== 'danger'}
                    disabled={processing}
                    onClick={onConfirm}
                    aria-busy={processing}
                    className={buttonClass(
                        tone === 'danger' ? 'destructive' : 'primary',
                        'md',
                    )}
                >
                    {processing && processingLabel
                        ? processingLabel
                        : confirmLabel}
                </button>
            </div>
        </dialog>
    );
}
