import { usePage } from '@inertiajs/react';
import { AlertIcon, CheckIcon } from '@/components/icons';
import { cn } from '@/lib/utils';

/**
 * The flash messages of the current visit. `AppLayout` renders them above the
 * page; with `inlineFlash` the page places them itself, next to the form that
 * produced them (the library form renders them above its buttons).
 */
export default function FlashMessages({
    className = 'mb-7',
}: {
    /** Spacing around each message; pass "" inside a `space-y-*` parent. */
    className?: string;
}) {
    const { flash } = usePage();

    return (
        <>
            {flash.error !== undefined && (
                <Flash
                    tone="error"
                    message={flash.error}
                    className={className}
                />
            )}
            {flash.success !== undefined && (
                <Flash
                    tone="success"
                    message={flash.success}
                    className={className}
                />
            )}
        </>
    );
}

function Flash({
    tone,
    message,
    className,
}: {
    tone: 'error' | 'success';
    message: string;
    className: string;
}) {
    const Icon = tone === 'error' ? AlertIcon : CheckIcon;

    return (
        <p
            role={tone === 'error' ? 'alert' : 'status'}
            className={cn(
                'flex animate-rise items-start gap-3 rounded-md px-4 py-3 font-bold',
                tone === 'error'
                    ? // `sheet`: on the band, `alert` is white.
                      'sheet bg-alert text-white'
                    : 'bg-accent text-on-accent',
                className,
            )}
        >
            <Icon className="mt-0.5 size-5 shrink-0" />
            {message}
        </p>
    );
}
