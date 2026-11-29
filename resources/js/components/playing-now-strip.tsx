import { Link, usePage } from '@inertiajs/react';
import { useId, useState } from 'react';
import { Avatar } from '@/components/app-nav';
import GameCover from '@/components/game-cover';
import { ChevronRightIcon, PlusIcon } from '@/components/icons';
import StripArrows from '@/components/strip-arrows';
import { useTranslation } from '@/lib/i18n';
import { useScrollStrip } from '@/lib/scroll-strip';
import { buttonClass } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { search, show as gameShow } from '@/routes/games';
import { show as profileShow } from '@/routes/profile';
import type { User } from '@/types/auth';
import type { PlayingNowCard } from '@/types/library';

// One card is a 72px row: a 40×56 cover plus 8px padding top and bottom.
// 280px wide so titles survive the "1/3 ›" button; on narrow phones it gives
// way so a slice of the next card still shows (4rem = 16px edge + 12px gap + 36px of the next card).
const CARD_CLASS =
    'flex h-18 w-[min(17.5rem,calc(100vw-4rem))] items-center gap-3.5 rounded-lg border py-2 pr-1.5 pl-2';

// The avatar sits on the cover's bottom-right corner, cut out of it by a
// ring in the card's own fill.
const AVATAR_CLASS = 'size-6 text-xs ring-2 ring-cabinet-raised';

const PRESSABLE_COVER =
    'transition-[transform,opacity] duration-200 ease-out group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0';

/**
 * The landing's "who is playing what" row, above the upcoming releases and
 * deliberately smaller: compact cards in a native scroll-snap strip. The
 * viewer comes first, as their own card or, when they play nothing, as a
 * prompt to go and find a game.
 */
export default function PlayingNowStrip({
    cards,
}: {
    cards: PlayingNowCard[];
}) {
    const { t } = useTranslation();
    const { auth } = usePage().props;
    const headingId = useId();
    const viewer = auth.user;
    const showPrompt = viewer !== null && cards[0]?.user.id !== viewer.id;
    const { ref, canPrev, canNext, page } = useScrollStrip<HTMLUListElement>(
        cards.length,
    );

    if (cards.length === 0 && !showPrompt) {
        return null;
    }

    return (
        <section aria-labelledby={headingId} className="mb-8 sm:mb-10">
            <div className="flex min-h-9 items-center justify-between gap-4">
                <h2
                    id={headingId}
                    className="flex items-center gap-2 font-label text-xs text-ink-muted"
                >
                    <span
                        aria-hidden="true"
                        className="size-2 rounded-full bg-cyan"
                    />
                    {t('welcome.playing.title')}
                </h2>
                {(canPrev || canNext) && (
                    <StripArrows
                        size="sm"
                        canPrev={canPrev}
                        canNext={canNext}
                        onPage={page}
                        previousLabel={t('welcome.playing.previous')}
                        nextLabel={t('welcome.playing.next')}
                    />
                )}
            </div>

            <ul
                ref={ref}
                className="-mx-4 mt-2 flex snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-3 overflow-x-auto overscroll-x-contain px-4 py-1 sm:-mx-2 sm:scroll-px-2 sm:px-2 [&::-webkit-scrollbar]:hidden"
            >
                {showPrompt && viewer !== null && (
                    <PromptCard viewer={viewer} />
                )}
                {cards.map((card) => (
                    <PlayerCard key={card.user.id} card={card} />
                ))}
            </ul>
        </section>
    );
}

