import { Head } from '@inertiajs/react';
import { useRef } from 'react';
import AppLayout from '@/components/app-layout';
import GamePlayersBlock from '@/components/game-players';
import { ExternalIcon } from '@/components/icons';
import LibraryEntryForm from '@/components/library-entry-form';
import SectionHeading from '@/components/section-heading';
import Sticker from '@/components/sticker';
import { restFoil, tiltFoil } from '@/lib/foil';
import { useTranslation } from '@/lib/i18n';
import { shortPlatform } from '@/lib/platform';
import { glueSticker, STICKER_TRANSITION } from '@/lib/sticker-motion';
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

/** Longer names get a smaller h1, so they don't push the form away. */
const LONG_NAME = 28;

// The sticker hangs from the band over the page, so the band's text and the
// page's grid share its column.
const COLUMNS =
    '[--card:9.5rem] [--gap:1rem] md:[--card:15rem] md:[--gap:2rem] lg:[--card:22rem] lg:[--gap:3rem]';

export default function ShowGame({ game, library, players }: ShowGameProps) {
    const { t } = useTranslation();
    const stickerRef = useRef<HTMLSpanElement>(null);
    const entry = library?.entry ?? null;

    return (
        // LibraryEntryForm shows its own flashes next to its buttons.
        <AppLayout
            inlineFlash={library !== null}
            bandClassName={cn(
                COLUMNS,
                'flex min-h-37 items-end pb-5 md:min-h-52 md:pb-7',
            )}
            band={
                <h1
                    className={cn(
                        'pl-[calc(var(--card)+var(--gap))] type-headline wrap-anywhere',
                        game.name.length > LONG_NAME
                            ? 'text-xl md:text-4xl lg:text-5xl'
                            : 'text-3xl md:text-5xl lg:text-6xl',
                    )}
                >
                    {game.name}
                </h1>
            }
        >
            <Head title={game.name} />
            <article className={COLUMNS}>
                <div className="grid grid-cols-[var(--card)_minmax(0,1fr)] items-start gap-x-(--gap) gap-y-6 md:grid-rows-[auto_1fr]">
                    <div
                        className="foil-stage z-1 -mt-33 md:row-span-2 md:-mt-44"
                        onPointerMove={tiltFoil}
                        onPointerLeave={restFoil}
                    >
                        <Sticker
                            ref={stickerRef}
                            game={game}
                            entry={entry}
                            // Signed in and not logged: its place is still empty.
                            slot={library !== null && entry === null}
                            size="lg"
                            priority
                            transitionName={STICKER_TRANSITION}
                        >
                            {entry === null ? undefined : (
                                <span
                                    aria-hidden="true"
                                    className="flex h-full flex-col justify-center"
                                >
                                    <span className="text-sm leading-tight font-bold md:type-headline md:text-lg lg:text-2xl">
                                        {t(`library.statuses.${entry.status}`)}
                                    </span>
                                    {entry.platform && (
                                        <span className="mt-1 text-sm leading-tight text-ink-muted md:text-base">
                                            {shortPlatform(entry.platform)}
                                        </span>
                                    )}
                                </span>
                            )}
                        </Sticker>
                    </div>
                    <Facts game={game} />
                    <div className="col-span-2 min-w-0 md:col-span-1">
                        {library !== null ? (
                            <LibraryEntryForm
                                // Remount after add/remove so the form resets.
                                key={library.entry?.id ?? 'new'}
                                gameSlug={game.slug}
                                gameName={game.name}
                                entry={library.entry}
                                platforms={library.platforms}
                                onSaved={(status) => {
                                    // Only finishing a game plays its graphic.
                                    if (
                                        status === 'finished' &&
                                        entry?.status !== 'finished'
                                    ) {
                                        glueSticker(stickerRef.current);
                                    }
                                }}
                            />
                        ) : (
                            <Summary game={game} />
                        )}
                    </div>
                </div>

                {library !== null && (
                    <div className="mt-section grid items-start gap-x-14 gap-y-section lg:grid-cols-2">
                        {players !== null && (
                            <GamePlayersBlock
                                players={players}
                                className="min-w-0"
                            />
                        )}
                        <section className="min-w-0">
                            <SectionHeading>
                                {t('games.summary_title')}
                            </SectionHeading>
                            <Summary game={game} className="mt-4" />
                        </section>
                    </div>
                )}
            </article>
        </AppLayout>
    );
}

function Summary({
    game,
    className,
}: {
    game: GameDetail;
    className?: string;
}) {
    const { t } = useTranslation();

    return (
        <div className={className}>
            <p className="max-w-[65ch] text-[1.05rem] leading-relaxed whitespace-pre-line">
                {game.summary ?? t('games.no_summary')}
            </p>
            <a
                href={game.igdb_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1.5 inline-flex min-h-11 items-center gap-1.5 font-bold hover:underline"
            >
                {t('games.view_on_igdb')}
                <ExternalIcon className="size-4" />
            </a>
        </div>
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
        <dl className="grid min-w-0 content-start gap-x-6 gap-y-1.5 text-[15px] md:gap-y-3 md:text-base lg:grid-cols-3">
            {facts.map((fact) => (
                <div key={fact.label}>
                    <dt className="text-[15px] text-ink-muted max-md:sr-only">
                        {fact.label}
                    </dt>
                    <dd className="leading-snug max-md:text-ink-muted md:font-bold">
                        {fact.value}
                    </dd>
                </div>
            ))}
        </dl>
    );
}
