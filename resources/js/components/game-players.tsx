import { Link, usePage } from '@inertiajs/react';
import { useId } from 'react';
import AbandonedStamp from '@/components/abandoned-stamp';
import { Avatar } from '@/components/app-nav';
import CompletedBadge from '@/components/completed-badge';
import Score, { formatAverage } from '@/components/score';
import { useTranslation } from '@/lib/i18n';
import { formatDate } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { show as profileShow } from '@/routes/profile';
import type { GamePlayer, GamePlayers } from '@/types/library';

/**
 * The game page's "who in the group played it", a sidebar under the cover:
 * a ruled list of people, each with their score in the status ink (or the
 * abandoned stamp) and the 100% trophy, under the group's average. Status,
 * platform and finish date only reach the row's accessible name. Backlog
 * and wishlist owners are only counted, in one quiet line at the foot. The
 * server sorts the rows (viewer first) and computes the average.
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
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h2
                    id={headingId}
                    className="font-label text-sm text-ink-muted"
                >
                    {t('games.players.title')}
                </h2>
                {summary.average_rating !== null && (
                    <p className="flex items-baseline gap-1.5">
                        <span className="sr-only">
                            {t('games.players.average')}
                        </span>
                        <span className="font-score text-3xl text-gold">
                            {formatAverage(summary.average_rating)}
                        </span>
                        <span className="text-sm whitespace-nowrap text-ink-muted">
                            <span aria-hidden="true">· </span>
                            <Numerals
                                text={tc(
                                    'games.players.rated_count',
                                    summary.rated_count,
                                )}
                            />
                        </span>
                    </p>
                )}
            </div>

            <ul className="mt-2 border-t border-rule">
                {entries.map((entry) => (
                    <PlayerRow key={entry.user.id} entry={entry} />
                ))}
            </ul>

            {pending.length > 0 && (
                <PendingLine parts={pending} className="mt-3" />
            )}
        </section>
    );
}

function PlayerRow({ entry }: { entry: GamePlayer }) {
    const { t } = useTranslation();
    const { auth } = usePage().props;
    const { user } = entry;
    const abandoned = entry.status === 'abandoned';
    const isViewer = auth.user?.id === user.id;

    return (
        <li className="border-b border-rule">
            <Link
                href={profileShow(user.username)}
                className="group -mx-3 flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors duration-150 hover:bg-cabinet-raised"
            >
                <Avatar
                    url={user.avatar_url}
                    name={user.name}
                    className="shrink-0"
                />
                <span className="flex min-w-0 flex-1 items-center gap-2">
                    <span className="min-w-0 truncate font-score text-[15px] leading-snug transition-colors duration-150 group-hover:text-gold">
                        @{user.username}
                    </span>
                    {isViewer && (
                        <span className="shrink-0 font-label text-xs leading-none text-ink-muted">
                            {t('games.players.you')}
                        </span>
                    )}
                    {entry.completed && <CompletedBadge className="shrink-0" />}
                    <span className="sr-only">{rowDetails(entry, t)}</span>
                </span>
                {/* The stamp holds the score slot of an abandoned game, never
                    its rating (its word is already in the details above); an
                    unrated game keeps Score's faint dash so the score column
                    still reads as a column. */}
                {abandoned ? (
                    <span aria-hidden="true" className="shrink-0">
                        <AbandonedStamp size="sm" />
                    </span>
                ) : (
                    <Score
                        rating={entry.rating}
                        status={entry.status}
                        className="min-w-7 shrink-0 text-right text-2xl leading-none"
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
        <p className={cn('text-sm text-ink-muted', className)}>
            {parts.map((part, index) => (
                <span key={part}>
                    {index > 0 && <span aria-hidden="true"> · </span>}
                    <Numerals text={part} />
                </span>
            ))}
        </p>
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

/**
 * Counts come inside translated strings; their digits are split out and set
 * as a score (DESIGN.md, Every Number Is a Score).
 */
function Numerals({ text }: { text: string }) {
    return text.split(/(\d+)/).map((piece, index) =>
        /^\d+$/.test(piece) ? (
            <span key={index} className="font-score tabular-nums">
                {piece}
            </span>
        ) : (
            piece
        ),
    );
}
