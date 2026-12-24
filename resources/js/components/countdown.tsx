import { useTranslation } from '@/lib/i18n';
import { cn } from '@/lib/utils';

/**
 * The days left for a release: the biggest thing in its card or row. The
 * server counts them. Screen readers get the whole sentence.
 */
export default function Countdown({
    days,
    className,
}: {
    days: number;
    /** Sets the number's size. */
    className?: string;
}) {
    const { tc } = useTranslation();

    return (
        <span
            className={cn(
                'relative shrink-0 type-headline text-[1.875rem] text-accent',
                className,
            )}
        >
            <span className="sr-only">
                {tc('welcome.upcoming.countdown', days)}
            </span>
            <span aria-hidden="true">
                {days > 0 && days}
                <span
                    className={cn(
                        days > 0
                            ? 'font-sans text-sm font-semibold tracking-normal text-ink-muted'
                            : 'text-xl',
                    )}
                >
                    {tc('welcome.days', days)}
                </span>
            </span>
        </span>
    );
}
