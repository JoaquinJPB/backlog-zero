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
import Select from '@/components/select';
import { StarRatingInput } from '@/components/star-rating';
import { useTranslation } from '@/lib/i18n';
import { STATUS_INK } from '@/lib/status';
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
}

interface EntryFormData {
    status: GameStatus;
    rating: number | null;
    completed: boolean;
    platform_id: number | null;
    started_on: string;
    finished_on: string;
}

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
        form.transform((data) => ({
            ...data,
            started_on: data.started_on || null,
            finished_on: data.finished_on || null,
        }));
        form.submit(entry === null ? store(gameSlug) : update(entry.id), {
            preserveScroll: true,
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
                className={cn(panelClass, 'space-y-7 p-5 sm:p-6')}
            >
                <h2 className="font-label text-sm text-ink-muted">
                    {t('library.section_title')}
                </h2>

                <fieldset>
                    <legend className={labelClass}>
                        {t('library.status_label')}
                    </legend>
                    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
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
                            <StarRatingInput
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
                            aria-invalid={form.errors.platform_id !== undefined}
                        >
                            <option value="">
                                {t('library.platform_none')}
                            </option>
                            {platforms.map((platform) => (
                                <option key={platform.id} value={platform.id}>
                                    {platform.name}
                                </option>
                            ))}
                        </Select>
                        <FieldError message={form.errors.platform_id} />
                    </div>
                )}

                {/* Only played games have dates (the end date needs a
                    played status too, so the whole row goes). Each cell
                    rises on its own, not the row: from an unplayed status
                    both cells appear together, and a rising row would add
                    its 6px to the end date's. */}
                {allowsStartDate(form.data.status) && (
                    <div className="grid gap-5 sm:grid-cols-2">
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
                                className={fieldClass}
                            />
                            <FieldError message={form.errors.started_on} />
                        </div>
                        {showFinishDate && (
                            <div className="animate-rise">
                                <label
                                    htmlFor="finished_on"
                                    className={labelClass}
                                >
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
                                    className={fieldClass}
                                />
                                <FieldError message={form.errors.finished_on} />
                            </div>
                        )}
                    </div>
                )}

                {/* Right above the buttons: with preserveScroll the form is
                    often taller than a phone screen, and the flash must land
                    where the person just tapped. */}
                <FlashMessages className="" />

                <div className="flex flex-col-reverse gap-3 border-t border-rule pt-5 sm:flex-row sm:items-center sm:justify-between">
                    {entry !== null ? (
                        <button
                            type="button"
                            onClick={() => setConfirmingRemoval(true)}
                            className={buttonClass(
                                'danger',
                                'sm',
                                'self-start',
                            )}
                        >
                            {t('library.remove')}
                        </button>
                    ) : (
                        <span className="hidden sm:block" />
                    )}
                    <button
                        type="submit"
                        disabled={form.processing}
                        className={buttonClass(
                            'primary',
                            'md',
                            'w-full sm:w-auto',
                        )}
                    >
                        {entry === null ? t('library.add') : t('library.save')}
                    </button>
                </div>
            </form>
        </>
    );
}

interface StatusOptionProps {
    status: GameStatus;
    checked: boolean;
    onChange: () => void;
    children: ReactNode;
}

/** A radio dressed as a key in the status ink; one is always selected. */
function StatusOption({
    status,
    checked,
    onChange,
    children,
}: StatusOptionProps) {
    const ink = STATUS_INK[status];

    return (
        <label
            className={cn(
                'flex h-12 cursor-pointer items-center gap-2.5 rounded-lg border px-3.5 text-sm font-semibold transition-[background-color,border-color,color,transform] duration-150 ease-out select-none active:scale-[0.97] has-focus-visible:ring-2 has-focus-visible:ring-gold',
                checked
                    ? cn(ink.border, ink.bg, 'text-ink')
                    : 'border-rule-strong text-ink-muted hover:border-ink-faint hover:text-ink',
            )}
        >
            <input
                type="radio"
                name="status"
                value={status}
                checked={checked}
                onChange={onChange}
                className="sr-only"
            />
            <span
                aria-hidden="true"
                className={cn(
                    'size-2.5 rounded-full transition-transform duration-200 ease-out',
                    ink.dot,
                    checked ? 'scale-100' : 'scale-75 opacity-50',
                )}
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
 * "100%": a checkbox dressed as a gold key. Off, the trophy is an outline;
 * on, it fills with gold and pops (only when toggled, not on page load).
 */
function CompletedToggle({ checked, onChange }: CompletedToggleProps) {
    const { t } = useTranslation();
    const [pops, setPops] = useState(0);

    return (
        <label
            className={cn(
                'flex min-h-14 w-full cursor-pointer items-center gap-3.5 rounded-lg border px-4 py-2.5 transition-[background-color,border-color,color,transform] duration-150 ease-out select-none active:scale-[0.98] has-focus-visible:ring-2 has-focus-visible:ring-gold',
                checked
                    ? 'border-gold/45 bg-gold/12 text-ink'
                    : 'border-rule-strong text-ink-muted hover:border-ink-faint hover:text-ink',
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
                    'size-7 shrink-0 transition-colors duration-150',
                    checked ? 'text-gold' : 'text-ink-faint',
                    checked && pops > 0 && 'animate-trophy-pop',
                )}
            />
            <span className="flex flex-col">
                <span className="text-sm font-semibold">
                    {t('library.completed_toggle')}
                </span>
                <span
                    className={cn(
                        'text-sm',
                        checked ? 'text-gold-pale' : 'text-ink-muted',
                    )}
                >
                    {t('library.completed_hint')}
                </span>
            </span>
        </label>
    );
}

function FieldError({ message }: { message?: string }) {
    if (message === undefined) {
        return null;
    }

    return <p className={errorClass}>{message}</p>;
}
