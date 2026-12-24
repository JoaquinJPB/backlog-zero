import { Head, Link, router, usePage } from '@inertiajs/react';
import AppLayout from '@/components/app-layout';
import Figure from '@/components/figure';
import GameCover from '@/components/game-cover';
import { SearchIcon } from '@/components/icons';
import Score, { formatAverage } from '@/components/score';
import SectionHeading from '@/components/section-heading';
import Select from '@/components/select';
import { useTranslation } from '@/lib/i18n';
import { shortPlatform } from '@/lib/platform';
import { carrySticker } from '@/lib/sticker-motion';
import {
    buttonClass,
    emptyClass,
    formatDate,
    pageTitleClass,
    rowClass,
    rowCoverClass,
    sectionTitleClass,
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

    // Filters apply within the selected year; switching year (the tabs
    // above) drops the platform, which may not exist in the other year.
    function applyFilters(next: Partial<JournalFilters>): void {
        router.get(journalRoute({}).url, query(year, { ...filters, ...next }), {
            preserveScroll: true,
            preserveState: true,
            replace: true,
        });
    }

    if (years.length === 0) {
        return (
            <AppLayout
                band={
                    <h1 className={pageTitleClass}>
                        {t('journal.nav')}
                        {!isOwn && ` ${handle}`}
                    </h1>
                }
            >
                <Head title={isOwn ? title : `${title} · ${handle}`} />
                <JournalEmpty owner={isOwn ? null : handle} />
                <NowPlaying entries={playing} className="mt-section" />
            </AppLayout>
        );
    }

    return (
        <AppLayout
            bandClassName="pb-0"
            band={
                <>
                    {!isOwn && (
                        <Link
                            href={profileOf(owner.username)}
                            className="inline-flex min-h-11 items-center font-bold hover:underline"
                        >
                            {handle}
                        </Link>
                    )}
                    <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
                        <h1 className={pageTitleClass}>{title}</h1>
                        <dl className="flex flex-wrap gap-x-7 gap-y-1">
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
                    <nav
                        aria-label={t('journal.year_label')}
                        className="mt-4 flex max-w-full [scrollbar-width:none] gap-7 overflow-x-auto"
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
                                className={tabClass(option.year === year)}
                            >
                                {option.year}
                                <span className="type-headline">
                                    {option.count}
                                </span>
                            </Link>
                        ))}
                    </nav>
                </>
            }
        >
            <Head title={isOwn ? title : `${title} · ${handle}`} />
            <Filters
                platforms={platforms}
                filters={filters}
                onChange={applyFilters}
            />

            <NowPlaying entries={playing} className="mt-8" />

            <div className="mt-8 space-y-9">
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
        <div className="flex min-w-0 items-center gap-x-6 gap-y-3 max-sm:basis-full max-sm:flex-wrap">
            {platforms.length > 0 && (
                <label className="min-w-0 max-sm:basis-full">
                    {/* The select's own "Plataforma: todas" says it. */}
                    <span className="sr-only">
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
                        wrapperClassName="min-w-0"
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

/** A month of the year: its name at the side, and a row per game. */
function MonthRow({
    month,
    ranks,
}: {
    month: JournalMonth;
    ranks: Map<number, number>;
}) {
    const { tc } = useTranslation();
    const headingId = `month-${month.month}`;

    return (
        <section
            aria-labelledby={headingId}
            className="grid gap-x-8 gap-y-3 lg:grid-cols-[12rem_minmax(0,1fr)]"
        >
            <div className="flex items-baseline justify-between gap-4 self-start lg:sticky lg:top-6 lg:block">
                <h2 id={headingId} className={sectionTitleClass}>
                    <span className="block first-letter:uppercase">
                        {monthName(month.month)}
                    </span>
                </h2>
                <p className="text-ink-muted lg:mt-1.5">
                    {tc('journal.month_count', month.entries.length)}
                </p>
            </div>
            <ol className="grid min-w-0 gap-2.5">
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

    return (
        <li>
            <Link
                href={show(entry.game.slug)}
                viewTransition
                onClick={carrySticker}
                className={cn(rowClass, 'group focus-visible:outline-offset-2')}
            >
                <span
                    aria-hidden="true"
                    className={cn(rowCoverClass, 'w-15 md:w-19')}
                >
                    <GameCover
                        imageId={entry.game.cover_image_id}
                        name={entry.game.name}
                        className="rounded-[3px]"
                    />
                </span>
                <span className="flex min-w-0 flex-1 flex-col justify-center px-3.5 py-2 md:px-6">
                    <span className="line-clamp-2 type-headline text-xl leading-[1.1] wrap-anywhere group-hover:underline md:text-[1.75rem]">
                        {entry.game.name}
                    </span>
                    <span className="mt-1.5 block text-sm leading-snug text-ink-muted md:text-base">
                        {/* A finished game's place in the year comes first. */}
                        {rank !== null && `${rank}.º, `}
                        <span
                            className={cn(
                                rank === null &&
                                    'inline-block first-letter:uppercase',
                            )}
                        >
                            {[
                                when,
                                took,
                                entry.platform && shortPlatform(entry.platform),
                            ]
                                .filter(Boolean)
                                .join(', ')}
                        </span>
                    </span>
                </span>
                <Score
                    status={entry.status}
                    rating={entry.rating}
                    completed={entry.completed}
                    className="w-16 text-4xl md:w-28 md:text-6xl"
                />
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
            <ul className="mt-3 grid gap-2.5 sm:grid-cols-2 sm:gap-3.5 xl:grid-cols-4">
                {entries.map((entry) =>
                    entry.game === undefined ? null : (
                        <li key={entry.id} className="min-w-0">
                            <Link
                                href={show(entry.game.slug)}
                                viewTransition
                                onClick={carrySticker}
                                className={cn(rowClass, 'group h-full')}
                            >
                                <span
                                    aria-hidden="true"
                                    className={cn(rowCoverClass, 'w-13')}
                                >
                                    <GameCover
                                        imageId={entry.game.cover_image_id}
                                        name={entry.game.name}
                                        resolution="small"
                                        className="rounded-[3px]"
                                    />
                                </span>
                                <span className="flex min-w-0 flex-1 flex-col justify-center px-3 py-1.5 leading-snug">
                                    <span className="line-clamp-2 text-[15px] leading-[1.2] font-bold group-hover:underline">
                                        {entry.game.name}
                                    </span>
                                    {entry.platform && (
                                        <span className="mt-0.5 block text-sm text-ink-muted">
                                            {shortPlatform(entry.platform)}
                                        </span>
                                    )}
                                </span>
                                <Score
                                    status={entry.status}
                                    rating={entry.rating}
                                    completed={entry.completed}
                                />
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
        <div className={emptyClass}>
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
    );
}
