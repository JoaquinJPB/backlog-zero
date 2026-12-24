import { useTranslation } from '@/lib/i18n';
import { cn } from '@/lib/utils';

/**
 * Ratings are stored 1-10 and shown as that whole number: five stars is 10,
 * four and a half is 9, one star is 2.
 */
export function formatScore(rating: number): string {
    return String(rating);
}

/** Averages (also 1-10) keep one Spanish decimal: 7.25 → "7,3". */
export function formatAverage(rating: number): string {
    return rating.toLocaleString('es-ES', { maximumFractionDigits: 1 });
}

interface ScoreProps {
    /** 1-10; null renders a dash. */
    rating: number | null;
    /** Sets the size. */
    className?: string;
}

/** A rating printed on the page itself, off the sticker. */
export default function Score({ rating, className }: ScoreProps) {
    const { t } = useTranslation();

    return (
        <span
            className={cn(
                'type-headline',
                rating === null ? 'text-ink-muted' : 'text-accent',
                className,
            )}
            role="img"
            aria-label={
                rating === null
                    ? t('library.rating_none')
                    : t('library.rating_value', { score: formatScore(rating) })
            }
        >
            {rating === null ? '–' : formatScore(rating)}
        </span>
    );
}
