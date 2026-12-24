import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';
import type { StickerEntry, StickerGame } from '@/components/sticker';
import Sticker from '@/components/sticker';
import { restFoil, tiltFoil } from '@/lib/foil';
import { useTranslation } from '@/lib/i18n';
import { shortPlatform } from '@/lib/platform';
import { carrySticker } from '@/lib/sticker-motion';
import { captionClass } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { show } from '@/routes/games';

interface StickerLinkProps {
    game: StickerGame;
    entry?: StickerEntry | null;
    /** More small print, under the platform. */
    children?: ReactNode;
    /** Replaces the status, platform and year under the name. */
    note?: ReactNode;
    /** See `Sticker`. */
    corner?: ReactNode;
    className?: string;
}

/** A sticker that goes to the game page, where it travels with a view
 * transition. */
export default function StickerLink({
    game,
    entry = null,
    children,
    note,
    corner,
    className,
}: StickerLinkProps) {
    const { t } = useTranslation();
    const platform = entry?.platform ?? null;
    // Finished is what a block with a score means; the rest is spelled out.
    // Hidden from screen readers: the block already says it.
    const status =
        entry === null || entry.status === 'finished'
            ? null
            : t(`library.statuses.${entry.status}`);
    const print =
        note ??
        [platform === null ? null : shortPlatform(platform), game.year]
            .filter(Boolean)
            .join(', ');

    return (
        <Link
            href={show(game.slug)}
            viewTransition
            onClick={carrySticker}
            onPointerMove={tiltFoil}
            onPointerLeave={restFoil}
            className={cn(
                'group foil-stage block h-full min-w-0 rounded-md',
                className,
            )}
        >
            <Sticker game={game} entry={entry} corner={corner}>
                <span
                    title={game.name}
                    className="line-clamp-3 leading-[1.2] font-bold wrap-anywhere sm:line-clamp-2"
                >
                    {game.name}
                </span>
                {status !== null && (
                    <span
                        aria-hidden="true"
                        className={cn(captionClass, 'mt-0.5 font-bold')}
                    >
                        {status}
                    </span>
                )}
                {print !== '' && (
                    <span className={cn(captionClass, 'mt-0.5')}>{print}</span>
                )}
                {children}
            </Sticker>
        </Link>
    );
}
