import { Link } from '@inertiajs/react';
import AbandonedStamp, {
    abandonedTitleClass,
} from '@/components/abandoned-stamp';
import CompletedBadge from '@/components/completed-badge';
import GameCover from '@/components/game-cover';
import Score from '@/components/score';
import StatusBadge from '@/components/status-badge';
import { cn } from '@/lib/utils';
import { show } from '@/routes/games';
import type { LibraryEntry } from '@/types/library';

/**
 * One library entry as a shelf tile: the cover leads, with the score on a
 * plate cut into its bottom-right corner (no plate when unrated) and the 100%
 * trophy on the top-right one; title and status follow as plain text.
 * Abandoned tiles are struck and stamped, with no score.
 *
 * The text comes first in the DOM and the cover is moved above it with
 * `order-first`, so the link reads "title, status, score, 100%". The cover art
 * is hidden from assistive tech: its alt would only repeat the title.
 */
export default function GameTile({ entry }: { entry: LibraryEntry }) {
    if (entry.game === undefined) {
        return null;
    }

    const abandoned = entry.status === 'abandoned';
    const rated = !abandoned && entry.rating !== null;

    return (
        <li>
            <Link
                href={show(entry.game.slug)}
                className="group flex flex-col rounded-lg focus-visible:outline-offset-4"
            >
                <p
                    className={cn(
                        'mt-2.5 line-clamp-2 text-sm leading-snug font-semibold wrap-break-word transition-colors duration-150 group-hover:text-gold',
                        abandoned && abandonedTitleClass,
                    )}
                >
                    {entry.game.name}
                </p>
                <div className="mt-1.5 flex">
                    {abandoned ? (
                        <AbandonedStamp size="sm" />
                    ) : (
                        <StatusBadge status={entry.status} variant="text" />
                    )}
                </div>
                {/* The cover and what sits on it lift as one piece. */}
                <div className="relative order-first transition-transform duration-200 ease-out group-hover:-translate-y-1">
                    <div aria-hidden="true">
                        <GameCover
                            imageId={entry.game.cover_image_id}
                            name={entry.game.name}
                            size="big"
                            className={cn(
                                abandoned && 'opacity-55 grayscale',
                                // On phones the plate would cover the
                                // "no cover" caption: move it up.
                                rated &&
                                    entry.game.cover_image_id === null &&
                                    'max-sm:pb-8',
                            )}
                        />
                    </div>
                    {rated && (
                        // Bottom-right radius matches GameCover's frame.
                        <div className="absolute right-0 bottom-0 flex rounded-tl-lg rounded-br-[5px] bg-cabinet px-2 py-1.5">
                            <Score
                                rating={entry.rating}
                                status={entry.status}
                                size="sm"
                            />
                        </div>
                    )}
                    {entry.completed && (
                        <div className="absolute top-1.5 right-1.5 grid size-8 place-items-center rounded-full bg-cabinet/85 ring-1 ring-gold/45 backdrop-blur-sm">
                            <CompletedBadge />
                        </div>
                    )}
                </div>
            </Link>
        </li>
    );
}
