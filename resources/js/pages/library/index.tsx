import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent, MouseEvent, ReactNode } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import AppLayout from '@/components/app-layout';
import GameRow from '@/components/game-row';
import { LIBRARY_CSV_ID } from '@/components/library-csv-panel';
import {
    CloseIcon,
    LibraryIcon,
    SearchIcon,
    SortDescendingIcon,
    TrophyIcon,
} from '@/components/icons';
import PaginationNav from '@/components/pagination-nav';
import { formatScore } from '@/components/score';
import Select from '@/components/select';
import type { Pagination } from '@/components/pagination-nav';
import { useTranslation } from '@/lib/i18n';
import { filtersQuery, useLibraryFilters } from '@/lib/library-filters';
import type { LibraryFilters } from '@/lib/library-filters';
import { STATUS_INK } from '@/lib/status';
import { buttonClass, fieldClass, pillClass } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { search } from '@/routes/games';
import { index, show } from '@/routes/library';
import { profile } from '@/routes/settings';
import type {
    GameStatus,
    LibraryEntry,
    LibrarySort,
    SortDefaults,
    SortDirection,
} from '@/types/library';
import type { RouteDefinition, RouteQueryOptions } from '@/wayfinder';
import { GAME_STATUSES, LIBRARY_SORTS } from '@/types/library';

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
    /** Title search, trimmed; null when there is none. The counts follow it. */
    q: string | null;
    sort: LibrarySort;
    /** Always resolved: the sort's default when the URL has no ?dir=. */
    dir: SortDirection;
    sortDefaults: SortDefaults;
    counts: Record<GameStatus | 'all' | 'completed', number>;
    entries: LibraryEntry[];
    pagination: Pagination;
}

