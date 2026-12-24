import { Head, Link, router, usePage } from '@inertiajs/react';
import AbandonedStamp from '@/components/abandoned-stamp';
import AppLayout from '@/components/app-layout';
import CompletedBadge from '@/components/completed-badge';
import Figure from '@/components/figure';
import { SearchIcon } from '@/components/icons';
import Score, { formatAverage } from '@/components/score';
import SectionHeading from '@/components/section-heading';
import Select from '@/components/select';
import Sticker from '@/components/sticker';
import { useTranslation } from '@/lib/i18n';
import { carrySticker } from '@/lib/sticker-motion';
import {
    buttonClass,
    emptyClass,
    formatDate,
    pageTitleClass,
    tabClass,
} from '@/lib/ui';
import { cn } from '@/lib/utils';
import { search, show } from '@/routes/games';
import { index, show as journalOf } from '@/routes/journal';
import { show as profileOf } from '@/routes/profile';
import type { LibraryEntry, PlatformOption } from '@/types/library';
import type { RouteQueryOptions } from '@/wayfinder';

interface JournalFilters {
    platform: number | null;
    abandoned: boolean;
}

interface JournalMonth {
    month: number;
    entries: LibraryEntry[];
}

interface JournalProps {
    owner: {
        name: string;
        username: string;
        avatar_url: string | null;
    };
    year: number;
    years: { year: number; count: number }[];
    filters: JournalFilters;
    platforms: PlatformOption[];
    summary: {
        finished: number;
        abandoned: number;
        average_rating: number | null;
    };
    months: JournalMonth[];
    playing: LibraryEntry[];
}

type JournalQuery = Record<string, string | number>;

const DAY_MS = 86_400_000;

function query(year: number, filters: JournalFilters): JournalQuery {
    const params: JournalQuery = { year };

    if (filters.platform !== null) {
        params.platform = filters.platform;
    }

    if (filters.abandoned) {
        params.abandoned = 1;
    }

    return params;
}

function monthName(month: number): string {
    return new Date(Date.UTC(2000, month - 1, 1)).toLocaleDateString('es-ES', {
        month: 'long',
        timeZone: 'UTC',
    });
}

function daysBetween(start: string, end: string): number {
    return Math.round((Date.parse(end) - Date.parse(start)) / DAY_MS);
}

/**
 * Finished games get their place in the year: months arrive newest first,
 * so the newest finished game carries the highest ordinal.
 */
function ordinals(
    months: JournalMonth[],
    finished: number,
): Map<number, number> {
    const ids = months
        .flatMap((month) => month.entries)
        .filter((entry) => entry.status === 'finished')
        .map((entry) => entry.id);

    return new Map(ids.map((id, position) => [id, finished - position]));
}

export default function Journal({
    owner,
    year,
    years,
    filters,
    platforms,
    summary,
    months,
    playing,
}: JournalProps) {
    const { t } = useTranslation();
    const { auth } = usePage().props;
    const ranks = ordinals(months, summary.finished);
    const isOwn = auth.user?.username === owner.username;
    const handle = `@${owner.username}`;
    const title = t('journal.title', { year });
    // Year pills and filters stay on the journal being looked at.
    const journalRoute = (options: RouteQueryOptions) =>
        isOwn ? index(options) : journalOf(owner.username, options);

    // Filters apply within the selected year; switching year (the pills
    // below) drops the platform, which may not exist in the other year.
    function applyFilters(next: Partial<JournalFilters>): void {
        router.get(journalRoute({}).url, query(year, { ...filters, ...next }), {
            preserveScroll: true,
            preserveState: true,
            replace: true,
        });
    }

    if (years.length === 0) {
        return (
            <AppLayout>
                <Head title={isOwn ? title : `${title} · ${handle}`} />
                <JournalEmpty owner={isOwn ? null : handle} />
                <NowPlaying entries={playing} className="mt-section" />
            </AppLayout>
        );
    }

    return (
        <AppLayout>
            <Head title={isOwn ? title : `${title} · ${handle}`} />
            <div className="flex flex-wrap items-end justify-between gap-x-15 gap-y-6">
                <div>
                    {!isOwn && (
                        <Link
                            href={profileOf(owner.username)}
                            className="mb-2 inline-flex min-h-11 items-center font-bold text-accent decoration-2 underline-offset-4 hover:underline"
                        >
                            {handle}
                        </Link>
                    )}
                    <h1 className={pageTitleClass}>{title}</h1>
                </div>
                <dl className="flex gap-[clamp(22px,5vw,60px)]">
                    <Figure
                        label={t('journal.figures.finished')}
                        value={summary.finished}
                    />
                    <Figure
                        label={t('journal.figures.abandoned')}
                        value={summary.abandoned}
                    />
                    <Figure
                        label={t('journal.figures.average')}
                        value={
                            summary.average_rating === null
                                ? '–'
                                : formatAverage(summary.average_rating)
                        }
                    />
                </dl>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-4">
                <nav
                    aria-label={t('journal.year_label')}
                    className="flex max-w-full [scrollbar-width:none] gap-5.5 overflow-x-auto"
                >
                    {years.map((option) => (
                        <Link
                            key={option.year}
                            href={journalRoute({
                                query: query(option.year, {
                                    platform: null,
                                    abandoned: filters.abandoned,
                                }),
                            })}
                            aria-current={
                                option.year === year ? 'page' : undefined
                            }
                            preserveScroll
                            className={tabClass(
                                option.year === year,
                                'text-lg tabular-nums',
                            )}
                        >
                            {option.year}
                            <span className="text-base font-medium">
                                {option.count}
                            </span>
                        </Link>
                    ))}
                </nav>
                <Filters
                    platforms={platforms}
                    filters={filters}
                    onChange={applyFilters}
                />
            </div>

            <NowPlaying entries={playing} className="mt-section" />

            <div className="mt-section">
                {months.length === 0 ? (
                    <p className={emptyClass}>{t('journal.empty', { year })}</p>
                ) : (
                    months.map((month) => (
                        <MonthRow
                            key={month.month}
                            month={month}
                            ranks={ranks}
                        />
                    ))
                )}
            </div>
        </AppLayout>
    );
}

