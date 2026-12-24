import { Head } from '@inertiajs/react';
import { useRef } from 'react';
import AppLayout from '@/components/app-layout';
import CompletedBadge from '@/components/completed-badge';
import GamePlayersBlock from '@/components/game-players';
import { ExternalIcon } from '@/components/icons';
import LibraryEntryForm from '@/components/library-entry-form';
import StatusBadge from '@/components/status-badge';
import Sticker from '@/components/sticker';
import { useTranslation } from '@/lib/i18n';
import {
    glueSticker,
    pressSticker,
    STICKER_TRANSITION,
} from '@/lib/sticker-motion';
import { formatDate } from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { GameDetail } from '@/types/games';
import type {
    GamePlayers,
    LibraryEntry,
    PlatformOption,
} from '@/types/library';

interface GameLibraryProps {
    entry: LibraryEntry | null;
    platforms: PlatformOption[];
}

interface ShowGameProps {
    game: GameDetail;
    /** Null for guests. */
    library: GameLibraryProps | null;
    /** Who in the group played it. Null for guests. */
    players: GamePlayers | null;
}

/** Longer names get a smaller h1, so they don't push the facts away. */
const LONG_NAME = 28;

export default function ShowGame({ game, library, players }: ShowGameProps) {
    const { t } = useTranslation();
    const stickerRef = useRef<HTMLSpanElement>(null);
    const entry = library?.entry ?? null;

    return (
        // LibraryEntryForm shows its own flashes next to its buttons.
        <AppLayout inlineFlash={library !== null}>
            <Head title={game.name} />
            <article className="grid items-center gap-x-16 gap-y-9 md:grid-cols-[minmax(240px,380px)_1fr]">
                <Sticker
                    ref={stickerRef}
                    game={game}
                    entry={entry}
                    // Signed in and not logged: its space is still empty.
                    slot={library !== null && entry === null}
                    size="lg"
                    priority
                    transitionName={STICKER_TRANSITION}
                    className="w-full max-w-62.5 md:max-w-none"
                />
                <div className="min-w-0">
                    <h1
                        className={cn(
                            'type-headline leading-[0.86] wrap-anywhere',
                            game.name.length > LONG_NAME
                                ? 'text-[clamp(2.6rem,5.5vw,4.4rem)]'
                                : 'text-[clamp(3rem,7.5vw,6rem)]',
                        )}
                    >
                        {game.name}
                        {game.year !== null && (
                            <span className="text-ink-muted"> {game.year}</span>
                        )}
                    </h1>
                    {entry !== null && (
                        <div className="mt-4.5 flex flex-wrap gap-2.5">
                            <StatusBadge status={entry.status} />
                            {entry.completed && (
                                <CompletedBadge variant="label" />
                            )}
                        </div>
                    )}
                    <Facts game={game} />
                    <p className="mt-5 max-w-[60ch] text-[1.08rem] leading-relaxed whitespace-pre-line">
                        {game.summary ?? t('games.no_summary')}
                    </p>
                    <a
                        href={game.igdb_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 inline-flex min-h-11 items-center gap-1.5 font-bold decoration-2 hover:underline"
                    >
                        {t('games.view_on_igdb')}
                        <ExternalIcon className="size-4" />
                    </a>
                </div>
            </article>

            {library !== null && (
                <div className="mt-section grid gap-x-13 gap-y-section pt-section rule-t lg:grid-cols-[1.6fr_1fr]">
                    {/* First on phones: the group's scores are what you
                        look for before a long form. */}
                    {players !== null && (
                        <GamePlayersBlock
                            players={players}
                            className="min-w-0 lg:order-last lg:pl-13 lg:rule-l"
                        />
                    )}
                    <LibraryEntryForm
                        // Remount after add/remove so the form resets.
                        key={library.entry?.id ?? 'new'}
                        gameSlug={game.slug}
                        gameName={game.name}
                        entry={library.entry}
                        platforms={library.platforms}
                        onSaved={() =>
                            entry === null
                                ? glueSticker(stickerRef.current)
                                : pressSticker(stickerRef.current)
                        }
                    />
                </div>
            )}
        </AppLayout>
    );
}

function Facts({ game }: { game: GameDetail }) {
    const { t } = useTranslation();
    const facts: { label: string; value: string }[] = [
        {
            label: t('games.released'),
            value:
                game.release_date !== null
                    ? formatDate(game.release_date, { dateStyle: 'long' })
                    : t('games.release_unknown'),
        },
    ];

    if (game.platforms.length > 0) {
        facts.push({
            label: t('games.platforms'),
            value: game.platforms.map((platform) => platform.name).join(', '),
        });
    }

    if (game.genres.length > 0) {
        facts.push({ label: t('games.genres'), value: game.genres.join(', ') });
    }

    return (
        <dl className="mt-6 grid gap-3.5 xl:grid-cols-[repeat(3,auto)] xl:justify-start xl:gap-7.5">
            {facts.map((fact) => (
                <div key={fact.label}>
                    <dt className="text-[15px] text-ink-muted">{fact.label}</dt>
                    <dd className="font-bold">{fact.value}</dd>
                </div>
            ))}
        </dl>
    );
}
