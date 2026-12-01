import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AppLayout from '@/components/app-layout';
import GameRow from '@/components/game-row';
import {
    CloseIcon,
    LibraryIcon,
    SearchIcon,
    TrophyIcon,
} from '@/components/icons';
import PaginationNav from '@/components/pagination-nav';
import { formatScore } from '@/components/score';
import Select from '@/components/select';
import type { Pagination } from '@/components/pagination-nav';
import { useTranslation } from '@/lib/i18n';
import { STATUS_INK } from '@/lib/status';
import { buttonClass, pillClass } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { search } from '@/routes/games';
import { index, show } from '@/routes/library';
import type { GameStatus, LibraryEntry, LibrarySort } from '@/types/library';
import type { RouteDefinition, RouteQueryOptions } from '@/wayfinder';
import {
    DEFAULT_LIBRARY_SORT,
    GAME_STATUSES,
    LIBRARY_SORTS,
} from '@/types/library';

// Mirrors App\Http\Controllers\Library\ShowLibraryController::__invoke().
interface LibraryPageProps {
    owner: {
        name: string;
        username: string;
        avatar_url: string | null;
    };
    status: GameStatus | null;
    /** Only games at 100% (the "Completista" tab). */
    completed: boolean;
    /** Only games rated exactly this (1-10); the counts follow it. */
    rating: number | null;
    sort: LibrarySort;
    counts: Record<GameStatus | 'all' | 'completed', number>;
    entries: LibraryEntry[];
    pagination: Pagination;
}

export default function LibraryPage({
    owner,
    status,
    completed,
    rating,
    sort,
    counts,
    entries,
    pagination,
}: LibraryPageProps) {
    const { t } = useTranslation();
    const { auth } = usePage().props;
    const isOwn = auth.user?.username === owner.username;
    const title = isOwn
        ? t('library.title')
        : t('library.title_of', { name: `@${owner.username}` });
    // Tabs, sort and rating stay on the library being looked at, and each
    // keeps the others: switching tab keeps the order and the rating,
    // re-sorting keeps the tab and the rating, and so on. No `page`: any
    // change starts again from the first page.
    const sortQuery = sort === DEFAULT_LIBRARY_SORT ? {} : { sort };
    const ratingQuery = rating === null ? {} : { rating };
    const libraryRoute = (query: RouteQueryOptions['query']) =>
        isOwn ? index({ query }) : show(owner.username, { query });
    const tabsRef = useRef<HTMLElement>(null);

    // Below lg the tabs scroll sideways (seven pills wrap into an orphan
    // row on tablets): bring the current one into view, horizontally only
    // so the page never jumps, clear of the nav's gutter padding.
    useEffect(() => {
        const nav = tabsRef.current;
        const current = nav?.querySelector<HTMLElement>(
            '[aria-current="page"]',
        );

        if (!nav || !current) {
            return;
        }

        const navBox = nav.getBoundingClientRect();
        const tabBox = current.getBoundingClientRect();

        if (tabBox.left < navBox.left || tabBox.right > navBox.right) {
            const gutter = parseFloat(getComputedStyle(nav).paddingLeft);

            nav.scrollLeft += tabBox.left - navBox.left - gutter;
        }
    }, [status, completed]);

    const tabs: LibraryTab[] = [
        {
            id: 'all',
            label: t('library.all'),
            count: counts.all,
            query: {},
            current: status === null && !completed,
            marker: null,
        },
        ...GAME_STATUSES.map((value) => ({
            id: value,
            label: t(`library.statuses.${value}`),
            count: counts[value],
            query: { status: value },
            current: status === value && !completed,
            marker: (
                <span
                    aria-hidden="true"
                    className={cn('size-2 rounded-full', STATUS_INK[value].dot)}
                />
            ),
        })),
        {
            id: 'completed',
            label: t('library.completionist'),
            count: counts.completed,
            query: { completed: 1 },
            current: completed,
            marker: (
                <TrophyIcon
                    filled
                    aria-hidden="true"
                    className="size-3.5 text-gold"
                />
            ),
        },
    ];

    const sortedDate = sort.startsWith('started')
        ? 'started'
        : sort.startsWith('finished')
          ? 'finished'
          : null;

    const currentTab = tabs.find((tab) => tab.current) ?? tabs[0];

    function visit(query: RouteQueryOptions['query']): void {
        router.get(
            libraryRoute(query).url,
            {},
            { preserveScroll: true, replace: true },
        );
    }

    function changeSort(next: LibrarySort): void {
        visit({
            ...currentTab.query,
            ...(next === DEFAULT_LIBRARY_SORT ? {} : { sort: next }),
            ...ratingQuery,
        });
    }

    function changeRating(next: string): void {
        visit({
            ...currentTab.query,
            ...sortQuery,
            ...(next === '' ? {} : { rating: Number(next) }),
        });
    }

    // Clearing the rating keeps the tab and the order, like the select's "Todas".
    const withoutRating = libraryRoute({ ...currentTab.query, ...sortQuery });

    return (
        <AppLayout>
            <Head title={title} />
            <header className="flex items-baseline justify-between gap-4">
                <h1 className="font-marquee text-[1.7rem] leading-tight sm:text-5xl">
                    {title}
                </h1>
                <span className="font-score text-3xl text-ink-faint sm:text-5xl">
                    {counts.all}
                </span>
            </header>

            <nav
                ref={tabsRef}
                className="-mx-4 mt-5 flex [scrollbar-width:none] gap-2 overflow-x-auto overscroll-x-contain px-4 py-1 sm:-mx-6 sm:px-6 lg:-mx-1 lg:flex-wrap lg:px-1"
                aria-label={t('library.status_label')}
            >
                {tabs.map((tab) => (
                    <Link
                        key={tab.id}
                        href={libraryRoute({
                            ...tab.query,
                            ...sortQuery,
                            ...ratingQuery,
                        })}
                        aria-current={tab.current ? 'page' : undefined}
                        preserveScroll
                        className={pillClass(tab.current)}
                    >
                        {tab.marker}
                        {/* Baseline, not centre: the smaller count would float above the label. */}
                        <span className="inline-flex items-baseline gap-2">
                            {tab.label}
                            <span className="font-score text-xs opacity-60">
                                {tab.count}
                            </span>
                        </span>
                    </Link>
                ))}
            </nav>

            <div className="flex items-center justify-end gap-3 border-b border-rule py-4 sm:gap-6">
                <label className="flex shrink-0 items-center gap-3 text-sm font-semibold text-ink-muted">
                    <span>{t('library.rating_filter_label')}</span>
                    <Select
                        value={rating === null ? '' : String(rating)}
                        onChange={(event) => changeRating(event.target.value)}
                        className="mt-0 h-10 w-28"
                    >
                        <option value="">
                            {t('library.rating_filter_all')}
                        </option>
                        {RATINGS.map((value) => (
                            <option key={value} value={value}>
                                {formatScore(value)}
                            </option>
                        ))}
                    </Select>
                </label>
                <label className="flex min-w-0 flex-1 items-center justify-end gap-3 text-sm font-semibold text-ink-muted sm:flex-none">
                    <span className="max-sm:sr-only">
                        {t('library.sort_label')}
                    </span>
                    <Select
                        value={sort}
                        onChange={(event) =>
                            changeSort(event.target.value as LibrarySort)
                        }
                        wrapperClassName="min-w-0 flex-1 sm:flex-none"
                        className="mt-0 h-10 sm:min-w-60"
                    >
                        {LIBRARY_SORTS.map((value) => (
                            <option key={value} value={value}>
                                {t(`library.sorts.${value}`)}
                            </option>
                        ))}
                    </Select>
                </label>
            </div>

            {entries.length === 0 ? (
                <LibraryEmpty
                    owner={isOwn ? null : `@${owner.username}`}
                    completed={completed}
                    rating={rating}
                    tab={currentTab.id === 'all' ? null : currentTab.label}
                    clearRatingHref={withoutRating}
                />
            ) : (
                <ul>
                    {entries.map((entry) => (
                        <GameRow
                            key={entry.id}
                            entry={entry}
                            sortedBy={sortedDate}
                        />
                    ))}
                </ul>
            )}

            <PaginationNav pagination={pagination} />
        </AppLayout>
    );
}

