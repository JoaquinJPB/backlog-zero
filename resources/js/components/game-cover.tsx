import { igdbImageUrl } from '@/lib/igdb';
import { useTranslation } from '@/lib/i18n';
import { cn } from '@/lib/utils';

interface GameCoverProps {
    imageId: string | null;
    name: string;
    /** Pixels to ask IGDB for; the parent always sets the width. */
    resolution?: 'small' | 'big' | 'hero';
    className?: string;
    /** Above-the-fold covers load eagerly. */
    priority?: boolean;
}

const IGDB_SIZES = {
    small: 'cover_small',
    big: 'cover_big',
    hero: '720p',
} as const;

// The ratio of nearly every IGDB cover. A square or wide one shows whole too,
// with the frame's colour around it: covers are never cropped.
const FRAME = 'block w-full aspect-3/4 bg-pale';

/**
 * A game's cover, or its initial when there is none.
 */
export default function GameCover({
    imageId,
    name,
    resolution = 'big',
    className,
    priority = false,
}: GameCoverProps) {
    const { t } = useTranslation();

    if (imageId === null) {
        return (
            <span
                className={cn(
                    FRAME,
                    'flex flex-col items-center justify-center overflow-hidden p-1 text-center',
                    className,
                )}
                role="img"
                aria-label={t('games.no_cover')}
            >
                <span
                    aria-hidden="true"
                    className={cn(
                        'type-headline text-accent',
                        resolution === 'small' ? 'text-3xl' : 'text-7xl',
                    )}
                >
                    {name.trim().charAt(0).toUpperCase() || '?'}
                </span>
                {resolution !== 'small' && (
                    <span className="mt-1 text-sm text-accent">
                        {t('games.no_cover')}
                    </span>
                )}
            </span>
        );
    }

    const size = IGDB_SIZES[resolution];

    return (
        <img
            src={igdbImageUrl(imageId, size)}
            srcSet={
                resolution === 'hero'
                    ? undefined
                    : `${igdbImageUrl(imageId, size, true)} 2x`
            }
            alt={t('games.cover_alt', { name })}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
            decoding="async"
            width={264}
            height={352}
            className={cn(FRAME, 'object-contain', className)}
        />
    );
}
