import type { CSSProperties, Ref } from 'react';
import GameCover from '@/components/game-cover';
import { formatScore } from '@/components/score';
import { useTranslation } from '@/lib/i18n';
import { shineFoil } from '@/lib/sticker-motion';
import { cn } from '@/lib/utils';
import type { GameSummary } from '@/types/games';
import type { LibraryEntry } from '@/types/library';
import { isPlayed } from '@/types/library';

export type StickerGame = Pick<GameSummary, 'slug' | 'name' | 'cover_image_id'>;
export type StickerEntry = Pick<
    LibraryEntry,
    'status' | 'rating' | 'completed'
>;

type StickerSize = 'sm' | 'md' | 'lg';

interface StickerProps {
    game: StickerGame;
    /** What is logged about the game; none = a plain sticker. */
    entry?: StickerEntry | null;
    /** An empty space for a game that isn't in the library. */
    slot?: boolean;
    /** `sm` for rows, `md` for strips and albums, `lg` for the game page. */
    size?: StickerSize;
    priority?: boolean;
    /** Set on the game page's sticker: see lib/sticker-motion.ts. */
    transitionName?: string;
    ref?: Ref<HTMLSpanElement>;
    className?: string;
}

const RESOLUTIONS = { sm: 'small', md: 'big', lg: 'hero' } as const;

const LARGE_TILT = -1.6;
const TILT_STEP = 0.55;

/** Hand-glued, never quite straight: always the same angle for one game. */
function tiltOf(slug: string): number {
    return (((slug.charCodeAt(0) * 7 + slug.length * 13) % 5) - 2) * TILT_STEP;
}

function lookOf(
    entry: StickerEntry | null,
    slot: boolean,
): 'glued' | 'slot' | 'abandoned' {
    if (slot || (entry !== null && !isPlayed(entry.status))) {
        return 'slot';
    }

    return entry?.status === 'abandoned' ? 'abandoned' : 'glued';
}

/**
 * A game as a sticker of the album. Played games are glued, with their
 * score on a round label; backlog and wishlist games are an empty space;
 * abandoned ones are grey and stamped; 100% ones are foil. The width comes
 * from the parent.
 */
export default function Sticker({
    game,
    entry = null,
    slot = false,
    size = 'md',
    priority = false,
    transitionName,
    ref,
    className,
}: StickerProps) {
    const { t } = useTranslation();
    const look = lookOf(entry, slot);
    const foil = entry?.completed === true;
    const tilt = size === 'lg' ? LARGE_TILT : tiltOf(game.slug);
    // In lists the stamp stands in for an abandoned game's score; the game
    // page has room for both. Small stickers never carry a score: their
    // row prints it.
    const showScore = size === 'lg' || (size === 'md' && look !== 'abandoned');

    return (
        <span
            ref={ref}
            className={cn('sticker', className)}
            data-look={look}
            data-size={size}
            data-foil={foil || undefined}
            onPointerMove={foil ? shineFoil : undefined}
            style={
                {
                    '--tilt': look === 'slot' ? '0deg' : `${tilt}deg`,
                    viewTransitionName: transitionName,
                } as CSSProperties
            }
        >
            <GameCover
                imageId={game.cover_image_id}
                name={game.name}
                resolution={RESOLUTIONS[size]}
                priority={priority}
                className="sticker-cover"
            />
            {look === 'abandoned' && (
                <span aria-hidden="true" className="sticker-stamp">
                    {t('library.statuses.abandoned')}
                </span>
            )}
            {showScore && entry !== null && entry.rating !== null && (
                <span
                    className="sticker-score"
                    role="img"
                    aria-label={t('library.rating_value', {
                        score: formatScore(entry.rating),
                    })}
                >
                    {formatScore(entry.rating)}
                </span>
            )}
        </span>
    );
}
