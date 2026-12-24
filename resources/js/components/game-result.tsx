import GameCover from '@/components/game-cover';
import type { ReactNode } from 'react';
import type { GameSummary } from '@/types/games';

interface GameResultProps {
    game: GameSummary;
    /** Replaces the platforms under the name. */
    note?: string;
    /** Replaces the year at the end of the row. */
    end?: ReactNode;
}

/** The inside of a search result row: cover, name, platforms and year. */
export default function GameResult({ game, note, end }: GameResultProps) {
    const detail = note ?? game.platforms.join(', ');

    return (
        <>
            <span aria-hidden="true" className="w-14 shrink-0">
                <GameCover
                    imageId={game.cover_image_id}
                    name={game.name}
                    resolution="small"
                    className="rounded-[3px]"
                />
            </span>
            <span className="min-w-0 flex-1 leading-snug">
                <span className="block text-[17px] leading-[1.2] font-bold wrap-anywhere decoration-2 underline-offset-4 group-hover:underline group-disabled:no-underline">
                    {game.name}
                </span>
                {detail !== '' && (
                    <span className="mt-1 line-clamp-1 text-sm text-ink-muted">
                        {detail}
                    </span>
                )}
            </span>
            {end ??
                (game.year !== null && (
                    <span className="shrink-0 pr-4 type-headline text-xl text-ink-muted">
                        {game.year}
                    </span>
                ))}
        </>
    );
}
