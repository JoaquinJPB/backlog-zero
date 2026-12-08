import { useForm, usePage } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Fragment, useRef } from 'react';
import { ChevronRightIcon, DownloadIcon, UploadIcon } from '@/components/icons';
import { useTranslation } from '@/lib/i18n';
import {
    buttonClass,
    errorClass,
    hintClass,
    labelClass,
    panelClass,
} from '@/lib/ui';
import { cn } from '@/lib/utils';
import { exportMethod, importMethod } from '@/routes/settings/library';
import type { LibraryImportResult } from '@/types/library';

// Mirrors LibraryImportResult::MAX_MATCHES: no total is sent, so a full
// list may hide more.
const MATCHES_SHOWN = 50;

/** The anchor other pages link to (the empty library). */
export const LIBRARY_CSV_ID = 'library-csv';

interface LibraryCsvPanelProps {
    maxKb: number;
    maxRows: number;
    /** Header row, in order (LibraryCsv::COLUMNS). */
    columns: string[];
}

/**
 * Export and import of the library as CSV, on /settings/profile. The import
 * always lands back here: its summary and row errors come in the
 * `libraryImport` flash and are listed under the form.
 */
export default function LibraryCsvPanel({
    maxKb,
    maxRows,
    columns,
}: LibraryCsvPanelProps) {
    const { t } = useTranslation();
    const { flash, props } = usePage();
    const form = useForm<{ file: File | null }>({ file: null });
    const fileRef = useRef<HTMLInputElement>(null);

    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        form.submit(importMethod(), {
            forceFormData: true,
            // A rejected file comes back as an error flash, shown at the top
            // of the page: go there. A result or a field error shows here.
            preserveScroll: (page) => page.flash.error === undefined,
            onSuccess: () => {
                form.reset();
                if (fileRef.current !== null) {
                    fileRef.current.value = '';
                }
            },
        });
    }

    return (
        <section
            id={LIBRARY_CSV_ID}
            aria-labelledby="library-csv-title"
            className={cn(panelClass, 'mt-6 scroll-mt-24 space-y-5 p-5 sm:p-6')}
        >
            <div>
                <h2 id="library-csv-title" className="text-lg font-semibold">
                    {t('library_import.title')}
                </h2>
                <p className={hintClass}>{t('library_import.intro')}</p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                <p className="text-sm text-ink-muted">
                    {t('library_import.export_hint')}
                </p>
                <a
                    href={exportMethod.url()}
                    className={buttonClass('secondary', 'md')}
                >
                    <DownloadIcon className="size-[18px]" />
                    {t('library_import.export_button')}
                </a>
            </div>

            <form onSubmit={submit} className="border-t border-rule pt-5">
                <p id="library-csv-label" className={labelClass}>
                    {t('library_import.file_label')}
                </p>
                {/* The native picker's button and "no file" text follow the
                    browser's language, not the app's: it stays hidden and
                    this button opens it. */}
                <div
                    role="group"
                    aria-labelledby="library-csv-label"
                    className="mt-1.5 flex min-w-0 items-center gap-3"
                >
                    <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        aria-describedby="library-csv-file-name library-csv-error library-csv-help"
                        className={buttonClass(
                            'secondary',
                            'md',
                            form.errors.file !== undefined
                                ? 'border-red/70'
                                : undefined,
                        )}
                    >
                        {t('library_import.choose_file')}
                    </button>
                    <span
                        id="library-csv-file-name"
                        className={cn(
                            'min-w-0 truncate text-sm',
                            form.data.file === null
                                ? 'text-ink-muted'
                                : 'font-medium text-ink',
                        )}
                    >
                        {form.data.file?.name ?? t('library_import.no_file')}
                    </span>
                </div>
                <input
                    ref={fileRef}
                    type="file"
                    name="file"
                    accept=".csv,text/csv"
                    hidden
                    onChange={(event) => {
                        form.setData('file', event.target.files?.[0] ?? null);
                        form.clearErrors('file');
                    }}
                />
                {form.errors.file !== undefined && (
                    <p id="library-csv-error" className={errorClass}>
                        {form.errors.file}
                    </p>
                )}

                <div id="library-csv-help" className="mt-3 space-y-2">
                    <p className="text-sm text-ink-muted">
                        {t('library_import.columns_hint')}
                        {/* One line per screen width, broken only after a comma. */}
                        <code className="mt-1 block w-fit rounded-sm bg-cabinet px-2 py-1 text-xs leading-relaxed text-ink">
                            {columns.map((column, index) => (
                                <Fragment key={column}>
                                    {index > 0 && (
                                        <>
                                            ,<wbr />
                                        </>
                                    )}
                                    {column}
                                </Fragment>
                            ))}
                        </code>
                    </p>
                    <p className="text-sm text-ink-muted">
                        {t('library_import.title_hint')}
                    </p>
                    <p className="text-sm text-ink-muted">
                        {t('library_import.roundtrip_hint')}
                    </p>
                    <p className="text-sm text-ink-muted">
                        {t('library_import.limits_hint', {
                            rows: maxRows.toLocaleString(props.locale),
                            kb: maxKb.toLocaleString(props.locale),
                        })}
                    </p>
                </div>

                <button
                    type="submit"
                    disabled={form.processing || form.data.file === null}
                    className={buttonClass('primary', 'md', 'mt-5 w-full')}
                >
                    <UploadIcon className="size-[18px]" />
                    {form.processing
                        ? t('library_import.processing')
                        : t('library_import.submit')}
                </button>
            </form>

            {flash.libraryImport !== undefined && (
                <ImportResult result={flash.libraryImport} />
            )}
        </section>
    );
}

