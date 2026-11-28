import { usePage } from '@inertiajs/react';
import { AlertIcon, CheckIcon } from '@/components/icons';
import { cn } from '@/lib/utils';

/**
 * The flash messages of the current visit. `AppLayout` renders them above the
 * page; with `inlineFlash` the page places them itself, next to the form that
 * produced them (the library form renders them above its buttons).
 */
export default function FlashMessages({
    className = 'mb-6',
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
                'flex animate-flash-in items-start gap-3 rounded-lg border px-4 py-3 text-sm font-medium',
                tone === 'error'
                    ? 'border-red/40 bg-red/10 text-[#ffb3b3]'
                    : 'border-gold/40 bg-gold/10 text-[#ffe7a0]',
                className,
            )}
        >
            <Icon
                className={cn(
                    'mt-px size-[18px] shrink-0',
                    tone === 'error' ? 'text-red' : 'text-gold',
                )}
            />
            {message}
        </p>
    );
}
