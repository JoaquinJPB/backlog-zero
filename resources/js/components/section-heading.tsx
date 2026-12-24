import type { ReactNode } from 'react';
import { sectionTitleClass } from '@/lib/ui';
import { cn } from '@/lib/utils';

interface SectionHeadingProps {
    id?: string;
    children: ReactNode;
    subtitle?: string;
    /** Sits at the end of the line (a strip's arrows, a count). */
    actions?: ReactNode;
    className?: string;
}

/** A section's h2. */
export default function SectionHeading({
    id,
    children,
    subtitle,
    actions,
    className,
}: SectionHeadingProps) {
    return (
        <div className={className}>
            <div className="flex min-h-11 items-end justify-between gap-4">
                <h2 id={id} className={cn(sectionTitleClass, 'min-w-0')}>
                    {children}
                </h2>
                {actions}
            </div>
            {subtitle !== undefined && (
                <p className="mt-1.5 max-w-[65ch] text-ink-muted">{subtitle}</p>
            )}
        </div>
    );
}
