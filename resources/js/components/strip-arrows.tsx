import { ChevronLeftIcon, ChevronRightIcon } from '@/components/icons';
import { buttonClass } from '@/lib/ui';
import { cn } from '@/lib/utils';

interface StripArrowsProps {
    canPrev: boolean;
    canNext: boolean;
    onPage: (direction: -1 | 1) => void;
    previousLabel: string;
    nextLabel: string;
    /** `sm` for strips that sit under a bigger one. */
    size?: 'md' | 'sm';
}

// aria-disabled instead of disabled: a disabled button drops keyboard
// focus to <body> when the strip reaches an end.
const BUTTON_CLASS =
    'px-0 aria-disabled:pointer-events-none aria-disabled:opacity-45';

const SIZES = {
    md: { button: 'size-10', icon: 'size-5' },
    sm: { button: 'size-9', icon: 'size-4' },
} as const;

/** The previous/next keys that page a scroll strip, right of its heading. */
export default function StripArrows({
    canPrev,
    canNext,
    onPage,
    previousLabel,
    nextLabel,
    size = 'md',
}: StripArrowsProps) {
    const { button, icon } = SIZES[size];
    const className = buttonClass('secondary', 'sm', cn(button, BUTTON_CLASS));

    return (
        <div className="flex shrink-0 gap-1">
            <button
                type="button"
                onClick={() => canPrev && onPage(-1)}
                aria-disabled={!canPrev}
                aria-label={previousLabel}
                className={className}
            >
                <ChevronLeftIcon className={icon} />
            </button>
            <button
                type="button"
                onClick={() => canNext && onPage(1)}
                aria-disabled={!canNext}
                aria-label={nextLabel}
                className={className}
            >
                <ChevronRightIcon className={icon} />
            </button>
        </div>
    );
}
