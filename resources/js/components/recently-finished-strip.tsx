import { Link } from '@inertiajs/react';
import GameCover from '@/components/game-cover';
import Rail from '@/components/rail';
import Score from '@/components/score';
import { useTranslation } from '@/lib/i18n';
import { shortPlatform } from '@/lib/platform';
import { carrySticker } from '@/lib/sticker-motion';
import { rowClass, rowCoverClass } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { show } from '@/routes/games';
import { show as profileShow } from '@/routes/profile';
import type { RecentlyFinishedEntry } from '@/types/library';

/**
 * The landing's "who finished what": white rows with the score at the end,
 * four across on a desktop and three to a column on a phone. The server sorts
 * them latest first and counts the days.
 */
export default function RecentlyFinishedStrip({
    entries,
}: {
    entries: RecentlyFinishedEntry[];
}) {
    const { t } = useTranslation();

    // Nobody finished anything lately: no section at all, not an empty one.
    if (entries.length === 0) {
        return null;
    }

    return (
        <Rail
            title={t('welcome.finished.title')}
            previousLabel={t('welcome.finished.previous')}
            nextLabel={t('welcome.finished.next')}
            count={entries.length}
            className="grid auto-cols-[min(88%,21rem)] grid-flow-col grid-rows-[repeat(3,auto)] gap-2.5 pb-2 sm:grid-rows-[auto] sm:gap-3.5 xl:auto-cols-[calc((100%-2.625rem)/4)]"
        >
            {entries.map((entry) => (
                <FinishedGame
                    key={`${entry.user.id}-${entry.game.slug}`}
                    entry={entry}
                />
            ))}
        </Rail>
    );
}

/** The whole row goes to the game; the name on it, to the person. */
function FinishedGame({ entry }: { entry: RecentlyFinishedEntry }) {
    const { t, tc } = useTranslation();
    const { user, game } = entry;
    const details = [
        entry.status === 'abandoned' ? t('library.statuses.abandoned') : null,
        entry.platform === null ? null : shortPlatform(entry.platform),
    ].filter(Boolean);

    return (
        <li data-carry className={cn(rowClass, 'min-h-19 snap-start')}>
            <span aria-hidden="true" className="flex shrink-0 items-center">
                <GameCover
                    imageId={game.cover_image_id}
                    name={game.name}
                    resolution="small"
                    className={cn(rowCoverClass, 'w-11')}
                />
            </span>
            <span className="flex min-w-0 flex-1 flex-col justify-center px-3 py-1 text-sm leading-tight text-ink-muted">
                <Link
                    href={show(game.slug)}
                    viewTransition
                    onClick={carrySticker}
                    className="line-clamp-2 text-[15px] leading-[1.2] font-bold wrap-anywhere text-ink outline-none after:absolute after:inset-0 after:rounded-md hover:underline focus-visible:after:outline-3 focus-visible:after:-outline-offset-3 focus-visible:after:outline-focus"
                >
                    {game.name}
                </Link>
                <span className="mt-0.5 flex min-w-0 gap-2">
                    <Link
                        href={profileShow(user.username)}
                        className="relative z-1 min-w-0 truncate py-0.5 hover:text-ink hover:underline"
                    >
                        @{user.username}
                    </Link>
                    <time
                        dateTime={entry.finished_on}
                        className="shrink-0 py-0.5 lowercase"
                    >
                        {tc('welcome.finished.days_ago', entry.days_ago)}
                    </time>
                </span>
                {details.length > 0 && (
                    <span className="line-clamp-2">{details.join(', ')}</span>
                )}
            </span>
            <Score
                status={entry.status}
                rating={entry.rating}
                completed={entry.completed}
                className="w-13.5 text-[2.125rem]"
            />
        </li>
    );
}
