import SectionHeading from '@/components/section-heading';
import StickerLink from '@/components/sticker-link';
import { useTranslation } from '@/lib/i18n';
import type { GameSummary } from '@/types/games';

/**
 * The profile's favourite games, on its band: five across, in their order. On
 * a phone the first two are bigger. Read-only and the same for every viewer,
 * owner included (they edit them in settings); with no favourites the section
 * isn't rendered at all.
 */
export default function FavoriteGames({ games }: { games: GameSummary[] }) {
    const { t } = useTranslation();

    if (games.length === 0) {
        return null;
    }

    return (
        <section aria-labelledby="favorites-heading" className="mt-7">
            <SectionHeading id="favorites-heading">
                {t('favorites.title')}
            </SectionHeading>
            <ol className="mt-3 grid grid-cols-6 gap-3 sm:grid-cols-5 sm:gap-5">
                {games.map((game) => (
                    <li
                        key={game.slug}
                        className="col-span-2 min-w-0 first:col-span-3 nth-2:col-span-3 sm:col-span-1 sm:first:col-span-1 sm:nth-2:col-span-1 max-sm:[&_.sticker-text]:p-2 max-sm:[&_.sticker-text]:text-sm"
                    >
                        <StickerLink game={game} />
                    </li>
                ))}
            </ol>
        </section>
    );
}
