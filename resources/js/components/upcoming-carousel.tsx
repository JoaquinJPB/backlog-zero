import { Link, usePage } from '@inertiajs/react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import GameCover from '@/components/game-cover';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/icons';
import { useTranslation } from '@/lib/i18n';
import { buttonClass } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { show } from '@/routes/games';
import type { UpcomingGame } from '@/types/games';

const DAY_MS = 86_400_000;
/** Share of the visible width one button press scrolls. */
const PAGE_FRACTION = 0.85;
/** Sub-pixel slack so a fully scrolled row counts as the end. */
const EDGE_SLACK = 2;

/**
 * 'YYYY-MM-DD' as a local calendar date. `new Date('YYYY-MM-DD')` parses as
 * UTC midnight, which is the day before west of Greenwich.
 */
function parseLocalDate(date: string): Date {
    const [year, month, day] = date.split('-').map(Number);

    return new Date(year, month - 1, day);
}

/** Whole days from today (local) to the date; never negative. */
function daysUntil(date: string): number {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    // Rounding absorbs the 23/25 h days around a DST change.
    return Math.max(
        0,
        Math.round((parseLocalDate(date).getTime() - today.getTime()) / DAY_MS),
    );
}

/** "vie, 5 dic", with the day numeral split out so it can be set as a score. */
function releaseDateParts(
    date: string,
    locale: string,
): Intl.DateTimeFormatPart[] {
    return new Intl.DateTimeFormat(locale, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
    }).formatToParts(parseLocalDate(date));
}

// aria-disabled instead of disabled: a disabled button drops keyboard
// focus to <body> when the strip reaches an end.
const EDGE_BUTTON_CLASS =
    'size-10 px-0 aria-disabled:pointer-events-none aria-disabled:opacity-45';

function prefersReducedMotion(): boolean {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * The server picks the most hyped releases; the strip reads as a calendar,
 * so they are shown soonest first. 'YYYY-MM-DD' sorts as plain text, and
 * the sort is stable: same-day releases keep the server's order (most
 * hyped first).
 */
function byReleaseDate(games: UpcomingGame[]): UpcomingGame[] {
    return [...games].sort((a, b) =>
        a.release_date === b.release_date
            ? 0
            : a.release_date < b.release_date
              ? -1
              : 1,
    );
}

/**
 * The landing's "Próximos estrenos" row: covers in a native scroll-snap
 * strip (swipe, trackpad, Tab between links) plus previous/next buttons
 * that page through it and switch off at either end.
 */

export default function UpcomingCarousel({ games }: { games: UpcomingGame[] }) {
    const { t } = useTranslation();
    const headingId = useId();
    const scrollerRef = useRef<HTMLOListElement>(null);
    const [canPrev, setCanPrev] = useState(false);
    const [canNext, setCanNext] = useState(false);

    const updateEdges = useCallback(() => {
        const el = scrollerRef.current;

        if (el === null) {
            return;
        }

        setCanPrev(el.scrollLeft > EDGE_SLACK);
        setCanNext(
            el.scrollLeft + el.clientWidth < el.scrollWidth - EDGE_SLACK,
        );
    }, []);

    useEffect(() => {
        const el = scrollerRef.current;

        if (el === null) {
            return;
        }

        updateEdges();
        el.addEventListener('scroll', updateEdges, { passive: true });
        const observer = new ResizeObserver(updateEdges);
        observer.observe(el);

        return () => {
            el.removeEventListener('scroll', updateEdges);
            observer.disconnect();
        };
    }, [updateEdges, games.length]);

    const page = (direction: -1 | 1) => {
        const el = scrollerRef.current;

        if (el === null) {
            return;
        }

        el.scrollBy({
            left: direction * el.clientWidth * PAGE_FRACTION,
            behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        });
    };

    const heading = (
        <h1 id={headingId} className="font-label text-sm text-ink-muted">
            {t('welcome.upcoming.title')}
        </h1>
    );

    // Nothing stored in the window yet (e.g. before the first sync); say so
    // instead of leaving the landing blank.
    if (games.length === 0) {
        return (
            <section
                aria-labelledby={headingId}
                className="border-t border-rule pt-4"
            >
                {heading}
                <div className="mt-6 flex flex-col items-center rounded-xl border border-dashed border-rule-strong px-6 py-12 text-center">
                    <p className="max-w-sm text-ink-muted">
                        {t('welcome.upcoming.empty')}
                    </p>
                </div>
            </section>
        );
    }

    return (
        <section
            aria-labelledby={headingId}
            className="border-t border-rule pt-4"
        >
            <div className="flex items-end justify-between gap-4">
                <div className="min-w-0">
                    {heading}
                    <p className="mt-1 text-sm text-ink-faint">
                        {t('welcome.upcoming.subtitle')}
                    </p>
                </div>
                <div className="flex shrink-0 gap-1">
                    <button
                        type="button"
                        onClick={() => canPrev && page(-1)}
                        aria-disabled={!canPrev}
                        aria-label={t('welcome.upcoming.previous')}
                        className={buttonClass(
                            'secondary',
                            'sm',
                            EDGE_BUTTON_CLASS,
                        )}
                    >
                        <ChevronLeftIcon className="size-5" />
                    </button>
                    <button
                        type="button"
                        onClick={() => canNext && page(1)}
                        aria-disabled={!canNext}
                        aria-label={t('welcome.upcoming.next')}
                        className={buttonClass(
                            'secondary',
                            'sm',
                            EDGE_BUTTON_CLASS,
                        )}
                    >
                        <ChevronRightIcon className="size-5" />
                    </button>
                </div>
            </div>

            <ol
                ref={scrollerRef}
                className="-mx-4 mt-4 flex snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-4 overflow-x-auto overscroll-x-contain px-4 pt-2 pb-3 sm:-mx-2 sm:scroll-px-2 sm:gap-5 sm:px-2 [&::-webkit-scrollbar]:hidden"
            >
                {byReleaseDate(games).map((game) => (
                    <UpcomingCard key={game.slug} game={game} />
                ))}
            </ol>
        </section>
    );
}

function UpcomingCard({ game }: { game: UpcomingGame }) {
    const { tc } = useTranslation();
    const { locale } = usePage().props;
    const days = daysUntil(game.release_date);

    return (
        <li className="w-36 shrink-0 snap-start sm:w-40 lg:w-44">
            <Link
                href={show(game.slug)}
                className="group block rounded-lg focus-visible:outline-offset-4"
            >
                <GameCover
                    imageId={game.cover_image_id}
                    name={game.name}
                    size="big"
                    className="transition-transform duration-200 ease-out group-hover:-translate-y-1"
                />
                <p
                    className={cn(
                        'mt-3 font-label text-xs',
                        days <= 1 ? 'text-ink' : 'text-ink-muted',
                    )}
                >
                    {tc('welcome.upcoming.countdown', days)}
                </p>
                <p className="mt-1 line-clamp-2 text-sm leading-snug font-semibold break-words transition-colors duration-150 group-hover:text-gold">
                    {game.name}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                    <time dateTime={game.release_date}>
                        {releaseDateParts(game.release_date, locale).map(
                            (part, i) =>
                                part.type === 'day' ? (
                                    <span key={i} className="font-score">
                                        {part.value}
                                    </span>
                                ) : (
                                    part.value
                                ),
                        )}
                    </time>
                </p>
                {game.platforms.length > 0 && (
                    <p className="mt-0.5 truncate text-xs text-ink-faint">
                        {game.platforms.join(' · ')}
                    </p>
                )}
            </Link>
        </li>
    );
}
