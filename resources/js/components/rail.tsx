import { useId } from 'react';
import type { ReactNode } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/icons';
import SectionHeading from '@/components/section-heading';
import { useScrollStrip } from '@/lib/scroll-strip';
import { railClass } from '@/lib/ui';
import { cn } from '@/lib/utils';

interface RailProps {
    title: string;
    subtitle?: string;
    previousLabel: string;
    nextLabel: string;
    /** Number of items: re-measures the strip when it changes. */
    count: number;
    /** The `<li>` items. */
    children: ReactNode;
    className?: string;
}

/**
 * A titled horizontal strip: native scroll-snap (swipe, trackpad, Tab
 * between links) plus previous/next buttons from sm up, shown only when
 * there is something to scroll.
 */
export default function Rail({
    title,
    subtitle,
    previousLabel,
    nextLabel,
    count,
    children,
    className,
}: RailProps) {
    const headingId = useId();
    const { ref, canPrev, canNext, page } =
        useScrollStrip<HTMLUListElement>(count);

    return (
        <section aria-labelledby={headingId}>
            <SectionHeading
                id={headingId}
                subtitle={subtitle}
                actions={
                    (canPrev || canNext) && (
                        <div className="flex shrink-0 gap-2 max-sm:hidden">
                            <ArrowButton
                                enabled={canPrev}
                                label={previousLabel}
                                onClick={() => page(-1)}
                            >
                                <ChevronLeftIcon className="size-5" />
                            </ArrowButton>
                            <ArrowButton
                                enabled={canNext}
                                label={nextLabel}
                                onClick={() => page(1)}
                            >
                                <ChevronRightIcon className="size-5" />
                            </ArrowButton>
                        </div>
                    )
                }
            >
                {title}
            </SectionHeading>
            <ul ref={ref} className={cn(railClass, className)}>
                {children}
            </ul>
        </section>
    );
}

interface ArrowButtonProps {
    enabled: boolean;
    label: string;
    onClick: () => void;
    children: ReactNode;
}

// aria-disabled instead of disabled: a disabled button drops keyboard
// focus to <body> when the strip reaches an end.
function ArrowButton({ enabled, label, onClick, children }: ArrowButtonProps) {
    return (
        <button
            type="button"
            onClick={() => enabled && onClick()}
            aria-disabled={!enabled}
            aria-label={label}
            className="grid size-11 place-items-center rounded-md border-[1.5px] border-edge transition-[opacity,transform] duration-150 ease-out hover:border-ink active:scale-[0.94] aria-disabled:pointer-events-none aria-disabled:opacity-40"
        >
            {children}
        </button>
    );
}
