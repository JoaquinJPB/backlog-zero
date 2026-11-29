import { Link } from '@inertiajs/react';
import { useId } from 'react';
import GameCover from '@/components/game-cover';
import ReleaseDate from '@/components/release-date';
import StripArrows from '@/components/strip-arrows';
import { useTranslation } from '@/lib/i18n';
import { useScrollStrip } from '@/lib/scroll-strip';
import { STATUS_INK } from '@/lib/status';
import { cn } from '@/lib/utils';
import { show } from '@/routes/games';
import type { UpcomingWishlistGame } from '@/types/library';

/**
 * The viewer's own wishlist games coming out soon, right under "Próximos
 * estrenos": the same cover strip at a smaller size, headed by the wishlist
 * dot so it reads as a personal list, not more of the hyped one. The server
 * sorts it soonest first and counts the days.
 */
export default function UpcomingWishlistStrip({
    games,
}: {
    games: UpcomingWishlistGame[];
}) {
    const { t } = useTranslation();
    const headingId = useId();
    const { ref, canPrev, canNext, page } = useScrollStrip<HTMLOListElement>(
        games.length,
    );

    // Nothing coming soon: no section at all, not an empty one.
    if (games.length === 0) {
        return null;
    }

    return (
        <section aria-labelledby={headingId} className="mt-8 sm:mt-10">
            <div className="flex min-h-9 items-center justify-between gap-4">
                <div className="min-w-0">
                    <h2
                        id={headingId}
                        className="flex items-center gap-2 font-label text-xs text-ink-muted"
                    >
                        <span
                            aria-hidden="true"
                            className={cn(
                                'size-2 shrink-0 rounded-full',
                                STATUS_INK.wishlist.dot,
                            )}
                        />
                        {t('welcome.wishlist.title')}
                    </h2>
                    <p className="mt-1 text-xs text-ink-faint">
                        {t('welcome.wishlist.subtitle')}
                    </p>
                </div>
                {(canPrev || canNext) && (
                    <StripArrows
                        size="sm"
                        canPrev={canPrev}
                        canNext={canNext}
                        onPage={page}
                        previousLabel={t('welcome.wishlist.previous')}
                        nextLabel={t('welcome.wishlist.next')}
                    />
                )}
            </div>

            <ol
                ref={ref}
                className="-mx-4 mt-3 flex snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-3 overflow-x-auto overscroll-x-contain px-4 pt-1.5 pb-3 sm:-mx-2 sm:scroll-px-2 sm:gap-4 sm:px-2 [&::-webkit-scrollbar]:hidden"
            >
                {games.map((game) => (
                    <WishlistCard key={game.slug} game={game} />
                ))}
            </ol>
        </section>
    );
}

function WishlistCard({ game }: { game: UpcomingWishlistGame }) {
    return (
        <li className="w-28 shrink-0 snap-start sm:w-32">
            <Link
                href={show(game.slug)}
                className="group block rounded-lg focus-visible:outline-offset-4"
            >
                <GameCover
                    imageId={game.cover_image_id}
                    name={game.name}
                    size="big"
                    className="transition-transform duration-200 ease-out group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
                />
                <Countdown days={game.days_until} />
                <p className="mt-0.5 line-clamp-2 text-sm leading-snug font-semibold break-words transition-colors duration-150 group-hover:text-gold">
                    {game.name}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                    <ReleaseDate date={game.release_date} />
                </p>
            </Link>
        </li>
    );
}

/**
 * "Sale hoy", "Mañana", "En 12 días": the card's loudest line. The count
 * comes in the translated string, so its digits are split out and set as a
 * score.
 */
function Countdown({ days }: { days: number }) {
    const { tc } = useTranslation();
    const text = tc('welcome.wishlist.countdown', days);

    return (
        <p className="mt-2.5 h-6 font-label text-xs leading-6 whitespace-nowrap text-ink">
            {text.split(/(\d+)/).map((piece, i) =>
                /^\d+$/.test(piece) ? (
                    <span
                        key={i}
                        className="font-score text-xl leading-none tracking-normal"
                    >
                        {piece}
                    </span>
                ) : (
                    piece
                ),
            )}
        </p>
    );
}
