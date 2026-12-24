import type { ReactNode } from 'react';
import { sectionTitleClass } from '@/lib/ui';
import { cn } from '@/lib/utils';

interface SectionHeadingProps {
    id?: string;
    children: ReactNode;
    subtitle?: string;
    /** Sits at the end of the line (a strip's arrows). */
    actions?: ReactNode;
    className?: string;
}

/** A section's h2: a dashed line leaves the title and runs to the edge. */
export default function SectionHeading({
    id,
    children,
    subtitle,
    actions,
    className,
}: SectionHeadingProps) {
    return (
        <div className={className}>
            <div className="flex items-center gap-4">
                <h2
                    id={id}
                    className={cn(
                        sectionTitleClass,
                        "flex min-w-0 flex-1 items-center gap-6 after:min-w-6 after:flex-1 after:content-[''] after:rule-t",
                    )}
                >
                    {children}
                </h2>
                {actions}
            </div>
            {subtitle !== undefined && (
                <p className="mt-1.5 text-ink-muted">{subtitle}</p>
            )}
        </div>
    );
}
