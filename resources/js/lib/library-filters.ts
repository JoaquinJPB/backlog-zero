import { useEffect, useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { router } from '@inertiajs/react';
import type {
    GameStatus,
    LibrarySort,
    SortDefaults,
    SortDirection,
} from '@/types/library';
import { DEFAULT_LIBRARY_SORT } from '@/types/library';
import type { RouteDefinition, RouteQueryOptions } from '@/wayfinder';

/*
 * The library page's search and filter state: the search field (debounced
 * as you type, immediate on Enter / clear) and the tab, sort, direction and
 * rating changes, all sent as partial Inertia visits that preserve state and
 * scroll.
 *
 * Invariants a change here must keep:
 *
 * - Refs, and why each exists:
 *   - `timerRef`: the debounce timer waiting to send the typed term. Every
 *     visit made here (and any real navigation away, see `launchingRef`)
 *     clears it first: a timer firing later would start a visit with stale
 *     filters and cancel the one in flight.
 *   - `launchingRef`: true only while `visitLibrary` is inside `router.get`,
 *     so the global `before` listener can tell our own visits from other
 *     navigations. It relies on Inertia firing `before` synchronously inside
 *     `router.get`; if that ever becomes async, our own visits would clear
 *     the timer too (harmless) but leaving the page would still work.
 *   - `filtersRef`: the tab, sort, direction and rating last asked for. A
 *     timer that fires, or a second change made before the first lands,
 *     builds on this, never on the props of the render it came from (they
 *     can be a visit behind). `requested` mirrors it as state so the selects
 *     and the direction button show it.
 *   - `shownRef`: the filters on screen (the latest props). A visit that
 *     fails or is dropped falls back to these.
 *   - `sentRef`: the last term asked for (on screen or on its way). A
 *     response for it never overwrites the field, and it's never asked for
 *     twice in a row. It's set *before* `visitLibrary`, so the debounce
 *     effect and the `[q]` effect see the new term while the visit runs.
 *   - `visitRef`: counts our visits. It's bumped *before* `router.get`, so a
 *     callback of any older visit never counts as the latest one and leaves
 *     the filters and `inFlightTermRef` alone (the newer visit owns them).
 *   - `inFlightTermRef`: the term of our latest visit once it has started
 *     and until it finishes or is cancelled; lets `searchNow` re-ask a term
 *     whose request never arrived.
 *
 * - Sort and direction: changing the sort without a direction resets it to
 *   that sort's default (`sortDefaults`), and the URL only carries `dir` when
 *   it differs from that default, like `sort` only when it isn't `recent`.
 *
 * - Restoring on failure: `onCancel`, `onError`, `onHttpException` and
 *   `onNetworkError` put `requested` back to `shownRef`, but only for the
 *   latest visit. `onFinish` / `onCancel` clear `inFlightTermRef`, also only
 *   for the latest visit.
 *
 * - Back/forward remounts the page: Inertia 3's `handlePopstateEvent` sets
 *   the page with `preserveState: false`, so all of this starts fresh from
 *   the props. The props effect and the `[q]` effect therefore only matter
 *   for responses to our own visits: the props effect adopts what landed,
 *   and the `[q]` effect only acts when a response carries a different `q`
 *   than the one sent (a validation redirect back, or an interrupted visit
 *   whose response was still applied).
 */

const SEARCH_DEBOUNCE_MS = 300;

/**
 * The tab, sort, direction and rating a library URL is built from (the
 * search aside). `dir` is always resolved, never "the default".
 */
export interface LibraryFilters {
    tab: RouteQueryOptions['query'];
    sort: LibrarySort;
    dir: SortDirection;
    rating: number | null;
}

export function filtersQuery(
    { tab, sort, dir, rating }: LibraryFilters,
    term: string,
    sortDefaults: SortDefaults,
): RouteQueryOptions['query'] {
    return {
        ...tab,
        ...(sort === DEFAULT_LIBRARY_SORT ? {} : { sort }),
        ...(dir === sortDefaults[sort] ? {} : { dir }),
        ...(rating === null ? {} : { rating }),
        ...(term === '' ? {} : { q: term }),
    };
}

/** The query of the tab these props are on (see the page's tabs list). */
function tabQuery(
    status: GameStatus | null,
    completed: boolean,
): RouteQueryOptions['query'] {
    if (completed) {
        return { completed: 1 };
    }

    return status === null ? {} : { status };
}

interface UseLibraryFiltersOptions {
    status: GameStatus | null;
    completed: boolean;
    sort: LibrarySort;
    dir: SortDirection;
    /** Each sort's direction when none is asked for. */
    sortDefaults: SortDefaults;
    rating: number | null;
    q: string | null;
    /** The URL of the library being looked at with these filters and term. */
    libraryRoute: (
        filters: LibraryFilters,
        term: string,
    ) => RouteDefinition<'get'>;
}

interface LibraryFiltersApi {
    /** The search field as typed. */
    term: string;
    setTerm: Dispatch<SetStateAction<string>>;
    /** `term` trimmed: what a search or filter change sends. */
    liveTerm: string;
    /** The tab, sort, direction and rating last asked for (what the
     * selects and the direction button show). */
    requested: LibraryFilters;
    /** A search of ours is on its way. */
    searching: boolean;
    /** Changes tab, sort, direction or rating, keeping the rest and the
     * typed term. A new sort without a `dir` takes that sort's default. */
    applyFilters: (
        change: Partial<LibraryFilters>,
        options?: { push?: boolean },
    ) => void;
    /** Flips the direction last asked for (not the one on screen, which
     * can be a visit behind), keeping everything else. */
    flipDirection: () => void;
    /** Searches `next` now, skipping the debounce (Enter, clear). */
    searchNow: (next: string) => void;
}

export function useLibraryFilters({
    status,
    completed,
    sort,
    dir,
    sortDefaults,
    rating,
    q,
    libraryRoute,
}: UseLibraryFiltersOptions): LibraryFiltersApi {
    const [term, setTerm] = useState(q ?? '');
    const liveTerm = term.trim();
    const sentRef = useRef(q ?? '');
    const [searching, setSearching] = useState(false);
    const timerRef = useRef<number | null>(null);
    const filtersRef = useRef<LibraryFilters>({
        tab: tabQuery(status, completed),
        sort,
        dir,
        rating,
    });
    const [requested, setRequested] = useState<LibraryFilters>(
        filtersRef.current,
    );
    const shownRef = useRef<LibraryFilters>(filtersRef.current);
    const visitRef = useRef(0);
    const launchingRef = useRef(false);
    const inFlightTermRef = useRef<string | null>(null);

    function requestFilters(filters: LibraryFilters): void {
        filtersRef.current = filters;
        setRequested(filters);
    }

    // Props only change when a response to one of our visits lands (back
    // and forward remount the page): then they're what's on screen and
    // what the next visit builds on.
    useEffect(() => {
        const onScreen = {
            tab: tabQuery(status, completed),
            sort,
            dir,
            rating,
        };

        shownRef.current = onScreen;
        requestFilters(onScreen);
    }, [status, completed, sort, dir, rating]);

    function cancelPendingSearch(): void {
        if (timerRef.current !== null) {
            window.clearTimeout(timerRef.current);
            timerRef.current = null;
        }
    }

    // Leaving the page (a header link, a game, pagination) while a typed
    // search waits: the page stays mounted until that response arrives, and
    // the timer firing meanwhile would cancel the navigation. Prefetches and
    // async reloads don't navigate, so they leave the timer alone.
    useEffect(
        () =>
            router.on('before', (event) => {
                const { visit } = event.detail;

                if (!launchingRef.current && !visit.prefetch && !visit.async) {
                    cancelPendingSearch();
                }
            }),
        [],
    );

    // Every library visit made here: the same state and scroll handling,
    // and when it fails or is dropped without a newer one of ours taking
    // over, the filters asked for go back to the ones on screen.
    function visitLibrary(
        filters: LibraryFilters,
        next: string,
        {
            push = false,
            onStart,
            onFinish,
        }: { push?: boolean; onStart?: () => void; onFinish?: () => void } = {},
    ): void {
        visitRef.current += 1;
        const id = visitRef.current;
        const isLatest = () => visitRef.current === id;
        const settle = () => {
            if (isLatest()) {
                inFlightTermRef.current = null;
            }
        };
        const restore = () => {
            if (isLatest()) {
                requestFilters(shownRef.current);
            }
        };

        launchingRef.current = true;

        try {
            router.get(
                libraryRoute(filters, next).url,
                {},
                {
                    preserveState: true,
                    preserveScroll: true,
                    replace: !push,
                    onStart: () => {
                        inFlightTermRef.current = next;
                        onStart?.();
                    },
                    onFinish: () => {
                        settle();
                        onFinish?.();
                    },
                    onCancel: () => {
                        settle();
                        restore();
                    },
                    onError: restore,
                    onHttpException: () => {
                        restore();
                    },
                    onNetworkError: () => {
                        restore();
                    },
                },
            );
        } finally {
            launchingRef.current = false;
        }
    }

    // Tab, sort, direction and rating changes (and "Quitar el filtro de
    // nota") take the field as typed, not the last search sent, and drop the
    // timer so it can't fire later with the old filters and cancel this
    // visit. State is preserved like a search's: anything typed while this
    // one is on its way stays in the field, and its search builds on these
    // filters.
    function applyFilters(
        change: Partial<LibraryFilters>,
        { push = false }: { push?: boolean } = {},
    ): void {
        cancelPendingSearch();
        const filters = { ...filtersRef.current, ...change };

        // A new sort starts from its own natural direction (A to Z, newest
        // first...), not the one the previous sort was flipped to.
        if (change.dir === undefined && change.sort !== undefined) {
            filters.dir = sortDefaults[change.sort];
        }

        requestFilters(filters);
        sentRef.current = liveTerm;
        // Any search on its way is cancelled by this visit.
        setSearching(false);
        visitLibrary(filters, liveTerm, { push });
    }

    function flipDirection(): void {
        applyFilters({
            dir: filtersRef.current.dir === 'asc' ? 'desc' : 'asc',
        });
    }

    function runSearch(next: string): void {
        cancelPendingSearch();
        sentRef.current = next;
        visitLibrary(filtersRef.current, next, {
            onStart: () => setSearching(true),
            // A visit replaced by a newer one finishes too: only the
            // latest one ends the busy state.
            onFinish: () => {
                if (sentRef.current === next) {
                    setSearching(false);
                }
            },
        });
    }

    // Also re-runs when a response lands, so a field edited back while that
    // request was on its way gets its own results.
    useEffect(() => {
        const next = term.trim();

        if (next === sentRef.current) {
            return;
        }

        const handle = window.setTimeout(() => {
            timerRef.current = null;

            // Enter may have sent it already while the timer was running.
            if (next !== sentRef.current) {
                runSearch(next);
            }
        }, SEARCH_DEBOUNCE_MS);
        timerRef.current = handle;

        return () => {
            window.clearTimeout(handle);

            if (timerRef.current === handle) {
                timerRef.current = null;
            }
        };
    }, [term, q]);

    // A response whose `q` isn't the one sent (a validation redirect back,
    // or an interrupted visit whose response was still applied): show it in
    // the field. Back/forward never gets here: it remounts the page.
    useEffect(() => {
        const current = q ?? '';

        if (current !== sentRef.current) {
            sentRef.current = current;
            setTerm(current);
        }
    }, [q]);

    // Enter and the clear button skip the debounce. They stay quiet when
    // that term is asked for and either on screen or on its way; a request
    // that never arrived (failed, cancelled) is asked for again.
    function searchNow(next: string): void {
        const asked = next === sentRef.current;

        if (asked && (next === (q ?? '') || inFlightTermRef.current === next)) {
            return;
        }

        runSearch(next);
    }

    return {
        term,
        setTerm,
        liveTerm,
        requested,
        searching,
        applyFilters,
        flipDirection,
        searchNow,
    };
}
