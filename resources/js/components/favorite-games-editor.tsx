import { useForm } from '@inertiajs/react';
import type { FormEvent, Ref } from 'react';
import { useRef, useState } from 'react';
import { update } from '@/actions/App/Http/Controllers/Settings/FavoriteGamesController';
import FavoriteGamePicker from '@/components/favorite-game-picker';
import GameCover from '@/components/game-cover';
import {
    ChevronLeftIcon,
    ChevronRightIcon,
    CloseIcon,
    PlusIcon,
} from '@/components/icons';
import { useTranslation } from '@/lib/i18n';
import { buttonClass, errorClass, hintClass, panelClass } from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { GameSummary } from '@/types/games';

interface FavoriteGamesEditorProps {
    favorites: GameSummary[];
    max: number;
    searchMin: number;
    searchMax: number;
}

const iconButtonClass =
    'grid size-8 place-items-center rounded-md text-ink-muted transition-colors duration-150 hover:bg-cabinet-high hover:text-ink disabled:pointer-events-none disabled:opacity-30';

/**
 * The favourite games panel of /settings/profile: `max` slots, filled ones
 * first. Nothing is saved until "Guardar favoritos"; the whole ordered
 * list goes to the server as slugs.
 */
export default function FavoriteGamesEditor({
    favorites,
    max,
    searchMin,
    searchMax,
}: FavoriteGamesEditorProps) {
    const { t } = useTranslation();
    const form = useForm({ games: favorites });
    const [pickerOpen, setPickerOpen] = useState(false);
    const addRef = useRef<HTMLButtonElement>(null);
    const submitRef = useRef<HTMLButtonElement>(null);
    const games = form.data.games;
    const errors: Record<string, string | undefined> = form.errors;
    const error =
        errors.games ??
        Object.entries(errors).find(([key]) => key.startsWith('games.'))?.[1];

    function setGames(next: GameSummary[]): void {
        form.setData('games', next);
        // Errors point at slots (games.N) that just moved or went away.
        form.clearErrors();
    }

    /**
     * Adding or removing a game unmounts the focused button; keep keyboard
     * users in the panel on the next free slot, or on save when it's full.
     */
    function refocus(): void {
        requestAnimationFrame(() =>
            (addRef.current ?? submitRef.current)?.focus(),
        );
    }

    function move(index: number, offset: -1 | 1): void {
        const next = [...games];
        const [game] = next.splice(index, 1);
        next.splice(index + offset, 0, game);
        setGames(next);
    }

    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        form.transform((data) => ({
            games: data.games.map((game) => game.slug),
        }));
        form.submit(update(), {
            preserveScroll: true,
            onSuccess: () => form.setDefaults(),
        });
    }

    // The picker is a sibling of the form, not a child: Enter in its search
    // box would otherwise submit the favourites (implicit submission).
    return (
        <>
            <form
                onSubmit={submit}
                aria-labelledby="favorites-title"
                className={cn(panelClass, 'mt-6 space-y-5 p-5 sm:p-6')}
            >
                <div>
                    <h2 id="favorites-title" className="text-lg font-semibold">
                        {t('favorites.title')}
                    </h2>
                    <p className={hintClass}>
                        {t('favorites.settings_hint', { max })}
                    </p>
                </div>

                <ol className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-5">
                    {Array.from({ length: max }, (_, index) => {
                        const game = games.at(index);

                        if (game === undefined) {
                            return (
                                <li key={`empty-${index}`}>
                                    <EmptySlot
                                        ref={
                                            index === games.length
                                                ? addRef
                                                : undefined
                                        }
                                        first={index === games.length}
                                        onAdd={() => setPickerOpen(true)}
                                    />
                                </li>
                            );
                        }

                        return (
                            <li key={game.slug} className="min-w-0">
                                <GameCover
                                    imageId={game.cover_image_id}
                                    name={game.name}
                                    size="big"
                                />
                                <div className="mt-1.5 -ml-1.5 flex items-center">
                                    <button
                                        type="button"
                                        disabled={index === 0}
                                        onClick={() => move(index, -1)}
                                        aria-label={t('favorites.move_left', {
                                            name: game.name,
                                        })}
                                        className={iconButtonClass}
                                    >
                                        <ChevronLeftIcon className="size-4" />
                                    </button>
                                    <button
                                        type="button"
                                        disabled={index === games.length - 1}
                                        onClick={() => move(index, 1)}
                                        aria-label={t('favorites.move_right', {
                                            name: game.name,
                                        })}
                                        className={iconButtonClass}
                                    >
                                        <ChevronRightIcon className="size-4" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setGames(
                                                games.filter(
                                                    (other) =>
                                                        other.slug !==
                                                        game.slug,
                                                ),
                                            );
                                            refocus();
                                        }}
                                        aria-label={t('favorites.remove', {
                                            name: game.name,
                                        })}
                                        className={cn(
                                            iconButtonClass,
                                            'ml-auto hover:bg-red/10 hover:text-red',
                                        )}
                                    >
                                        <CloseIcon className="size-4" />
                                    </button>
                                </div>
                                <p className="mt-1 line-clamp-2 text-sm leading-snug font-semibold">
                                    {game.name}
                                </p>
                            </li>
                        );
                    })}
                </ol>

                {error !== undefined && (
                    <p role="alert" className={errorClass}>
                        {error}
                    </p>
                )}

                <div className="border-t border-rule pt-5">
                    <button
                        ref={submitRef}
                        type="submit"
                        disabled={form.processing || !form.isDirty}
                        className={buttonClass('primary', 'md', 'w-full')}
                    >
                        {t('favorites.submit')}
                    </button>
                </div>
            </form>
            <FavoriteGamePicker
                open={pickerOpen}
                searchMin={searchMin}
                searchMax={searchMax}
                chosen={games.map((game) => game.slug)}
                onPick={(game) => {
                    setGames([...games, game].slice(0, max));
                    setPickerOpen(false);
                    refocus();
                }}
                onClose={() => setPickerOpen(false)}
            />
        </>
    );
}

/**
 * Only the first free slot is a button: slots fill in order, so the rest
 * are placeholders showing how many are left.
 */
function EmptySlot({
    ref,
    first,
    onAdd,
}: {
    ref?: Ref<HTMLButtonElement>;
    first: boolean;
    onAdd: () => void;
}) {
    const { t } = useTranslation();
    const box =
        'grid aspect-[264/374] w-full place-items-center rounded-[5px] border border-dashed p-2 text-center text-xs';

    if (!first) {
        return (
            <div
                aria-hidden="true"
                className={cn(box, 'border-rule text-ink-faint')}
            >
                {t('favorites.empty_slot')}
            </div>
        );
    }

    return (
        <button
            ref={ref}
            type="button"
            onClick={onAdd}
            className={cn(
                box,
                'border-rule-strong font-semibold text-ink-muted transition-colors duration-150 hover:border-gold hover:bg-gold/5 hover:text-gold',
            )}
        >
            <span className="grid justify-items-center gap-1.5">
                <PlusIcon className="size-5" />
                {t('favorites.add')}
            </span>
        </button>
    );
}
