import SectionHeading from '@/components/section-heading';
import StickerLink from '@/components/sticker-link';
import { useTranslation } from '@/lib/i18n';
import type { GameSummary } from '@/types/games';

/**
 * The profile's favourite games, first slot first. Read-only and the same
 * for every viewer, owner included (they edit them in settings); with no
 * favourites the section isn't rendered at all.
 */
export default function FavoriteGames({ games }: { games: GameSummary[] }) {
    const { t } = useTranslation();

    if (games.length === 0) {
        return null;
    }

    return (
        <section aria-labelledby="favorites-heading">
            <SectionHeading id="favorites-heading">
                {t('favorites.title')}
            </SectionHeading>
            <ol className="mt-6 grid grid-cols-3 gap-x-5 gap-y-6 sm:grid-cols-5 sm:gap-x-[clamp(16px,2.5vw,30px)]">
                {games.map((game) => (
                    <li key={game.slug} className="min-w-0">
                        <StickerLink game={game} />
                    </li>
                ))}
            </ol>
        </section>
    );
}
