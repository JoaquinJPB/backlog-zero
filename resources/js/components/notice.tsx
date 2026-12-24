import type { ReactNode } from 'react';
import { AlertIcon } from '@/components/icons';
import { cn } from '@/lib/utils';

/** A slip of paper with a warning: something to know, not an error. */
export default function Notice({
    children,
    role,
    className,
}: {
    children: ReactNode;
    role?: 'alert';
    className?: string;
}) {
    return (
        <p
            role={role}
            className={cn(
                'flex animate-rise items-start gap-3 rounded-md bg-paper px-4 py-3 font-bold text-print',
                className,
            )}
        >
            <AlertIcon className="mt-0.5 size-5 shrink-0" />
            {children}
        </p>
    );
}
