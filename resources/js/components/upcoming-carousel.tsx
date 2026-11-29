import { Link } from '@inertiajs/react';
import { useId } from 'react';
import GameCover from '@/components/game-cover';
import ReleaseDate from '@/components/release-date';
import StripArrows from '@/components/strip-arrows';
import { useTranslation } from '@/lib/i18n';
import { useScrollStrip } from '@/lib/scroll-strip';
import { cn } from '@/lib/utils';
import { show } from '@/routes/games';
import type { UpcomingGame } from '@/types/games';

/**
 * The server picks the most hyped releases; the strip reads as a calendar,
 * so they are shown soonest first. 'YYYY-MM-DD' sorts as plain text, and
 * the sort is stable: same-day releases keep the server's order (most
 * hyped first).
 */
function byReleaseDate(games: UpcomingGame[]): UpcomingGame[] {
    return [...games].sort((a, b) =>
        a.release_date === b.release_date
            ? 0
            : a.release_date < b.release_date
              ? -1
              : 1,
    );
}

/**
 * The landing's "Próximos estrenos" row: covers in a native scroll-snap
 * strip (swipe, trackpad, Tab between links) plus previous/next buttons
 * that page through it and switch off at either end.
 */

export default function UpcomingCarousel({ games }: { games: UpcomingGame[] }) {
    const { t } = useTranslation();
    const headingId = useId();
    const {
        ref: scrollerRef,
        canPrev,
        canNext,
        page,
    } = useScrollStrip<HTMLOListElement>(games.length);

    const heading = (
        <h2 id={headingId} className="font-label text-sm text-ink-muted">
            {t('welcome.upcoming.title')}
        </h2>
    );

    // Nothing stored in the window yet (e.g. before the first sync); say so
    // instead of leaving the landing blank.
    if (games.length === 0) {
        return (
            <section
                aria-labelledby={headingId}
                className="border-t border-rule pt-4"
            >
                {heading}
                <div className="mt-6 flex flex-col items-center rounded-xl border border-dashed border-rule-strong px-6 py-12 text-center">
                    <p className="max-w-sm text-ink-muted">
                        {t('welcome.upcoming.empty')}
                    </p>
                </div>
            </section>
        );
    }

    return (
        <section
            aria-labelledby={headingId}
            className="border-t border-rule pt-4"
        >
            <div className="flex items-end justify-between gap-4">
                <div className="min-w-0">
                    {heading}
                    <p className="mt-1 text-sm text-ink-faint">
                        {t('welcome.upcoming.subtitle')}
                    </p>
                </div>
                <StripArrows
                    canPrev={canPrev}
                    canNext={canNext}
                    onPage={page}
                    previousLabel={t('welcome.upcoming.previous')}
                    nextLabel={t('welcome.upcoming.next')}
                />
            </div>

            <ol
                ref={scrollerRef}
                className="-mx-4 mt-4 flex snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-4 overflow-x-auto overscroll-x-contain px-4 pt-2 pb-3 sm:-mx-2 sm:scroll-px-2 sm:gap-5 sm:px-2 [&::-webkit-scrollbar]:hidden"
            >
                {byReleaseDate(games).map((game) => (
                    <UpcomingCard key={game.slug} game={game} />
                ))}
            </ol>
        </section>
    );
}

function UpcomingCard({ game }: { game: UpcomingGame }) {
    const { tc } = useTranslation();
    const days = game.days_until;

    return (
        <li className="w-36 shrink-0 snap-start sm:w-40 lg:w-44">
            <Link
                href={show(game.slug)}
                className="group block rounded-lg focus-visible:outline-offset-4"
            >
                <GameCover
                    imageId={game.cover_image_id}
                    name={game.name}
                    size="big"
                    className="transition-transform duration-200 ease-out group-hover:-translate-y-1"
                />
                <p
                    className={cn(
                        'mt-3 font-label text-xs',
                        days <= 1 ? 'text-ink' : 'text-ink-muted',
                    )}
                >
                    {tc('welcome.upcoming.countdown', days)}
                </p>
                <p className="mt-1 line-clamp-2 text-sm leading-snug font-semibold break-words transition-colors duration-150 group-hover:text-gold">
                    {game.name}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                    <ReleaseDate date={game.release_date} />
                </p>
                {game.platforms.length > 0 && (
                    <p className="mt-0.5 truncate text-xs text-ink-faint">
                        {game.platforms.join(' · ')}
                    </p>
                )}
            </Link>
        </li>
    );
}
