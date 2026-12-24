import type { CSSProperties, ReactNode, Ref } from 'react';
import GameCover from '@/components/game-cover';
import Score, { TOP_SCORE } from '@/components/score';
import { cn } from '@/lib/utils';
import type { GameSummary } from '@/types/games';
import type { LibraryEntry } from '@/types/library';
import { isPlayed } from '@/types/library';

export type StickerGame = Pick<
    GameSummary,
    'slug' | 'name' | 'cover_image_id'
> &
    Partial<Pick<GameSummary, 'year'>>;
export type StickerEntry = Pick<
    LibraryEntry,
    'status' | 'rating' | 'completed'
> &
    Partial<Pick<LibraryEntry, 'platform'>>;

type StickerLook = 'played' | 'abandoned' | 'pending';
/** Foil frames (css/foil.css). */
type StickerFinish = 'gold' | 'rainbow' | 'diamond';

interface StickerProps {
    game: StickerGame;
    /** What is logged about the game: sets the look and the corner block. */
    entry?: StickerEntry | null;
    /** Signed in and not logged yet: looks pending, without a block. */
    slot?: boolean;
    /** `lg` is the game page's. */
    size?: 'md' | 'lg';
    /** The lower third's text; without it (nor an entry) only the cover. */
    children?: ReactNode;
    /** Takes the block's place (a countdown). */
    corner?: ReactNode;
    priority?: boolean;
    /** Set on the game page's sticker: see lib/sticker-motion.ts. */
    transitionName?: string;
    ref?: Ref<HTMLSpanElement>;
    className?: string;
}

function lookOf(entry: StickerEntry | null, slot: boolean): StickerLook {
    if (slot || (entry !== null && !isPlayed(entry.status))) {
        return 'pending';
    }

    return entry?.status === 'abandoned' ? 'abandoned' : 'played';
}

/** A 10 is gold, the 100% is rainbow, both are diamond. Abandoned games never
 * show their score, so they get none. */
function finishOf(entry: StickerEntry | null): StickerFinish | undefined {
    if (entry === null || lookOf(entry, false) !== 'played') {
        return undefined;
    }

    const isTop = entry.rating === TOP_SCORE;

    if (isTop && entry.completed) {
        return 'diamond';
    }

    return isTop ? 'gold' : entry.completed ? 'rainbow' : undefined;
}

/**
 * A game as a player card: the cover, and a lower third with its name and a
 * block with the state, always in the bottom right corner. Played games are
 * white cards; the backlog and the wishlist are only an outline. The width
 * comes from the parent.
 */
export default function Sticker({
    game,
    entry = null,
    slot = false,
    size = 'md',
    children,
    corner,
    priority = false,
    transitionName,
    ref,
    className,
}: StickerProps) {
    const large = size === 'lg';
    const finish = finishOf(entry);
    const block =
        corner ??
        (entry !== null && (
            <Score
                status={entry.status}
                rating={entry.rating}
                completed={entry.completed}
                className={cn(
                    large
                        ? 'w-24 text-6xl max-md:w-12 max-md:text-3xl'
                        : 'max-[22.5rem]:w-10 max-[22.5rem]:text-2xl',
                )}
            />
        ));

    return (
        <span
            ref={ref}
            className={cn('sticker sheet', className)}
            data-look={lookOf(entry, slot)}
            data-size={size}
            data-finish={finish}
            style={{ viewTransitionName: transitionName } as CSSProperties}
        >
            {/* The name is always written next to it. */}
            <span aria-hidden="true" className="sticker-frame">
                <GameCover
                    imageId={game.cover_image_id}
                    name={game.name}
                    resolution={large ? 'hero' : 'big'}
                    priority={priority}
                    className="sticker-cover"
                />
            </span>
            {(children !== undefined || entry !== null) && (
                <span className="sticker-third">
                    <span className="sticker-text">{children}</span>
                    {block}
                </span>
            )}
        </span>
    );
}
