import { Head, Link, router } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import AppLayout from '@/components/app-layout';
import GameResult from '@/components/game-result';
import { CloseIcon, SearchIcon } from '@/components/icons';
import Notice from '@/components/notice';
import { useTranslation } from '@/lib/i18n';
import { carrySticker } from '@/lib/sticker-motion';
import {
    emptyClass,
    fieldClass,
    iconButtonClass,
    pageTitleClass,
    rowClass,
} from '@/lib/ui';
import { cn } from '@/lib/utils';
import { search, show } from '@/routes/games';
import type { GameSummary } from '@/types/games';

interface GameSearchProps {
    query: string;
    results: GameSummary[];
    failed: boolean;
    minLength: number;
}

const DEBOUNCE_MS = 300;
const SKELETON_ROWS = 4;

export default function GameSearch({
    query,
    results,
    failed,
    minLength,
}: GameSearchProps) {
    const { t } = useTranslation();
    const inputRef = useRef<HTMLInputElement>(null);
    const [term, setTerm] = useState(query);
    const [searching, setSearching] = useState(false);

    function runSearch(value: string): void {
        const trimmed = value.trim();

        router.get(search.url(), trimmed === '' ? {} : { q: trimmed }, {
            only: ['query', 'results', 'failed'],
            preserveState: true,
            preserveScroll: true,
            replace: true,
            onStart: () => setSearching(true),
            onFinish: () => setSearching(false),
        });
    }

    useEffect(() => {
        const trimmed = term.trim();

        if (
            trimmed === query ||
            (trimmed !== '' && trimmed.length < minLength)
        ) {
            return;
        }

        const handle = setTimeout(() => runSearch(trimmed), DEBOUNCE_MS);

        return () => clearTimeout(handle);
    }, [term, query, minLength]);

    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        runSearch(term);
    }

    const showEmpty =
        !failed &&
        !searching &&
        query.length >= minLength &&
        results.length === 0;
    const showSkeleton = searching && results.length === 0;

    return (
        <AppLayout
            band={
                <>
                    <h1 className={pageTitleClass}>
                        {t('games.search.title')}
                    </h1>

                    <form
                        onSubmit={submit}
                        role="search"
                        className="mt-5 max-w-3xl"
                    >
                        <label htmlFor="game-search" className="sr-only">
                            {t('games.search.label')}
                        </label>
                        <div className="group relative">
                            <SearchIcon
                                className={cn(
                                    'sheet pointer-events-none absolute top-1/2 left-4 z-1 size-5 -translate-y-1/2 text-ink-muted transition-colors duration-150 group-focus-within:text-ink',
                                    searching && 'animate-pulse text-ink',
                                )}
                            />
                            <input
                                ref={inputRef}
                                id="game-search"
                                type="search"
                                value={term}
                                onChange={(event) =>
                                    setTerm(event.target.value)
                                }
                                placeholder={t('games.search.placeholder')}
                                autoComplete="off"
                                enterKeyHint="search"
                                autoFocus
                                className={cn(
                                    fieldClass,
                                    'mt-0 h-15 pl-13 text-xl [&::-webkit-search-cancel-button]:appearance-none',
                                    term !== '' && 'pr-14',
                                )}
                            />
                            {term !== '' && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setTerm('');
                                        inputRef.current?.focus();
                                    }}
                                    aria-label={t('games.search.clear')}
                                    className={cn(
                                        iconButtonClass,
                                        // On the white field: the band's white focus ring
                                        // wouldn't show.
                                        'sheet text-ink-muted outline-accent hover:text-ink',
                                        'absolute top-2 right-2',
                                    )}
                                >
                                    <CloseIcon className="size-5" />
                                </button>
                            )}
                        </div>
                        <p
                            className="mt-2 min-h-6 text-ink-muted"
                            aria-live="polite"
                        >
                            {searching
                                ? t('games.search.searching')
                                : term.trim().length < minLength &&
                                  t('games.search.hint', { min: minLength })}
                        </p>
                    </form>
                </>
            }
        >
            <Head title={t('games.search.title')} />
            {failed && <Notice role="alert">{t('games.search.failed')}</Notice>}

            {showEmpty && (
                <p className={cn(emptyClass, 'wrap-anywhere')}>
                    {t('games.search.empty', { query })}
                </p>
            )}

            {showSkeleton ? (
                <SkeletonRows />
            ) : (
                <ul
                    className={cn(
                        'grid gap-2.5 transition-opacity duration-200 lg:grid-cols-2 lg:gap-3.5',
                        searching && 'opacity-50',
                    )}
                >
                    {results.map((game) => (
                        <ResultRow key={game.slug} game={game} />
                    ))}
                </ul>
            )}
        </AppLayout>
    );
}

function ResultRow({ game }: { game: GameSummary }) {
    return (
        <li
            className={cn(
                rowClass,
                'transition-shadow duration-150 hover:shadow-[0_8px_18px_-10px_rgb(11_18_56/0.5)]',
            )}
        >
            <Link
                href={show(game.slug)}
                viewTransition
                onClick={carrySticker}
                className="group flex w-full items-center gap-4 p-[5px] focus-visible:-outline-offset-3"
            >
                <GameResult game={game} />
            </Link>
        </li>
    );
}

function SkeletonRows() {
    return (
        <ul
            className="grid gap-2.5 lg:grid-cols-2 lg:gap-3.5"
            aria-hidden="true"
        >
            {Array.from({ length: SKELETON_ROWS }, (_, index) => (
                <li
                    key={index}
                    className={cn(
                        rowClass,
                        'animate-pulse items-center gap-4 p-[5px]',
                    )}
                >
                    <span className="aspect-3/4 w-14 shrink-0 rounded-[3px] bg-pale" />
                    <span className="flex-1 space-y-2">
                        <span className="block h-4 w-2/3 rounded bg-pale" />
                        <span className="block h-3 w-1/3 rounded bg-pale" />
                    </span>
                </li>
            ))}
        </ul>
    );
}
