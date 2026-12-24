import { Link } from '@inertiajs/react';
import Countdown from '@/components/countdown';
import GameCover from '@/components/game-cover';
import Rail from '@/components/rail';
import ReleaseDate from '@/components/release-date';
import { useTranslation } from '@/lib/i18n';
import { carrySticker } from '@/lib/sticker-motion';
import { show } from '@/routes/games';
import type { UpcomingWishlistGame } from '@/types/library';

/**
 * The viewer's own wishlist games coming out soon, and how long is left for
 * each: a short table, four to a column, that scrolls sideways. The server
 * sorts them soonest first and counts the days.
 */
export default function UpcomingWishlistStrip({
    games,
}: {
    games: UpcomingWishlistGame[];
}) {
    const { t } = useTranslation();

    return (
        <Rail
            title={t('welcome.wishlist.title')}
            subtitle={t('welcome.wishlist.subtitle')}
            previousLabel={t('welcome.wishlist.previous')}
            nextLabel={t('welcome.wishlist.next')}
            count={games.length}
            className="grid auto-cols-[100%] grid-flow-col grid-rows-[repeat(4,auto)] gap-y-0 sm:gap-y-0 sm:max-lg:auto-cols-[calc((100%-1rem)/2)]"
        >
            {games.map((game) => (
                <li key={game.slug} className="snap-start rule-b">
                    <Link
                        href={show(game.slug)}
                        viewTransition
                        onClick={carrySticker}
                        className="group flex items-center gap-3.5 py-1.5 focus-visible:-outline-offset-2"
                    >
                        <span aria-hidden="true" className="w-10 shrink-0">
                            <GameCover
                                imageId={game.cover_image_id}
                                name={game.name}
                                resolution="small"
                                className="rounded-[3px]"
                            />
                        </span>
                        <span className="min-w-0 flex-1 leading-snug">
                            <span className="line-clamp-2 leading-[1.2] font-bold wrap-anywhere group-hover:underline">
                                {game.name}
                            </span>
                            <span className="block text-sm text-ink-muted">
                                <ReleaseDate date={game.release_date} />
                            </span>
                        </span>
                        <Countdown
                            days={game.days_until}
                            className="text-[1.625rem] [&_span_span]:ml-1.5"
                        />
                    </Link>
                </li>
            ))}
        </Rail>
    );
}
