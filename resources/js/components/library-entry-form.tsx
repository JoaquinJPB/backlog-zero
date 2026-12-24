import { router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import {
    destroy,
    store,
    update,
} from '@/actions/App/Http/Controllers/Library/LibraryEntryController';
import ConfirmDialog from '@/components/confirm-dialog';
import FlashMessages from '@/components/flash-messages';
import { TrophyIcon } from '@/components/icons';
import RatingInput from '@/components/rating-input';
import Select from '@/components/select';
import { useTranslation } from '@/lib/i18n';
import {
    buttonClass,
    errorClass,
    fieldClass,
    labelClass,
    panelClass,
} from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { GameStatus, LibraryEntry, PlatformOption } from '@/types/library';
import {
    allowsCompletion,
    allowsFinishDate,
    allowsRating,
    allowsStartDate,
    GAME_STATUSES,
} from '@/types/library';

interface LibraryEntryFormProps {
    gameSlug: string;
    gameName: string;
    entry: LibraryEntry | null;
    platforms: PlatformOption[];
    /** The entry was stored (added or updated). */
    onSaved: (status: GameStatus) => void;
}

interface EntryFormData {
    status: GameStatus;
    rating: number | null;
    completed: boolean;
    platform_id: number | null;
    started_on: string;
    finished_on: string;
}

const DATE_FIELDS = ['started_on', 'finished_on'] as const;

function today(): string {
    // Local date, not UTC: "today" for the person filling the form.
    const now = new Date();
    const pad = (value: number) => String(value).padStart(2, '0');

    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export default function LibraryEntryForm({
    gameSlug,
    gameName,
    entry,
    platforms,
    onSaved,
}: LibraryEntryFormProps) {
    const { t } = useTranslation();
    const form = useForm<EntryFormData>({
        status: entry?.status ?? 'backlog',
        rating: entry?.rating ?? null,
        completed: entry?.completed ?? false,
        platform_id: entry?.platform_id ?? null,
        started_on: entry?.started_on ?? '',
        finished_on: entry?.finished_on ?? '',
    });
    const showFinishDate = allowsFinishDate(form.data.status);
    const [confirmingRemoval, setConfirmingRemoval] = useState(false);
    const [removing, setRemoving] = useState(false);

    function changeStatus(status: GameStatus): void {
        form.setData((data) => ({
            ...data,
            status,
            // Untouched games have no 100%, rating or start date (the
            // server rejects them too), so switching to one clears them.
            completed: allowsCompletion(status) ? data.completed : false,
            rating: allowsRating(status) ? data.rating : null,
            started_on: allowsStartDate(status) ? data.started_on : '',
            // Finishing pre-fills today; statuses without an end clear it.
            finished_on: allowsFinishDate(status)
                ? data.finished_on || (status === 'finished' ? today() : '')
                : '',
        }));
    }

    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        form.clearErrors();

        // The form is `noValidate`, so errors read like the rest of the app.
        // Only the browser knows a date is half typed (its value is empty):
        // without this it would be saved as no date.
        const { elements } = event.currentTarget;
        const incomplete = DATE_FIELDS.filter((name) => {
            const input = elements.namedItem(name);

            return input instanceof HTMLInputElement && input.validity.badInput;
        });

        if (incomplete.length > 0) {
            incomplete.forEach((name) =>
                form.setError(name, t('library.incomplete_date')),
            );
            document.getElementById(incomplete[0])?.focus();

            return;
        }

        form.transform((data) => ({
            ...data,
            started_on: data.started_on || null,
            finished_on: data.finished_on || null,
        }));
        form.submit(entry === null ? store(gameSlug) : update(entry.id), {
            preserveScroll: true,
            onSuccess: (page) => {
                // "Already in your library" also comes back as a success.
                if (page.flash.error === undefined) {
                    onSaved(form.data.status);
                }
            },
        });
    }

    function remove(): void {
        if (entry === null) {
            return;
        }

        router.visit(destroy(entry.id), {
            preserveScroll: true,
            onStart: () => setRemoving(true),
            onFinish: () => {
                setRemoving(false);
                setConfirmingRemoval(false);
            },
        });
    }

    return (
        <>
            <ConfirmDialog
                open={confirmingRemoval}
                tone="danger"
                title={t('library.remove_confirm_title', { name: gameName })}
                confirmLabel={t('library.remove_confirm_action')}
                processing={removing}
                processingLabel={t('library.remove_confirm_processing')}
                onConfirm={remove}
                onCancel={() => setConfirmingRemoval(false)}
            >
                {t('library.remove_confirm')}
            </ConfirmDialog>
            <form
                onSubmit={submit}
                noValidate
                className={cn(panelClass, 'min-w-0 space-y-6')}
            >
                <h2 className="sr-only">{t('library.section_title')}</h2>

                <fieldset>
                    <legend className={labelClass}>
                        {t('library.status_label')}
                    </legend>
                    <div className="mt-2 grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
                        {GAME_STATUSES.map((status) => (
                            <StatusOption
                                key={status}
                                status={status}
                                checked={form.data.status === status}
                                onChange={() => changeStatus(status)}
                            >
                                {t(`library.statuses.${status}`)}
                            </StatusOption>
                        ))}
                    </div>
                    <FieldError message={form.errors.status} />
                </fieldset>

                {allowsRating(form.data.status) && (
                    <div className="animate-rise">
                        <span className={labelClass}>
                            {t('library.rating_label')}
                        </span>
                        <div className="mt-2">
                            <RatingInput
                                value={form.data.rating}
                                onChange={(rating) =>
                                    form.setData('rating', rating)
                                }
                            />
                        </div>
                        <FieldError message={form.errors.rating} />
                    </div>
                )}

                {allowsCompletion(form.data.status) && (
                    <div className="animate-rise">
                        <CompletedToggle
                            checked={form.data.completed}
                            onChange={(completed) =>
                                form.setData('completed', completed)
                            }
                        />
                        <FieldError message={form.errors.completed} />
                    </div>
                )}

                {/* Only played games have dates (the end date needs a
                    played status too). Each cell rises on its own, as it
                    appears. */}
                <div className="grid items-start gap-x-3.5 gap-y-5 sm:grid-cols-2 xl:grid-cols-3">
                    {platforms.length > 0 && (
                        <div>
                            <label htmlFor="platform_id" className={labelClass}>
                                {t('library.platform_label')}
                            </label>
                            <Select
                                id="platform_id"
                                value={form.data.platform_id ?? ''}
                                onChange={(event) =>
                                    form.setData(
                                        'platform_id',
                                        event.target.value === ''
                                            ? null
                                            : Number(event.target.value),
                                    )
                                }
                                aria-invalid={
                                    form.errors.platform_id !== undefined
                                }
                            >
                                <option value="">
                                    {t('library.platform_none')}
                                </option>
                                {platforms.map((platform) => (
                                    <option
                                        key={platform.id}
                                        value={platform.id}
                                    >
                                        {platform.name}
                                    </option>
                                ))}
                            </Select>
                            <FieldError message={form.errors.platform_id} />
                        </div>
                    )}
                    {allowsStartDate(form.data.status) && (
                        <div className="animate-rise">
                            <label htmlFor="started_on" className={labelClass}>
                                {t('library.started_on_label')}
                            </label>
                            <input
                                id="started_on"
                                type="date"
                                max={today()}
                                value={form.data.started_on}
                                onChange={(event) =>
                                    form.setData(
                                        'started_on',
                                        event.target.value,
                                    )
                                }
                                aria-invalid={
                                    form.errors.started_on !== undefined
                                }
                                aria-describedby="started_on_error"
                                className={fieldClass}
                            />
                            <FieldError
                                id="started_on_error"
                                message={form.errors.started_on}
                            />
                        </div>
                    )}
                    {showFinishDate && (
                        <div className="animate-rise">
                            <label htmlFor="finished_on" className={labelClass}>
                                {form.data.status === 'abandoned'
                                    ? t('library.abandoned_on_label')
                                    : t('library.finished_on_label')}
                            </label>
                            <input
                                id="finished_on"
                                type="date"
                                min={form.data.started_on || undefined}
                                max={today()}
                                value={form.data.finished_on}
                                onChange={(event) =>
                                    form.setData(
                                        'finished_on',
                                        event.target.value,
                                    )
                                }
                                aria-invalid={
                                    form.errors.finished_on !== undefined
                                }
                                aria-describedby="finished_on_error"
                                className={fieldClass}
                            />
                            <FieldError
                                id="finished_on_error"
                                message={form.errors.finished_on}
                            />
                        </div>
                    )}
                </div>

                {/* Right above the buttons: with preserveScroll the form is
                    often taller than a phone screen, and the flash must land
                    where the person just tapped. */}
                <FlashMessages className="" />

                <div className="flex flex-col gap-2.5 sm:flex-row">
                    <button
                        type="submit"
                        disabled={form.processing}
                        className={buttonClass('primary')}
                    >
                        {entry === null ? t('library.add') : t('library.save')}
                    </button>
                    {entry !== null && (
                        <button
                            type="button"
                            onClick={() => setConfirmingRemoval(true)}
                            className={buttonClass('secondary')}
                        >
                            {t('library.remove')}
                        </button>
                    )}
                </div>
            </form>
        </>
    );
}

// Status and 100%: outlined keys that fill with blue when chosen.
const KEY_CLASS =
    'flex min-h-12 cursor-pointer items-center gap-2.5 rounded-md border-[1.5px] px-4 font-bold transition-[background-color,border-color,color,transform] duration-150 ease-out select-none active:scale-[0.97] has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus';
const KEY_ON = 'border-accent bg-accent text-on-accent';
const KEY_OFF = 'border-edge hover:border-ink hover:bg-ink/6';

interface StatusOptionProps {
    status: GameStatus;
    checked: boolean;
    onChange: () => void;
    children: ReactNode;
}

/** A radio dressed as a key; one is always selected. */
function StatusOption({
    status,
    checked,
    onChange,
    children,
}: StatusOptionProps) {
    return (
        <label className={cn(KEY_CLASS, checked ? KEY_ON : KEY_OFF)}>
            <input
                type="radio"
                name="status"
                value={status}
                checked={checked}
                onChange={onChange}
                className="sr-only"
            />
            {children}
        </label>
    );
}

interface CompletedToggleProps {
    checked: boolean;
    onChange: (checked: boolean) => void;
}

/**
 * "100%": a checkbox dressed as a key. Off, the trophy is an outline; on,
 * it fills and pops (only when toggled, not on page load).
 */
function CompletedToggle({ checked, onChange }: CompletedToggleProps) {
    const { t } = useTranslation();
    const [pops, setPops] = useState(0);

    return (
        <label
            className={cn(
                KEY_CLASS,
                'w-fit max-w-full py-2 pr-5',
                checked ? KEY_ON : KEY_OFF,
            )}
        >
            <input
                type="checkbox"
                name="completed"
                checked={checked}
                onChange={(event) => {
                    onChange(event.target.checked);
                    setPops((count) => count + 1);
                }}
                className="sr-only"
            />
            <TrophyIcon
                key={pops}
                filled={checked}
                className={cn(
                    'size-7 shrink-0',
                    checked && pops > 0 && 'animate-trophy-pop',
                )}
            />
            <span className="flex flex-col">
                <span>{t('library.completed_toggle')}</span>
                <span
                    className={cn(
                        'text-[15px] font-normal',
                        !checked && 'text-ink-muted',
                    )}
                >
                    {t('library.completed_hint')}
                </span>
            </span>
        </label>
    );
}

function FieldError({ id, message }: { id?: string; message?: string }) {
    if (message === undefined) {
        return null;
    }

    return (
        <p id={id} role="alert" className={errorClass}>
            {message}
        </p>
    );
}
