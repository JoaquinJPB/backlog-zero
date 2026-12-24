import { useId } from 'react';
import Countdown from '@/components/countdown';
import Rail from '@/components/rail';
import ReleaseDate from '@/components/release-date';
import SectionHeading from '@/components/section-heading';
import StickerLink from '@/components/sticker-link';
import { useTranslation } from '@/lib/i18n';
import { shortPlatform } from '@/lib/platform';
import { captionClass, emptyClass, gridClass } from '@/lib/ui';
import { cn } from '@/lib/utils';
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

/** The landing's "Próximos estrenos": stickers with a countdown instead of a
 * score. */
export default function UpcomingCarousel({ games }: { games: UpcomingGame[] }) {
    const { t } = useTranslation();
    const headingId = useId();

    // Nothing stored in the window yet (e.g. before the first sync); say so
    // instead of leaving the landing blank.
    if (games.length === 0) {
        return (
            <section aria-labelledby={headingId}>
                <SectionHeading id={headingId}>
                    {t('welcome.upcoming.title')}
                </SectionHeading>
                <p className={`${emptyClass} mt-6`}>
                    {t('welcome.upcoming.empty')}
                </p>
            </section>
        );
    }

    return (
        <Rail
            title={t('welcome.upcoming.title')}
            subtitle={t('welcome.upcoming.subtitle')}
            previousLabel={t('welcome.upcoming.previous')}
            nextLabel={t('welcome.upcoming.next')}
            count={games.length}
        >
            {byReleaseDate(games).map((game) => (
                <UpcomingItem
                    key={game.slug}
                    game={game}
                    className="w-42 shrink-0 snap-start"
                />
            ))}
        </Rail>
    );
}

/** The same stickers as a guest's whole page. The page draws the heading, on
 * its band, and pulls the grid up over the band's edge with `className`. */
export function UpcomingGrid({
    games,
    labelledBy,
    className,
}: {
    games: UpcomingGame[];
    labelledBy: string;
    className: string;
}) {
    const { t } = useTranslation();

    return (
        <section aria-labelledby={labelledBy} className={className}>
            {games.length === 0 ? (
                <p className={cn(emptyClass, 'sheet bg-ground')}>
                    {t('welcome.upcoming.empty')}
                </p>
            ) : (
                <ul
                    className={cn(
                        gridClass,
                        // Half on the blue band: white around the blue ring.
                        '[&_a:focus-visible]:shadow-[0_0_0_8px_#fff]',
                    )}
                >
                    {byReleaseDate(games).map((game) => (
                        <UpcomingItem
                            key={game.slug}
                            game={game}
                            className="min-w-0"
                        />
                    ))}
                </ul>
            )}
        </section>
    );
}

function UpcomingItem({
    game,
    className,
}: {
    game: UpcomingGame;
    className: string;
}) {
    return (
        <li className={className}>
            <StickerLink
                game={game}
                note={<ReleaseDate date={game.release_date} />}
                corner={
                    <Countdown
                        days={game.days_until}
                        className="flex flex-col items-end justify-center pr-2.5 text-right [&>span+span>span]:block"
                    />
                }
            >
                {game.platforms.length > 0 && (
                    <span className={cn(captionClass, 'line-clamp-1')}>
                        {game.platforms.map(shortPlatform).join(', ')}
                    </span>
                )}
            </StickerLink>
        </li>
    );
}
