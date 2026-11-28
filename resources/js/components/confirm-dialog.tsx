import { useEffect, useId, useRef } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { useTranslation } from '@/lib/i18n';
import { buttonClass, panelClass } from '@/lib/ui';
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
            className={cn(
                panelClass,
                'm-auto w-[calc(100%-2rem)] max-w-md bg-cabinet-raised p-0 text-ink shadow-[0_30px_60px_-24px_rgb(0_0_0/0.9)]',
                'backdrop:bg-cabinet/75 backdrop:backdrop-blur-sm open:animate-rise',
            )}
        >
            <div className="space-y-3 p-5 sm:p-6">
                <h2
                    id={titleId}
                    className="text-lg font-semibold text-balance break-words text-ink"
                >
                    {title}
                </h2>
                {children && (
                    <div id={bodyId} className="text-[15px] text-ink-muted">
                        {children}
                    </div>
                )}
            </div>
            <div className="flex flex-col-reverse gap-2 border-t border-rule px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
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
