import { Head, Link, router } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import AppLayout from '@/components/app-layout';
import GameResult from '@/components/game-result';
import { SearchIcon } from '@/components/icons';
import Notice from '@/components/notice';
import { useTranslation } from '@/lib/i18n';
import { carrySticker } from '@/lib/sticker-motion';
import { emptyClass, fieldClass, pageTitleClass } from '@/lib/ui';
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
        <AppLayout>
            <Head title={t('games.search.title')} />
            <section className="mx-auto max-w-3xl">
                <h1 className={pageTitleClass}>{t('games.search.title')}</h1>

                <form onSubmit={submit} role="search" className="mt-8">
                    <label htmlFor="game-search" className="sr-only">
                        {t('games.search.label')}
                    </label>
                    <div className="group relative">
                        <SearchIcon
                            className={cn(
                                'pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-muted transition-colors duration-150 group-focus-within:text-accent',
                                searching && 'animate-pulse text-accent',
                            )}
                        />
                        <input
                            id="game-search"
                            type="search"
                            value={term}
                            onChange={(event) => setTerm(event.target.value)}
                            placeholder={t('games.search.placeholder')}
                            autoComplete="off"
                            enterKeyHint="search"
                            autoFocus
                            className={cn(
                                fieldClass,
                                'mt-0 h-14 pl-12 text-lg',
                            )}
                        />
                    </div>
                    <p className="mt-2 text-ink-muted" aria-live="polite">
                        {searching
                            ? t('games.search.searching')
                            : t('games.search.hint', { min: minLength })}
                    </p>
                </form>

                {failed && (
                    <Notice role="alert" className="mt-6">
                        {t('games.search.failed')}
                    </Notice>
                )}

                {showEmpty && (
                    <p className={cn(emptyClass, 'mt-8 wrap-anywhere')}>
                        {t('games.search.empty', { query })}
                    </p>
                )}

                {showSkeleton ? (
                    <SkeletonRows />
                ) : (
                    <ul
                        className={cn(
                            'mt-6 transition-opacity duration-200',
                            searching && 'opacity-50',
                        )}
                    >
                        {results.map((game) => (
                            <ResultRow key={game.slug} game={game} />
                        ))}
                    </ul>
                )}
            </section>
        </AppLayout>
    );
}

function ResultRow({ game }: { game: GameSummary }) {
    return (
        <li>
            <Link
                href={show(game.slug)}
                viewTransition
                onClick={carrySticker}
                className="group flex items-center gap-5 py-2.5"
            >
                <GameResult game={game} />
            </Link>
        </li>
    );
}

function SkeletonRows() {
    return (
        <ul className="mt-6" aria-hidden="true">
            {Array.from({ length: SKELETON_ROWS }, (_, index) => (
                <li
                    key={index}
                    className="flex animate-pulse items-center gap-5 py-2.5"
                >
                    <span className="aspect-[278/388] w-16 rounded-[5px] border-2 border-dashed border-line" />
                    <span className="flex-1 space-y-2">
                        <span className="block h-4 w-2/3 rounded bg-blank" />
                        <span className="block h-3 w-1/3 rounded bg-blank" />
                    </span>
                </li>
            ))}
        </ul>
    );
}