/** Highest first: the filter is mostly used to find the best ones. */
const RATINGS = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

interface LibraryTab {
    id: string;
    label: string;
    count: number;
    query: RouteQueryOptions['query'];
    current: boolean;
    /** Status dot or trophy shown before the label. */
    marker: ReactNode;
}

/**
 * `owner` is the other user's @username, or null when it's your own.
 * `tab` is the current tab's label, or null on "Todos".
 */
function LibraryEmpty({
    owner,
    completed,
    rating,
    tab,
    clearRatingHref,
}: {
    owner: string | null;
    completed: boolean;
    rating: number | null;
    tab: string | null;
    clearRatingHref: RouteDefinition<'get'>;
}) {
    const { t } = useTranslation();

    // The filter emptied the list, not the library: say so and offer the way back.
    if (rating !== null) {
        const score = formatScore(rating);

        return (
            <div className="mt-8 flex flex-col items-center rounded-xl border border-dashed border-rule-strong px-6 py-12 text-center">
                <LibraryIcon className="size-9 text-ink-faint" />
                <p className="mt-4 max-w-sm text-ink-muted">
                    {tab === null
                        ? t('library.empty_rating', { score })
                        : t('library.empty_rating_in', { score, tab })}
                </p>
                <Link
                    href={clearRatingHref}
                    preserveScroll
                    className={buttonClass('secondary', 'md', 'mt-6')}
                >
                    <CloseIcon className="size-[18px]" />
                    {t('library.rating_filter_clear')}
                </Link>
            </div>
        );
    }

    const message = completed
        ? owner === null
            ? t('library.empty_completed')
            : t('library.empty_completed_of', { name: owner })
        : owner === null
          ? t('library.empty')
          : t('library.empty_of', { name: owner });
    // Games reach 100% from their own page, not from search.
    const showSearch = owner === null && !completed;

    return (
        <div className="mt-8 flex flex-col items-center rounded-xl border border-dashed border-rule-strong px-6 py-12 text-center">
            {completed ? (
                <TrophyIcon className="size-9 text-ink-faint" />
            ) : (
                <LibraryIcon className="size-9 text-ink-faint" />
            )}
            <p className="mt-4 max-w-sm text-ink-muted">{message}</p>
            {showSearch && (
                <Link
                    href={search()}
                    className={buttonClass('primary', 'md', 'mt-6')}
                >
                    <SearchIcon className="size-[18px]" />
                    {t('games.search.nav')}
                </Link>
            )}
        </div>
    );
}