export default function LibraryPage({
    owner,
    status,
    completed,
    rating,
    q,
    sort,
    dir,
    sortDefaults,
    counts,
    entries,
    pagination,
}: LibraryPageProps) {
    const { t, tc } = useTranslation();
    const { auth } = usePage().props;
    const isOwn = auth.user?.username === owner.username;
    const title = isOwn
        ? t('library.title')
        : t('library.title_of', { name: `@${owner.username}` });
    // Tabs, sort (with its direction), rating and search stay on the
    // library being looked at, and each keeps the others: switching tab keeps the order, the rating
    // and the search, re-sorting keeps the tab, and so on. No `page`: any
    // change starts again from the first page.
    const libraryRoute = (filters: LibraryFilters, term: string) => {
        const query = filtersQuery(filters, term, sortDefaults);

        return isOwn ? index({ query }) : show(owner.username, { query });
    };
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

    const sortedDate = sort === 'started' || sort === 'finished' ? sort : null;

    const currentTab = tabs.find((tab) => tab.current) ?? tabs[0];

    // The search field: filters as you type (debounced), Enter sends at once.
    // State is preserved so the field keeps focus and what's being typed.
    const searchRef = useRef<HTMLInputElement>(null);
    const {
        term,
        setTerm,
        liveTerm,
        requested,
        searching,
        applyFilters,
        flipDirection,
        searchNow,
    } = useLibraryFilters({
        status,
        completed,
        sort,
        dir,
        sortDefaults,
        rating,
        q,
        libraryRoute,
    });
    const directionWording = (
        ofSort: LibrarySort,
        ofDir: SortDirection,
    ): string =>
        t(`library.sort_directions.${SORT_DIRECTION_WORDING[ofSort]}.${ofDir}`);
    const directionLabel = directionWording(requested.sort, requested.dir);

    // The direction key is named after the order, and screen readers don't
    // re-read the name of the focused element when it changes: once a flip
    // lands, the page's live region says the new order. Anything else that
    // lands (a search, a tab, the rating, another sort) hands the region
    // back to the search count; this effect runs first so a sort change
    // also drops a flip still on its way.
    const flipPendingRef = useRef(false);
    const [orderAnnouncement, setOrderAnnouncement] = useState<string | null>(
        null,
    );

    useEffect(() => {
        flipPendingRef.current = false;
        setOrderAnnouncement(null);
    }, [q, status, completed, rating, sort]);

    useEffect(() => {
        if (flipPendingRef.current) {
            flipPendingRef.current = false;
            setOrderAnnouncement(directionWording(sort, dir));
        }
    }, [sort, dir]);

    function flipOrder(): void {
        flipPendingRef.current = true;
        flipDirection();
    }

    function clearRating(): void {
        applyFilters({ rating: null });
        // The button goes away with the empty state: keep focus on the
        // filter it just reset.
        document.getElementById(RATING_SELECT_ID)?.focus();
    }

    function submitSearch(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        searchNow(liveTerm);
    }

    function clearSearch(): void {
        setTerm('');
        searchRef.current?.focus();
        searchNow('');
    }

    function searchKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
        // Firefox doesn't clear search fields on Escape; the others do.
        if (event.key === 'Escape' && term !== '') {
            event.preventDefault();
            clearSearch();
        }
    }

    // Hrefs are built from the props plus the field as typed (the same on
    // the server and on first render, where the field holds `q`).
    const shown: LibraryFilters = {
        tab: currentTab.query,
        sort,
        dir,
        rating,
    };
    // Clearing the rating keeps the tab, the order and the search, like the
    // select's "Todas"; clearing the search keeps the tab, order and rating.
    const withoutRating = libraryRoute({ ...shown, rating: null }, liveTerm);
    const withoutSearch = libraryRoute(shown, '');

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
                        href={libraryRoute(
                            { ...shown, tab: tab.query },
                            liveTerm,
                        )}
                        onClick={onPlainClick(() =>
                            applyFilters({ tab: tab.query }, { push: true }),
                        )}
                        aria-current={tab.current ? 'page' : undefined}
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

            {/* Search gets its own full-width row below lg (the selects row is
                already full on phones); from lg it shares the row, on the left. */}
            <div className="flex flex-col gap-3 border-b border-rule py-4 lg:flex-row lg:items-center lg:gap-6">
                <form
                    role="search"
                    onSubmit={submitSearch}
                    className="min-w-0 lg:max-w-sm lg:flex-1"
                >
                    <label htmlFor="library-search" className="sr-only">
                        {t('library.search_label')}
                    </label>
                    <div className="group relative">
                        <SearchIcon
                            className={cn(
                                'pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2 text-ink-faint transition-colors duration-150 group-focus-within:text-gold',
                                searching &&
                                    'animate-pulse text-gold motion-reduce:animate-none',
                            )}
                        />
                        <input
                            ref={searchRef}
                            id="library-search"
                            type="search"
                            value={term}
                            onChange={(event) => setTerm(event.target.value)}
                            onKeyDown={searchKeyDown}
                            placeholder={t('library.search_placeholder')}
                            maxLength={SEARCH_MAX_LENGTH}
                            autoComplete="off"
                            spellCheck={false}
                            enterKeyHint="search"
                            className={cn(
                                fieldClass,
                                'mt-0 h-10 truncate pl-10 [&::-webkit-search-cancel-button]:appearance-none',
                                term !== '' && 'pr-11',
                            )}
                        />
                        {term !== '' && (
                            <button
                                type="button"
                                onClick={clearSearch}
                                aria-label={t('library.search_clear')}
                                className="absolute top-1/2 right-0.5 grid size-9 -translate-y-1/2 place-items-center rounded-md text-ink-muted transition-colors duration-150 hover:bg-cabinet-high hover:text-ink"
                            >
                                <CloseIcon className="size-4" />
                            </button>
                        )}
                    </div>
                </form>
                {/* One row from 375px up; on narrower phones the sort group
                    (select + direction key) wraps below "Nota" at full width
                    rather than squeezing the criterion out of its select. */}
                <div className="flex flex-wrap items-center justify-end gap-3 sm:flex-nowrap sm:gap-6 lg:ml-auto">
                    <label className="flex shrink-0 items-center gap-3 text-sm font-semibold text-ink-muted">
                        <span>{t('library.rating_filter_label')}</span>
                        <Select
                            id={RATING_SELECT_ID}
                            value={
                                requested.rating === null
                                    ? ''
                                    : String(requested.rating)
                            }
                            onChange={(event) =>
                                applyFilters({
                                    rating:
                                        event.target.value === ''
                                            ? null
                                            : Number(event.target.value),
                                })
                            }
                            className="mt-0 h-10 w-24 pr-9"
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
                    <div
                        role="group"
                        aria-labelledby={SORT_LABEL_ID}
                        className="flex min-w-0 flex-[1_1_11.5rem] items-center justify-end gap-2 sm:flex-none"
                    >
                        <label
                            htmlFor={SORT_SELECT_ID}
                            id={SORT_LABEL_ID}
                            className="mr-1 shrink-0 text-sm font-semibold text-ink-muted max-sm:sr-only"
                        >
                            {t('library.sort_label')}
                        </label>
                        <Select
                            id={SORT_SELECT_ID}
                            value={requested.sort}
                            onChange={(event) =>
                                applyFilters({
                                    sort: event.target.value as LibrarySort,
                                })
                            }
                            wrapperClassName="min-w-0 flex-1 sm:w-44 sm:flex-none"
                            className="mt-0 h-10 truncate pr-9"
                        >
                            {LIBRARY_SORTS.map((value) => (
                                <option key={value} value={value}>
                                    {t(`library.sorts.${value}`)}
                                </option>
                            ))}
                        </Select>
                        {/* Named after the order on screen now, not the action:
                            aria-pressed would need an "on" state, and which
                            direction is the default changes with the sort.
                            The hint says what pressing does; the live region
                            below says the order it landed on. */}
                        <button
                            type="button"
                            onClick={flipOrder}
                            aria-label={directionLabel}
                            aria-describedby={SORT_DIRECTION_HINT_ID}
                            title={directionLabel}
                            className="grid size-10 shrink-0 place-items-center rounded-md border border-rule-strong bg-cabinet text-ink-muted transition-[color,border-color,transform] duration-150 ease-out outline-none select-none hover:border-ink-faint hover:text-ink focus-visible:border-gold focus-visible:ring-3 focus-visible:ring-gold/20 active:scale-[0.97]"
                        >
                            <SortDescendingIcon
                                className={cn(
                                    'size-5 transition-transform duration-200 ease-out-expo motion-reduce:transition-none',
                                    requested.dir === 'asc' && '-scale-y-100',
                                )}
                            />
                        </button>
                        <span id={SORT_DIRECTION_HINT_ID} hidden>
                            {t('library.sort_direction_hint')}
                        </span>
                    </div>
                </div>
                {/* One polite region for the whole filter bar: the search
                    count, or the new order right after a direction flip. */}
                <p aria-live="polite" className="sr-only">
                    {orderAnnouncement ??
                        (q === null
                            ? ''
                            : tc('library.search_results', currentTab.count, {
                                  query: q,
                              }))}
                </p>
            </div>

            {entries.length === 0 ? (
                <LibraryEmpty
                    owner={isOwn ? null : `@${owner.username}`}
                    libraryEmpty={GAME_STATUSES.every(
                        (value) => counts[value] === 0,
                    )}
                    completed={completed}
                    rating={rating}
                    query={q}
                    tab={currentTab.id === 'all' ? null : currentTab.label}
                    clearRatingHref={withoutRating}
                    onClearRating={onPlainClick(clearRating)}
                    clearSearchHref={withoutSearch}
                    onClearSearch={onPlainClick(clearSearch)}
                />
            ) : (
                <ul
                    className={cn(
                        'transition-opacity duration-200',
                        searching && 'opacity-50',
                    )}
                >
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

const RATING_SELECT_ID = 'library-rating';
const SORT_SELECT_ID = 'library-sort';
const SORT_LABEL_ID = 'library-sort-label';
const SORT_DIRECTION_HINT_ID = 'library-sort-direction-hint';

/** Which wording names each sort's direction (`library.sort_directions.*`). */
const SORT_DIRECTION_WORDING: Record<LibrarySort, 'date' | 'rating' | 'title'> =
    {
        recent: 'date',
        added: 'date',
        started: 'date',
        finished: 'date',
        rating: 'rating',
        title: 'title',
        release: 'date',
    };

// Mirrors App\Http\Requests\Library\ShowLibraryRequest::SEARCH_MAX_LENGTH.
const SEARCH_MAX_LENGTH = 100;

/** Highest first: the filter is mostly used to find the best ones. */
const RATINGS = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

// Links keep a real href (new tab, copy link) and only plain clicks are
// taken over, so they go through applyFilters.
function onPlainClick(action: () => void) {
    return (event: MouseEvent): void => {
        if (
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
        ) {
            return;
        }

        event.preventDefault();
        action();
    };
}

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
    libraryEmpty,
    completed,
    rating,
    query,
    tab,
    clearRatingHref,
    onClearRating,
    clearSearchHref,
    onClearSearch,
}: {
    owner: string | null;
    /** No game in any status (only meaningful without rating or search). */
    libraryEmpty: boolean;
    completed: boolean;
    rating: number | null;
    query: string | null;
    tab: string | null;
    clearRatingHref: RouteDefinition<'get'>;
    onClearRating: (event: MouseEvent) => void;
    clearSearchHref: RouteDefinition<'get'>;
    onClearSearch: (event: MouseEvent) => void;
}) {
    const { t } = useTranslation();

    // A filter emptied the list, not the library: say which, and offer a
    // way back from each one that's on (search first: it's the one typed).
    if (rating !== null || query !== null) {
        const score = rating === null ? '' : formatScore(rating);
        const key = [
            'library.empty',
            query === null ? '' : '_search',
            rating === null ? '' : '_rating',
            tab === null ? '' : '_in',
        ].join('');
        const Icon = query === null ? LibraryIcon : SearchIcon;

        return (
            <div className="mt-8 flex flex-col items-center rounded-xl border border-dashed border-rule-strong px-6 py-12 text-center">
                <Icon className="size-9 text-ink-faint" />
                <p className="mt-4 max-w-sm wrap-anywhere text-ink-muted">
                    {/* The typed term goes last: see translate(). */}
                    {t(key, { score, tab: tab ?? '', query: query ?? '' })}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                    {query !== null && (
                        <Link
                            href={clearSearchHref}
                            onClick={onClearSearch}
                            className={buttonClass('secondary', 'md')}
                        >
                            <CloseIcon className="size-[18px]" />
                            {t('library.search_clear')}
                        </Link>
                    )}
                    {rating !== null && (
                        <Link
                            href={clearRatingHref}
                            onClick={onClearRating}
                            className={buttonClass('secondary', 'md')}
                        >
                            <CloseIcon className="size-[18px]" />
                            {t('library.rating_filter_clear')}
                        </Link>
                    )}
                </div>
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
            {showSearch && libraryEmpty && (
                <p className="mt-5 max-w-sm text-sm text-balance text-ink-muted">
                    {t('library.empty_import_lead')}{' '}
                    <Link
                        href={`${profile.url()}#${LIBRARY_CSV_ID}`}
                        className="rounded-sm font-medium text-ink underline decoration-rule-strong underline-offset-3 transition-colors hover:decoration-ink-muted"
                    >
                        {t('library.empty_import_link')}
                    </Link>
                </p>
            )}
        </div>
    );
}