/** Replaces the success flash, which only repeats these counts. */
function ImportResult({ result }: { result: LibraryImportResult }) {
    const { t, tc } = useTranslation();
    const hidden = result.error_count - result.errors.length;
    const counts = [
        { key: 'imported', value: result.imported },
        { key: 'skipped', value: result.skipped },
        { key: 'failed', value: result.error_count },
    ] as const;

    return (
        <div
            role="status"
            className="animate-flash-in rounded-lg border border-gold/40 bg-gold/8 px-4 py-3.5"
        >
            <h3 className="text-sm font-semibold text-gold">
                {t('library_import.result_title')}
            </h3>
            <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-muted">
                {counts.map(({ key, value }) => (
                    <li key={key}>
                        <span
                            className={cn(
                                'font-score text-base tabular-nums',
                                key === 'failed' && value > 0
                                    ? 'text-red'
                                    : 'text-ink',
                            )}
                        >
                            {value}
                        </span>{' '}
                        {tc(`library_import.result_${key}`, value)}
                    </li>
                ))}
            </ul>

            {result.errors.length > 0 && (
                <ol className="mt-3 divide-y divide-rule border-t border-rule text-sm">
                    {result.errors.map((error) => (
                        <li
                            key={`${error.line}-${error.message}`}
                            className="flex gap-3 py-2"
                        >
                            <span className="w-16 shrink-0 text-ink">
                                {t('library_import.error_line')}{' '}
                                <span className="font-score tabular-nums">
                                    {error.line}
                                </span>
                            </span>
                            <span className="min-w-0 wrap-anywhere text-ink-muted">
                                {error.message}
                            </span>
                        </li>
                    ))}
                </ol>
            )}
            {hidden > 0 && (
                <p className="mt-2 text-sm text-ink-muted">
                    {tc('library_import.more_errors', hidden)}
                </p>
            )}

            {result.matches.length > 0 && (
                <>
                    <h4 className="mt-4 text-sm font-semibold text-ink">
                        {t('library_import.matches_title')}
                    </h4>
                    <ol className="mt-2 divide-y divide-rule border-t border-rule text-sm">
                        {result.matches.map((match) => (
                            <li key={match.line} className="flex gap-3 py-2">
                                <span className="w-16 shrink-0 text-ink">
                                    {t('library_import.error_line')}{' '}
                                    <span className="font-score tabular-nums">
                                        {match.line}
                                    </span>
                                </span>
                                <span className="min-w-0 wrap-anywhere text-ink-muted">
                                    «{match.title}»
                                    <ChevronRightIcon className="mx-1 inline size-3.5 align-[-0.15em] text-ink-faint" />
                                    <span className="sr-only">
                                        {t('library_import.match_separator')}
                                    </span>
                                    <span className="text-ink">
                                        {match.game}
                                    </span>
                                    {match.year !== null && (
                                        <>
                                            {' '}
                                            <span className="font-score tabular-nums">
                                                ({match.year})
                                            </span>
                                        </>
                                    )}
                                </span>
                            </li>
                        ))}
                    </ol>
                    {result.matches.length >= MATCHES_SHOWN && (
                        <p className="mt-2 text-sm text-ink-muted">
                            {t('library_import.matches_truncated', {
                                count: MATCHES_SHOWN,
                            })}
                        </p>
                    )}
                </>
            )}
        </div>
    );
}
