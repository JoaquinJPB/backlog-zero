import { Link, usePage } from '@inertiajs/react';
import { useId } from 'react';
import AbandonedStamp from '@/components/abandoned-stamp';
import Avatar from '@/components/avatar';
import CompletedBadge from '@/components/completed-badge';
import Score, { formatAverage } from '@/components/score';
import SectionHeading from '@/components/section-heading';
import { useTranslation } from '@/lib/i18n';
import { formatDate } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { show as profileShow } from '@/routes/profile';
import type { GamePlayer, GamePlayers } from '@/types/library';

/**
 * The game page's "who in the group played it", beside the form: a list of
 * people, each with their score (or the abandoned stamp) and the 100% mark,
 * under the group's average. Status, platform and finish date only reach
 * the row's accessible name. Backlog and wishlist owners are only counted,
 * in one line at the foot. The server sorts the rows (viewer first) and
 * computes the average.
 */
export default function GamePlayersBlock({
    players,
    className,
}: {
    players: GamePlayers;
    className?: string;
}) {
    const { t, tc } = useTranslation();
    const headingId = useId();
    const { summary, entries } = players;
    const pending = pendingParts(summary, tc);

    // Nobody touched it: no section at all, not an empty one.
    if (entries.length === 0 && pending.length === 0) {
        return null;
    }

    // Nobody played it yet, but someone has it waiting: just the line.
    if (entries.length === 0) {
        return <PendingLine parts={pending} className={className} />;
    }

    return (
        <section aria-labelledby={headingId} className={className}>
            <SectionHeading id={headingId}>
                {t('games.players.title')}
            </SectionHeading>
            {summary.average_rating !== null && (
                <p className="mt-3 flex items-baseline gap-2.5">
                    <span className="type-headline text-[2.8rem] text-accent">
                        {formatAverage(summary.average_rating)}
                    </span>
                    <span className="text-ink-muted">
                        {t('games.players.average')},{' '}
                        {tc('games.players.rated_count', summary.rated_count)}
                    </span>
                </p>
            )}

            <ul className="mt-3">
                {entries.map((entry) => (
                    <PlayerRow key={entry.user.id} entry={entry} />
                ))}
            </ul>

            {pending.length > 0 && (
                <PendingLine parts={pending} className="mt-4" />
            )}
        </section>
    );
}

function PlayerRow({ entry }: { entry: GamePlayer }) {
    const { t } = useTranslation();
    const { auth } = usePage().props;
    const { user } = entry;
    const isViewer = auth.user?.id === user.id;

    return (
        <li>
            <Link
                href={profileShow(user.username)}
                className="group flex min-h-14 items-center gap-3 py-1.5"
            >
                <Avatar url={user.avatar_url} name={user.name} />
                <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 leading-snug">
                    <span className="min-w-0 truncate font-bold decoration-2 underline-offset-4 group-hover:underline">
                        @{user.username}
                    </span>
                    {isViewer && (
                        <span className="text-[15px] text-ink-muted">
                            {t('games.players.you')}
                        </span>
                    )}
                    {entry.completed && (
                        <CompletedBadge className="text-[15px]" />
                    )}
                    <span className="sr-only">{rowDetails(entry, t)}</span>
                </span>
                {/* The stamp holds the score slot of an abandoned game, never
                    its rating (its word is already in the details above); an
                    unrated game keeps a dash so the score column still reads
                    as a column. */}
                {entry.status === 'abandoned' ? (
                    <span aria-hidden="true" className="shrink-0">
                        <AbandonedStamp />
                    </span>
                ) : (
                    <Score
                        rating={entry.rating}
                        className="min-w-8 shrink-0 pr-1 text-right text-[2.2rem]"
                    />
                )}
            </Link>
        </li>
    );
}

/**
 * What the compact row no longer shows, read out with its name: "Terminado:
 * 3 mar 2026, Switch" (the status word alone when there is no date).
 */
function rowDetails(
    entry: GamePlayer,
    t: ReturnType<typeof useTranslation>['t'],
): string {
    const status =
        entry.finished_on !== null && entry.status !== 'playing'
            ? t(`library.${entry.status}`, {
                  date: formatDate(entry.finished_on),
              })
            : t(`library.statuses.${entry.status}`);

    return [status, entry.platform].filter(Boolean).join(', ');
}

function PendingLine({
    parts,
    className,
}: {
    parts: string[];
    className?: string;
}) {
    return (
        <p className={cn('text-ink-muted', className)}>{parts.join(', ')}.</p>
    );
}

/** "3 lo tienen pendiente", "2 lo quieren": each part only when non-zero. */
function pendingParts(
    summary: GamePlayers['summary'],
    tc: ReturnType<typeof useTranslation>['tc'],
): string[] {
    const parts: string[] = [];

    if (summary.backlog_count > 0) {
        parts.push(tc('games.players.backlog_count', summary.backlog_count));
    }

    if (summary.wishlist_count > 0) {
        parts.push(tc('games.players.wishlist_count', summary.wishlist_count));
    }

    return parts;
}
