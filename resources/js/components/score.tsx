import {
    CheckIcon,
    ClockIcon,
    HeartIcon,
    PlayIcon,
    TrophyIcon,
} from '@/components/icons';
import { useTranslation } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { GameStatus } from '@/types/library';

/** Ratings are stored, entered and shown as whole numbers from 1 to 10. */
export function formatScore(rating: number): string {
    return String(rating);
}

/** Averages (also 1-10) keep one Spanish decimal: 7.25 → "7,3". */
export function formatAverage(rating: number): string {
    return rating.toLocaleString('es-ES', { maximumFractionDigits: 1 });
}

export const TOP_SCORE = 10;

/** The colours of a score's block. Yellow is only for a 10, so it stays rare. */
export function scoreClass(rating: number): string {
    return rating === TOP_SCORE
        ? 'bg-gold text-ink'
        : 'bg-accent text-on-accent';
}

interface ScoreProps {
    status: GameStatus;
    rating: number | null;
    completed?: boolean;
    /** Sets the width and the number's size; the height comes from the row. */
    className?: string;
}

/**
 * The block that closes every card and row, always at its end: the score or,
 * without one, a sign for the status. An abandoned game never shows its score
 * here. It says all of it to screen readers, so the text beside it doesn't
 * have to. Goes on white.
 */
export default function Score({
    status,
    rating,
    completed = false,
    className,
}: ScoreProps) {
    const { t } = useTranslation();
    const shown = status === 'abandoned' ? null : rating;
    const label = [
        t(`library.statuses.${status}`),
        shown === null
            ? null
            : t('library.rating_value', { score: formatScore(shown) }),
        completed ? t('library.completed_badge') : null,
    ]
        .filter(Boolean)
        .join(', ');

    return (
        <span
            role="img"
            aria-label={label}
            title={label}
            className={cn(
                'score flex w-13 shrink-0 flex-col items-center justify-center gap-1 type-headline text-[2rem] tracking-[-0.03em]',
                shown === null ? SIGN_CLASS[status] : scoreClass(shown),
                className,
            )}
        >
            {shown === null ? <Sign status={status} /> : formatScore(shown)}
            {completed && <TrophyIcon filled className="size-[0.55em]" />}
        </span>
    );
}

const SIGN_CLASS: Readonly<Record<GameStatus, string>> = {
    playing: 'bg-pale text-accent',
    finished: 'bg-accent text-on-accent',
    abandoned: 'bg-pale text-ink-muted',
    backlog: 'text-ink-muted',
    wishlist: 'text-ink-muted',
};

function Sign({ status }: { status: GameStatus }) {
    const icon = 'size-[0.8em]';

    switch (status) {
        case 'playing':
            return <PlayIcon className={icon} />;
        case 'finished':
            return <CheckIcon className={icon} strokeWidth={2.75} />;
        case 'backlog':
            return <ClockIcon className={icon} />;
        case 'wishlist':
            return <HeartIcon className={icon} />;
        case 'abandoned':
            return <span className="block h-1 w-[0.55em] bg-current" />;
    }
}
