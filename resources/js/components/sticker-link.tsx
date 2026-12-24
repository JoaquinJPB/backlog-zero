import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { formatScore } from '@/components/score';
import Sticker from '@/components/sticker';
import type { StickerEntry, StickerGame } from '@/components/sticker';
import { useTranslation } from '@/lib/i18n';
import { carrySticker } from '@/lib/sticker-motion';
import { cn } from '@/lib/utils';
import { show } from '@/routes/games';

interface StickerLinkProps {
    game: StickerGame;
    entry?: StickerEntry | null;
    /** Printed after the title, in muted ink. */
    year?: number | null;
    /** Small print under the title. Say the status here if it matters. */
    children?: ReactNode;
    /** Replaces the sticker (an upcoming game's pack). Hidden from AT. */
    picture?: ReactNode;
    className?: string;
}

/**
 * A sticker with its title, linking to the game page (where the sticker
 * travels with a view transition).
 *
 * The text comes first in the DOM and the sticker is moved above it with
 * `order-first`, so the link reads "title, small print, score". The sticker
 * itself is hidden from assistive tech: its alt would repeat the title.
 */
export default function StickerLink({
    game,
    entry = null,
    year = null,
    children,
    picture,
    className,
}: StickerLinkProps) {
    const { t } = useTranslation();
    const rated =
        entry !== null && entry.status !== 'abandoned' ? entry.rating : null;

    return (
        <Link
            href={show(game.slug)}
            viewTransition
            onClick={carrySticker}
            className={cn(
                'group flex min-w-0 flex-col leading-tight focus-visible:outline-offset-8',
                className,
            )}
        >
            <span className="mt-3.5 line-clamp-3 text-[1.02rem] font-bold wrap-anywhere decoration-2 underline-offset-4 group-hover:underline">
                {game.name}
                {year !== null && (
                    <span className="font-normal text-ink-muted"> {year}</span>
                )}
            </span>
            {children}
            {rated !== null && (
                <span className="sr-only">
                    {t('library.rating_value', { score: formatScore(rated) })}
                </span>
            )}
            <span aria-hidden="true" className="order-first block">
                {picture ?? <Sticker game={game} entry={entry} />}
            </span>
        </Link>
    );
}
