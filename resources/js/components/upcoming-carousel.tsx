import { useId } from 'react';
import GameCover from '@/components/game-cover';
import Rail from '@/components/rail';
import ReleaseDate from '@/components/release-date';
import SectionHeading from '@/components/section-heading';
import StickerLink from '@/components/sticker-link';
import { useTranslation } from '@/lib/i18n';
import { emptyClass } from '@/lib/ui';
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

/** The landing's "Próximos estrenos": sealed packs with a countdown. */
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
                <UpcomingPack key={game.slug} game={game} />
            ))}
        </Rail>
    );
}

function UpcomingPack({ game }: { game: UpcomingGame }) {
    const { tc } = useTranslation();
    const countdown = tc('welcome.upcoming.countdown', game.days_until);

    return (
        <li className="w-37 shrink-0 snap-start sm:w-41">
            <StickerLink
                game={game}
                picture={
                    <span className="pack">
                        <GameCover
                            imageId={game.cover_image_id}
                            name={game.name}
                            className="rounded-none"
                        />
                        <span className="pack-band">{countdown}</span>
                    </span>
                }
            >
                <span className="mt-1 text-[15px] leading-snug text-ink-muted">
                    <span className="sr-only">{countdown}. </span>
                    <ReleaseDate date={game.release_date} />
                    {game.platforms.length > 0 && (
                        <span className="line-clamp-2">
                            {game.platforms.join(', ')}
                        </span>
                    )}
                </span>
            </StickerLink>
        </li>
    );
}
