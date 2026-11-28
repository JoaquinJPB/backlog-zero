import { Link } from '@inertiajs/react';
import GameCover from '@/components/game-cover';
import { useTranslation } from '@/lib/i18n';
import { show } from '@/routes/games';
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
        <section
            aria-labelledby="favorites-heading"
            className="mt-14 border-t border-rule pt-4"
        >
            <h2
                id="favorites-heading"
                className="font-label text-sm text-ink-muted"
            >
                {t('favorites.title')}
            </h2>
            <ol className="mt-5 grid grid-cols-3 gap-x-3 gap-y-7 sm:grid-cols-4 sm:gap-x-5 md:grid-cols-5 lg:gap-x-6">
                {games.map((game, index) => (
                    <li key={game.slug} className="min-w-0">
                        <Link
                            href={show(game.slug)}
                            className="group block rounded-lg focus-visible:outline-offset-4"
                        >
                            <div className="relative">
                                <GameCover
                                    imageId={game.cover_image_id}
                                    name={game.name}
                                    size="big"
                                    className="transition-transform duration-200 ease-out group-hover:-translate-y-1"
                                />
                                <span
                                    aria-hidden="true"
                                    className="absolute top-1.5 left-1.5 grid size-7 place-items-center rounded-full bg-cabinet/85 font-score text-sm text-gold ring-1 ring-gold/45 backdrop-blur-sm transition-transform duration-200 ease-out group-hover:-translate-y-1"
                                >
                                    {index + 1}
                                </span>
                            </div>
                            <p className="mt-2.5 line-clamp-2 text-sm leading-snug font-semibold transition-colors duration-150 group-hover:text-gold">
                                {game.name}
                            </p>
                        </Link>
                    </li>
                ))}
            </ol>
        </section>
    );
}
