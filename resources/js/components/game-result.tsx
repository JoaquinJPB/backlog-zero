import Sticker from '@/components/sticker';
import type { ReactNode } from 'react';
import type { GameSummary } from '@/types/games';

interface GameResultProps {
    game: GameSummary;
    /** Replaces the platforms under the name. */
    note?: string;
    /** Replaces the year at the end of the row. */
    end?: ReactNode;
}

/** The inside of a search result row: sticker, name, platforms and year. */
export default function GameResult({ game, note, end }: GameResultProps) {
    const detail = note ?? game.platforms.join(', ');

    return (
        <>
            <span aria-hidden="true" className="w-16 shrink-0">
                <Sticker game={game} size="sm" />
            </span>
            <span className="min-w-0 flex-1 leading-snug">
                <span className="block text-lg font-bold wrap-anywhere decoration-2 underline-offset-4 group-hover:underline group-disabled:no-underline">
                    {game.name}
                </span>
                {detail !== '' && (
                    <span className="mt-0.5 line-clamp-1 text-[15px] text-ink-muted">
                        {detail}
                    </span>
                )}
            </span>
            {end ??
                (game.year !== null && (
                    <span className="shrink-0 text-ink-muted tabular-nums">
                        {game.year}
                    </span>
                ))}
        </>
    );
}