interface FiltersProps {
    platforms: PlatformOption[];
    filters: JournalFilters;
    onChange: (next: Partial<JournalFilters>) => void;
}

function Filters({ platforms, filters, onChange }: FiltersProps) {
    const { t } = useTranslation();

    return (
        <div className="flex min-w-0 flex-1 items-center gap-x-6 gap-y-3 max-sm:basis-full">
            {platforms.length > 0 && (
                <label className="flex min-w-0 items-center gap-3 font-bold max-sm:flex-1">
                    <span className="max-sm:sr-only">
                        {t('journal.platform_label')}
                    </span>
                    <Select
                        value={filters.platform ?? ''}
                        onChange={(event) =>
                            onChange({
                                platform:
                                    event.target.value === ''
                                        ? null
                                        : Number(event.target.value),
                            })
                        }
                        wrapperClassName="min-w-0 max-sm:flex-1"
                        className="mt-0"
                    >
                        <option value="">{t('journal.any_platform')}</option>
                        {platforms.map((platform) => (
                            <option key={platform.id} value={platform.id}>
                                {platform.name}
                            </option>
                        ))}
                    </Select>
                </label>
            )}
            <label className="flex min-h-11 shrink-0 cursor-pointer items-center gap-2.5 font-bold select-none">
                <input
                    type="checkbox"
                    checked={filters.abandoned}
                    onChange={(event) =>
                        onChange({ abandoned: event.target.checked })
                    }
                    className="size-5 cursor-pointer"
                />
                <span className="sm:hidden">
                    {t('journal.include_abandoned_short')}
                </span>
                <span className="max-sm:hidden">
                    {t('journal.include_abandoned')}
                </span>
            </label>
        </div>
    );
}

/** A month of the year: its name on the left, its games as a reading list. */
function MonthRow({
    month,
    ranks,
}: {
    month: JournalMonth;
    ranks: Map<number, number>;
}) {
    const { tc } = useTranslation();

    return (
        <section className="grid gap-x-6 gap-y-5 py-9 rule-t last:pb-0 lg:grid-cols-[300px_1fr]">
            <h2 className="self-start type-headline text-[clamp(3rem,6vw,5rem)] first-letter:uppercase lg:sticky lg:top-6">
                {monthName(month.month)}
                <span className="mt-2 block font-sans text-base font-medium tracking-normal text-ink-muted not-italic">
                    {tc('journal.month_count', month.entries.length)}
                </span>
            </h2>
            <ol className="grid gap-6.5">
                {month.entries.map((entry) => (
                    <JournalLine
                        key={entry.id}
                        entry={entry}
                        rank={ranks.get(entry.id) ?? null}
                    />
                ))}
            </ol>
        </section>
    );
}

