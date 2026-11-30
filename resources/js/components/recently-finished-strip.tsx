import { Link } from '@inertiajs/react';
import { useId } from 'react';
import AbandonedStamp, {
    abandonedTitleClass,
} from '@/components/abandoned-stamp';
import { Avatar } from '@/components/app-nav';
import CompletedBadge from '@/components/completed-badge';
import GameCover from '@/components/game-cover';
import Score from '@/components/score';
import StripArrows from '@/components/strip-arrows';
import { useTranslation } from '@/lib/i18n';
import { useScrollStrip } from '@/lib/scroll-strip';
import { STATUS_INK } from '@/lib/status';
import {
    pressableCoverClass,
    stripAvatarClass,
    stripCardClass,
} from '@/lib/ui';
import { cn } from '@/lib/utils';
import { show as gameShow } from '@/routes/games';
import { show as profileShow } from '@/routes/profile';
import type { RecentlyFinishedEntry } from '@/types/library';

/**
 * The landing's "who finished what" row, right under "A qué juega la
 * gente": the same compact cards, now closing the story with the score (or
 * the abandoned stamp), the 100% trophy and how long ago it ended. The
 * server sorts it latest first and counts the days.
 */
export default function RecentlyFinishedStrip({
    entries,
}: {
    entries: RecentlyFinishedEntry[];
}) {
    const { t } = useTranslation();
    const headingId = useId();
    const { ref, canPrev, canNext, page } = useScrollStrip<HTMLOListElement>(
        entries.length,
    );

    // Nobody finished anything lately: no section at all, not an empty one.
    if (entries.length === 0) {
        return null;
    }

    return (
        <section aria-labelledby={headingId} className="mb-8 sm:mb-10">
            <div className="flex min-h-9 items-center justify-between gap-4">
                <h2
                    id={headingId}
                    className="flex items-center gap-2 font-label text-xs text-ink-muted"
                >
                    <span
                        aria-hidden="true"
                        className={cn(
                            'size-2 shrink-0 rounded-full',
                            STATUS_INK.finished.dot,
                        )}
                    />
                    {t('welcome.finished.title')}
                </h2>
                {(canPrev || canNext) && (
                    <StripArrows
                        size="sm"
                        canPrev={canPrev}
                        canNext={canNext}
                        onPage={page}
                        previousLabel={t('welcome.finished.previous')}
                        nextLabel={t('welcome.finished.next')}
                    />
                )}
            </div>

            <ol
                ref={ref}
                className="-mx-4 mt-2 flex snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-3 overflow-x-auto overscroll-x-contain px-4 py-1 sm:-mx-2 sm:scroll-px-2 sm:px-2 [&::-webkit-scrollbar]:hidden"
            >
                {entries.map((entry) => (
                    <FinishedCard
                        key={`${entry.user.id}-${entry.game.slug}`}
                        entry={entry}
                    />
                ))}
            </ol>
        </section>
    );
}

function FinishedCard({ entry }: { entry: RecentlyFinishedEntry }) {
    const { user, game } = entry;
    const abandoned = entry.status === 'abandoned';
    const profileUrl = profileShow(user.username);
    const gameUrl = gameShow(game.slug);

    return (
        <li className="shrink-0 snap-start">
            <div
                className={cn(
                    stripCardClass,
                    'relative border-rule bg-cabinet-raised/70 pr-3',
                )}
            >
                {/* Cover and avatar repeat the two text links below, so they
                    stay out of the tab order and the accessibility tree. */}
                <div className="relative shrink-0">
                    <Link
                        href={gameUrl}
                        tabIndex={-1}
                        aria-hidden="true"
                        className="group block"
                    >
                        <GameCover
                            imageId={game.cover_image_id}
                            name={game.name}
                            size="xs"
                            className={cn(
                                pressableCoverClass,
                                abandoned && 'opacity-55 grayscale',
                            )}
                        />
                    </Link>
                    <Link
                        href={profileUrl}
                        tabIndex={-1}
                        aria-hidden="true"
                        className="absolute -right-2 -bottom-1.5 rounded-full"
                    >
                        <Avatar
                            url={user.avatar_url}
                            name={user.name}
                            className={stripAvatarClass}
                        />
                    </Link>
                </div>

                <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center justify-between gap-2">
                        <Link
                            href={profileUrl}
                            className="block min-w-0 truncate font-score text-xs text-ink-muted transition-colors duration-150 hover:text-ink"
                        >
                            @{user.username}
                        </Link>
                        {/* In the score slot the stamp would leave the
                            title a few letters; up here it costs nothing. */}
                        {abandoned && <AbandonedStamp className="-my-0.5" />}
                    </div>
                    <div className="mt-0.5 flex min-w-0 items-center gap-1">
                        <Link
                            href={gameUrl}
                            className={cn(
                                'block min-w-0 truncate text-sm leading-snug font-semibold transition-colors duration-150 hover:text-gold',
                                abandoned && abandonedTitleClass,
                            )}
                        >
                            {game.name}
                        </Link>
                        {entry.completed && (
                            <CompletedBadge className="shrink-0" />
                        )}
                    </div>
                    <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-ink-muted">
                        <DaysAgo
                            days={entry.days_ago}
                            date={entry.finished_on}
                        />
                        {entry.platform !== null && (
                            <>
                                <span
                                    aria-hidden="true"
                                    className="size-0.5 shrink-0 rounded-full bg-ink-faint"
                                />
                                <span className="min-w-0 truncate">
                                    {entry.platform}
                                </span>
                            </>
                        )}
                    </p>
                </div>

                {/* Abandoned games show the stamp, never a score (DESIGN.md,
                    Abandoned Row). */}
                {!abandoned && entry.rating !== null && (
                    <Score
                        rating={entry.rating}
                        status={entry.status}
                        size="sm"
                        className="shrink-0"
                    />
                )}
            </div>
        </li>
    );
}

/**
 * "Hoy", "Ayer", "Hace 12 días": the count comes in the translated string,
 * so its digits are split out and set as a score.
 */
function DaysAgo({ days, date }: { days: number; date: string }) {
    const { tc } = useTranslation();
    const text = tc('welcome.finished.days_ago', days);

    return (
        <time dateTime={date} className="shrink-0 whitespace-nowrap">
            {text.split(/(\d+)/).map((piece, i) =>
                /^\d+$/.test(piece) ? (
                    <span key={i} className="font-score tabular-nums">
                        {piece}
                    </span>
                ) : (
                    piece
                ),
            )}
        </time>
    );
}