function PlayerCard({ card }: { card: PlayingNowCard }) {
    const { t } = useTranslation();
    const { user, games } = card;
    const [index, setIndex] = useState(0);
    // The live region speaks only after the reader asks for another game.
    const [cycled, setCycled] = useState(false);
    // Props can shrink under a live card (an Inertia reload with fewer
    // games), so the stored index is wrapped before any use.
    const current = index % games.length;
    const game = games[current];
    const profileUrl = profileShow(user.username);
    const gameUrl = gameShow(game.slug);

    const nextGame = () => {
        setIndex((previous) => ((previous % games.length) + 1) % games.length);
        setCycled(true);
    };

    return (
        <li className="shrink-0 snap-start">
            <div
                className={cn(
                    CARD_CLASS,
                    'relative border-rule bg-cabinet-raised/70',
                )}
            >
                {/* Cover and avatar repeat the two text links below, so they
                    stay out of the tab order and the accessibility tree. */}
                <div className="relative shrink-0">
                    <Link
                        href={gameUrl}
                        tabIndex={-1}
                        aria-hidden="true"
                        className="group block"
                    >
                        <GameCover
                            key={game.slug}
                            imageId={game.cover_image_id}
                            name={game.name}
                            size="xs"
                            className={cn(
                                PRESSABLE_COVER,
                                'starting:opacity-0',
                            )}
                        />
                    </Link>
                    <Link
                        href={profileUrl}
                        tabIndex={-1}
                        aria-hidden="true"
                        className="absolute -right-2 -bottom-1.5 rounded-full"
                    >
                        <Avatar
                            url={user.avatar_url}
                            name={user.name}
                            className={AVATAR_CLASS}
                        />
                    </Link>
                </div>

                <div className="min-w-0 flex-1">
                    <Link
                        href={profileUrl}
                        className="block truncate font-score text-xs text-ink-muted transition-colors duration-150 hover:text-ink"
                    >
                        @{user.username}
                    </Link>
                    <Link
                        href={gameUrl}
                        className="mt-0.5 block truncate text-sm leading-snug font-semibold transition-colors duration-150 hover:text-gold"
                    >
                        {game.name}
                    </Link>
                </div>

                {games.length > 1 && (
                    <button
                        type="button"
                        onClick={nextGame}
                        aria-label={t('welcome.playing.next_game', {
                            username: user.username,
                            current: current + 1,
                            total: games.length,
                        })}
                        className={buttonClass(
                            'ghost',
                            'sm',
                            'h-8 gap-0.5 self-center px-1.5',
                        )}
                    >
                        <span
                            aria-hidden="true"
                            className="font-score text-xs tabular-nums"
                        >
                            {t('welcome.playing.position', {
                                current: current + 1,
                                total: games.length,
                            })}
                        </span>
                        <ChevronRightIcon className="size-3.5" />
                    </button>
                )}

                <span aria-live="polite" className="sr-only">
                    {cycled &&
                        t('welcome.playing.showing', {
                            current: current + 1,
                            total: games.length,
                            name: game.name,
                        })}
                </span>
            </div>
        </li>
    );
}

/** The viewer's slot when they play nothing: same shape, one link. */
function PromptCard({ viewer }: { viewer: User }) {
    const { t } = useTranslation();

    return (
        <li className="shrink-0 snap-start">
            <Link
                href={search()}
                className={cn(
                    CARD_CLASS,
                    'group border-dashed border-rule-strong pr-3 transition-colors duration-150 hover:border-ink-faint hover:bg-cabinet-raised/70',
                )}
            >
                <span className="relative shrink-0">
                    <span
                        className={cn(
                            PRESSABLE_COVER,
                            'grid h-14 w-10 place-items-center rounded-[5px] bg-cabinet-high text-gold ring-1 ring-white/8',
                        )}
                    >
                        <PlusIcon className="size-4" />
                    </span>
                    <Avatar
                        url={viewer.avatar_url}
                        name={viewer.name}
                        className={cn(
                            AVATAR_CLASS,
                            'absolute -right-2 -bottom-1.5 ring-cabinet',
                        )}
                    />
                </span>
                <span className="min-w-0 flex-1">
                    {viewer.username !== null && (
                        <span className="block truncate font-score text-xs text-ink-muted">
                            @{viewer.username}
                        </span>
                    )}
                    <span className="mt-0.5 block truncate text-sm leading-snug font-semibold transition-colors duration-150 group-hover:text-gold">
                        {t('welcome.playing.cta_title')}
                    </span>
                </span>
            </Link>
        </li>
    );
}