function JournalLine({
    entry,
    rank,
}: {
    entry: LibraryEntry;
    rank: number | null;
}) {
    const { t, tc } = useTranslation();

    if (entry.game === undefined || entry.finished_on === null) {
        return null;
    }

    const abandoned = entry.status === 'abandoned';
    const date = formatDate(entry.finished_on, {
        day: 'numeric',
        month: 'short',
    });
    const when = t(abandoned ? 'journal.abandoned_on' : 'journal.finished_on', {
        date,
    });
    const took =
        entry.started_on === null
            ? null
            : tc(
                  'journal.took_days',
                  daysBetween(entry.started_on, entry.finished_on),
              );
    // The scoreless sticker: the line prints the rating (or the stamp).
    const glued = { ...entry, rating: null };

    return (
        <li>
            <Link
                href={show(entry.game.slug)}
                viewTransition
                onClick={carrySticker}
                className="group grid grid-cols-[88px_1fr_auto] items-center gap-3.5 focus-visible:outline-offset-8 sm:grid-cols-[clamp(96px,14vw,150px)_1fr_auto] sm:gap-[clamp(16px,3vw,36px)]"
            >
                <span
                    aria-hidden="true"
                    className={cn(abandoned && 'max-sm:row-span-2')}
                >
                    <Sticker game={entry.game} entry={glued} />
                </span>
                <span className="grid min-w-0 gap-1 leading-snug">
                    <span className="type-headline text-[clamp(1.7rem,3.6vw,2.9rem)] text-balance wrap-anywhere decoration-3 underline-offset-5 group-hover:underline">
                        {entry.game.name}
                    </span>
                    <span className="block text-[15px] text-ink-muted first-letter:uppercase">
                        {rank !== null && `${rank}.º, `}
                        {[when, took].filter(Boolean).join(', ')}
                        {entry.platform && `. ${entry.platform}`}
                    </span>
                    {entry.completed && (
                        <CompletedBadge className="text-[15px]" />
                    )}
                </span>
                {abandoned ? (
                    <AbandonedStamp className="max-sm:col-start-2 max-sm:justify-self-start" />
                ) : (
                    <Score
                        rating={entry.rating}
                        className="pr-1.5 text-right text-[clamp(4rem,9vw,7.5rem)] leading-[0.8]"
                    />
                )}
            </Link>
        </li>
    );
}

function NowPlaying({
    entries,
    className,
}: {
    entries: LibraryEntry[];
    className?: string;
}) {
    const { t } = useTranslation();

    if (entries.length === 0) {
        return null;
    }

    return (
        <section aria-labelledby="now-playing" className={className}>
            <SectionHeading id="now-playing">
                {t('journal.now_playing')}
            </SectionHeading>
            <ul className="mt-5 flex flex-wrap gap-x-8 gap-y-3.5">
                {entries.map((entry) =>
                    entry.game === undefined ? null : (
                        <li key={entry.id} className="max-w-full">
                            <Link
                                href={show(entry.game.slug)}
                                viewTransition
                                onClick={carrySticker}
                                className="group flex items-center gap-3.5"
                            >
                                <span
                                    aria-hidden="true"
                                    className="w-16 shrink-0"
                                >
                                    <Sticker
                                        game={entry.game}
                                        entry={entry}
                                        size="sm"
                                    />
                                </span>
                                <span className="min-w-0 leading-snug">
                                    <span className="line-clamp-2 font-bold decoration-2 underline-offset-4 group-hover:underline">
                                        {entry.game.name}
                                    </span>
                                    {entry.platform && (
                                        <span className="block text-[15px] text-ink-muted">
                                            {entry.platform}
                                        </span>
                                    )}
                                </span>
                            </Link>
                        </li>
                    ),
                )}
            </ul>
        </section>
    );
}

/** `owner` is the other user's @username, or null when it's your own. */
function JournalEmpty({ owner }: { owner: string | null }) {
    const { t } = useTranslation();

    return (
        <section>
            <h1 className={pageTitleClass}>
                {t('journal.nav')}
                {owner !== null && ` ${owner}`}
            </h1>
            <div className={cn(emptyClass, 'mt-8')}>
                <p className="max-w-md">
                    {owner === null
                        ? t('journal.empty_all')
                        : t('journal.empty_all_of', { name: owner })}
                </p>
                {owner === null && (
                    <Link
                        href={search()}
                        className={buttonClass('primary', 'md', 'mt-6')}
                    >
                        <SearchIcon className="size-5" />
                        {t('games.search.nav')}
                    </Link>
                )}
            </div>
        </section>
    );
}
