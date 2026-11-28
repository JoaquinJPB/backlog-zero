import { useEffect, useId, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { search } from '@/actions/App/Http/Controllers/Settings/FavoriteGamesController';
import GameCover from '@/components/game-cover';
import {
    AlertIcon,
    CheckIcon,
    CloseIcon,
    SearchIcon,
} from '@/components/icons';
import { useTranslation } from '@/lib/i18n';
import { panelClass } from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { GameSummary } from '@/types/games';

interface FavoriteGamePickerProps {
    open: boolean;
    searchMin: number;
    searchMax: number;
    /** Slugs already in the favourites: shown, but not pickable twice. */
    chosen: string[];
    onPick: (game: GameSummary) => void;
    onClose: () => void;
}

// Mirrors FavoriteGamesController::search().
interface SearchResponse {
    results: GameSummary[];
    failed: boolean;
}

const DEBOUNCE_MS = 300;

/**
 * Search dialog of the favourites editor. Same native <dialog> pattern as
 * ConfirmDialog; results come from a JSON endpoint so the settings form
 * underneath keeps its unsaved state.
 */
export default function FavoriteGamePicker({
    open,
    searchMin,
    searchMax,
    chosen,
    onPick,
    onClose,
}: FavoriteGamePickerProps) {
    const { t } = useTranslation();
    const dialogRef = useRef<HTMLDialogElement>(null);
    const titleId = useId();
    const inputId = useId();
    const [term, setTerm] = useState('');
    const [results, setResults] = useState<GameSummary[]>([]);
    const [searching, setSearching] = useState(false);
    const [failed, setFailed] = useState(false);
    const [searched, setSearched] = useState('');

    useEffect(() => {
        const dialog = dialogRef.current;

        if (dialog === null) {
            return;
        }

        if (open && !dialog.open) {
            dialog.showModal();
        } else if (!open && dialog.open) {
            dialog.close();
        }
    }, [open]);

    useEffect(() => {
        const query = term.trim();

        if (query.length < searchMin) {
            return;
        }

        const controller = new AbortController();
        const handle = setTimeout(() => {
            setSearching(true);
            fetch(search.url({ query: { q: query } }), {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            })
                .then(async (response) => {
                    if (!response.ok) {
                        throw new Error(`Search failed: ${response.status}`);
                    }

                    return (await response.json()) as SearchResponse;
                })
                .then((data) => {
                    setResults(data.results);
                    setFailed(data.failed);
                    setSearched(query);
                })
                .catch((error: unknown) => {
                    if (
                        error instanceof DOMException &&
                        error.name === 'AbortError'
                    ) {
                        return;
                    }

                    // Rate limit (429) or network: same "try later" note.
                    setResults([]);
                    setFailed(true);
                })
                .finally(() => {
                    if (!controller.signal.aborted) {
                        setSearching(false);
                    }
                });
        }, DEBOUNCE_MS);

        // An aborted request skips its `finally`, so `searching` stays on
        // while the next keystroke debounces (no flicker). Below the minimum
        // it's masked by `busy`; closing the dialog resets it.
        return () => {
            clearTimeout(handle);
            controller.abort();
        };
    }, [term, searchMin]);

    function closeOnBackdrop(event: MouseEvent<HTMLDialogElement>): void {
        if (event.target === event.currentTarget) {
            onClose();
        }
    }

    const tooShort = term.trim().length < searchMin;
    const busy = searching && !tooShort;
    const showEmpty =
        !tooShort &&
        !busy &&
        !failed &&
        searched !== '' &&
        results.length === 0;

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            onClick={closeOnBackdrop}
            // Every opening starts with an empty search.
            onClose={() => {
                setTerm('');
                setResults([]);
                setSearched('');
                setFailed(false);
                setSearching(false);
            }}
            className={cn(
                panelClass,
                'm-auto flex max-h-[min(40rem,calc(100dvh-2rem))] w-[calc(100%-2rem)] max-w-lg flex-col bg-cabinet-raised p-0 text-ink shadow-[0_30px_60px_-24px_rgb(0_0_0/0.9)]',
                'not-open:hidden backdrop:bg-cabinet/75 backdrop:backdrop-blur-sm open:animate-rise',
            )}
        >
            <div className="flex items-center justify-between gap-3 px-5 pt-5 sm:px-6">
                <h2 id={titleId} className="text-lg font-semibold">
                    {t('favorites.picker_title')}
                </h2>
                <button
                    type="button"
                    onClick={onClose}
                    aria-label={t('favorites.picker_close')}
                    className="grid size-9 place-items-center rounded-md text-ink-muted transition-colors duration-150 hover:bg-cabinet-high hover:text-ink"
                >
                    <CloseIcon className="size-4" />
                </button>
            </div>

            <div className="px-5 pt-4 sm:px-6">
                <label htmlFor={inputId} className="sr-only">
                    {t('games.search.label')}
                </label>
                <div className="group relative">
                    <SearchIcon
                        className={cn(
                            'pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-ink-faint transition-colors duration-150 group-focus-within:text-gold',
                            busy && 'animate-pulse text-gold',
                        )}
                    />
                    <input
                        id={inputId}
                        type="search"
                        value={term}
                        onChange={(event) => setTerm(event.target.value)}
                        placeholder={t('games.search.placeholder')}
                        maxLength={searchMax}
                        autoComplete="off"
                        enterKeyHint="search"
                        autoFocus
                        className="h-12 w-full rounded-lg border border-rule-strong bg-cabinet pr-3 pl-11 text-base text-ink transition-colors duration-150 outline-none placeholder:text-ink-faint hover:border-ink-faint focus:border-gold focus:ring-3 focus:ring-gold/20 [&::-webkit-search-cancel-button]:appearance-none"
                    />
                </div>
                <p className="mt-2 text-sm text-ink-muted" aria-live="polite">
                    {busy
                        ? t('games.search.searching')
                        : t('games.search.hint', { min: searchMin })}
                </p>
            </div>

            <div className="mt-3 min-h-0 flex-1 overflow-y-auto border-t border-rule px-3 py-2 sm:px-4">
                {failed && (
                    <p
                        role="alert"
                        className="m-2 flex items-start gap-3 rounded-lg border border-gold/40 bg-gold/10 px-4 py-3 text-sm font-medium text-[#ffe7a0]"
                    >
                        <AlertIcon className="mt-px size-[18px] shrink-0 text-gold" />
                        {t('games.search.failed')}
                    </p>
                )}
                {showEmpty && (
                    <p className="px-3 py-8 text-center text-ink-muted">
                        {t('games.search.empty', { query: searched })}
                    </p>
                )}
                {!tooShort && (
                    <ul
                        className={cn(
                            'transition-opacity duration-200',
                            busy && 'opacity-50',
                        )}
                    >
                        {results.map((game) => (
                            <ResultRow
                                key={game.slug}
                                game={game}
                                taken={chosen.includes(game.slug)}
                                onPick={() => onPick(game)}
                            />
                        ))}
                    </ul>
                )}
            </div>
        </dialog>
    );
}

function ResultRow({
    game,
    taken,
    onPick,
}: {
    game: GameSummary;
    taken: boolean;
    onPick: () => void;
}) {
    const { t } = useTranslation();

    return (
        <li>
            <button
                type="button"
                disabled={taken}
                onClick={onPick}
                className="group flex w-full items-center gap-3.5 rounded-lg px-2 py-2 text-left transition-colors duration-150 hover:bg-cabinet-high disabled:cursor-default disabled:opacity-55 disabled:hover:bg-transparent"
            >
                <GameCover
                    imageId={game.cover_image_id}
                    name={game.name}
                    size="xs"
                />
                <span className="min-w-0 flex-1">
                    <span className="block font-semibold group-enabled:group-hover:text-gold">
                        {game.name}
                    </span>
                    <span className="mt-0.5 line-clamp-1 text-sm text-ink-muted">
                        {taken
                            ? t('favorites.already_added')
                            : game.platforms.join(' · ')}
                    </span>
                </span>
                {taken ? (
                    <CheckIcon className="size-4 shrink-0 text-gold" />
                ) : (
                    game.year !== null && (
                        <span className="shrink-0 font-score text-base text-ink-faint">
                            {game.year}
                        </span>
                    )
                )}
            </button>
        </li>
    );
}
