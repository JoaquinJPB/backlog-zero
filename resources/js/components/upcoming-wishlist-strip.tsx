import Rail from '@/components/rail';
import ReleaseDate from '@/components/release-date';
import StickerLink from '@/components/sticker-link';
import { useTranslation } from '@/lib/i18n';
import type { UpcomingWishlistGame } from '@/types/library';

const WISHED = { status: 'wishlist', rating: null, completed: false } as const;

/**
 * The viewer's own wishlist games coming out soon: empty spaces waiting
 * for their sticker. The server sorts them soonest first and counts the
 * days.
 */
export default function UpcomingWishlistStrip({
    games,
}: {
    games: UpcomingWishlistGame[];
}) {
    const { t, tc } = useTranslation();

    // Nothing coming soon: no section at all, not an empty one.
    if (games.length === 0) {
        return null;
    }

    return (
        <Rail
            title={t('welcome.wishlist.title')}
            subtitle={t('welcome.wishlist.subtitle')}
            previousLabel={t('welcome.wishlist.previous')}
            nextLabel={t('welcome.wishlist.next')}
            count={games.length}
        >
            {games.map((game) => (
                <li
                    key={game.slug}
                    className="w-37 shrink-0 snap-start sm:w-41"
                >
                    <StickerLink game={game} entry={WISHED}>
                        <span className="mt-1 text-[15px] leading-snug text-ink-muted">
                            <span className="font-bold text-accent">
                                {tc(
                                    'welcome.wishlist.countdown',
                                    game.days_until,
                                )}
                            </span>
                            , <ReleaseDate date={game.release_date} />
                        </span>
                    </StickerLink>
                </li>
            ))}
        </Rail>
    );
}
