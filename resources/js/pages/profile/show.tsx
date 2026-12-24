import { Head, Link, usePage } from '@inertiajs/react';
import AppLayout from '@/components/app-layout';
import Avatar from '@/components/avatar';
import BarList from '@/components/bar-list';
import type { BarItem } from '@/components/bar-list';
import FavoriteGames from '@/components/favorite-games';
import {
    JournalIcon,
    LibraryIcon,
    LogOutIcon,
    SettingsIcon,
    TrophyIcon,
    UsersIcon,
} from '@/components/icons';
import LibrarySticker from '@/components/library-sticker';
import PaginationNav from '@/components/pagination-nav';
import type { Pagination } from '@/components/pagination-nav';
import RatingHistogram from '@/components/rating-histogram';
import { formatAverage } from '@/components/score';
import SectionHeading from '@/components/section-heading';
import { useTranslation } from '@/lib/i18n';
import {
    buttonClass,
    emptyClass,
    gridClass,
    pageTitleClass,
    sectionTitleClass,
    panelClass,
} from '@/lib/ui';
import { cn } from '@/lib/utils';
import { logout } from '@/routes';
import { index as friendsIndex } from '@/routes/friends';
import { index as journalIndex, show as journalOf } from '@/routes/journal';
import { index as libraryIndex, show as libraryOf } from '@/routes/library';
import { profile as settingsProfile } from '@/routes/settings';
import type { GameSummary } from '@/types/games';
import type { LibraryEntry } from '@/types/library';
import type { RouteDefinition } from '@/wayfinder';

interface RankedItem {
    id: number;
    name: string;
    count: number;
}

// Mirrors ShowProfileController::statsProps().
interface ProfileStats {
    counts: {
        library: number;
        finished: number;
        finished_this_year: number;
        playing: number;
        backlog: number;
        abandoned: number;
        completed: number;
    };
    current_year: number;
    /** 1-10 scale, one decimal. */
    average_rating: number | null;
    /** Ten counts: index 0 is rating 1, index 9 is rating 10. */
    rating_histogram: number[];
    finished_per_year: { year: number; count: number }[];
    completed_platforms: {
        id: number | null;
        name: string | null;
        count: number;
    }[];
    top_platforms: RankedItem[];
    top_genres: RankedItem[];
}

interface ProfilePageProps {
    profile: {
        name: string;
        username: string;
        avatar_url: string | null;
    };
    stats: ProfileStats;
    favorites: GameSummary[];
    games: LibraryEntry[];
    pagination: Pagination;
}

export default function ProfilePage({
    profile,
    stats,
    favorites,
    games,
    pagination,
}: ProfilePageProps) {
    const { t, tc } = useTranslation();
    const { auth } = usePage().props;
    const isOwn = auth.user?.username === profile.username;
    const libraryRoute = (query: { rating: number } | { completed: 1 }) =>
        isOwn
            ? libraryIndex({ query })
            : libraryOf(profile.username, { query });
    const toBar = (item: RankedItem): BarItem => ({
        key: item.id,
        label: item.name,
        count: item.count,
        countLabel: tc('profile.game_count', item.count),
    });
    const journalRoute = (year: number) =>
        isOwn
            ? journalIndex({ query: { year } })
            : journalOf(profile.username, { query: { year } });

    return (
        <AppLayout
            band={
                <>
                    <ProfileHeader profile={profile} isOwn={isOwn} />
                    <FavoriteGames games={favorites} />
                </>
            }
        >
            <Head title={`${profile.name} (@${profile.username})`} />

            <div className="space-y-section">
                {/* The collection's record: the scores beside the counts. */}
                <div
                    className={cn(
                        panelClass,
                        'grid gap-x-14 gap-y-9 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]',
                    )}
                >
                    <Ratings
                        histogram={stats.rating_histogram}
                        average={stats.average_rating}
                        // "Todos" tab with ?rating=N lists exactly what each
                        // column counts.
                        libraryHref={(rating) => libraryRoute({ rating })}
                    />
                    <Counts stats={stats} />
                </div>

                <div className="grid gap-x-12 gap-y-9 md:grid-cols-2 xl:grid-cols-3">
                    <Ranking
                        title={t('profile.per_year_title')}
                        items={stats.finished_per_year.map((row) => ({
                            key: row.year,
                            label: String(row.year),
                            count: row.count,
                            countLabel: tc('profile.game_count', row.count),
                            href: journalRoute(row.year),
                            linkLabel: `${row.year}: ${tc('profile.game_count', row.count)}`,
                        }))}
                    />
                    <Ranking
                        title={t('profile.top_platforms')}
                        items={stats.top_platforms.map(toBar)}
                    />
                    <Ranking
                        title={t('profile.top_genres')}
                        items={stats.top_genres.map(toBar)}
                    />
                </div>

                <Completed
                    count={stats.counts.completed}
                    platforms={stats.completed_platforms}
                    href={libraryRoute({ completed: 1 })}
                />

                <section aria-labelledby="games-heading">
                    <SectionHeading id="games-heading">
                        {t('profile.games_title')}
                    </SectionHeading>
                    {games.length === 0 ? (
                        <p className={cn(emptyClass, 'mt-6')}>
                            {t('profile.games_empty')}
                        </p>
                    ) : (
                        <ul className={cn(gridClass, 'mt-4')}>
                            {games.map((entry) => (
                                <LibrarySticker
                                    key={entry.id}
                                    entry={entry}
                                    showDates={false}
                                />
                            ))}
                        </ul>
                    )}
                    <PaginationNav pagination={pagination} />
                </section>
            </div>
        </AppLayout>
    );
}

function ProfileHeader({
    profile,
    isOwn,
}: {
    profile: ProfilePageProps['profile'];
    isOwn: boolean;
}) {
    const { t } = useTranslation();

    return (
        <header>
            <div className="flex flex-wrap items-center gap-x-5.5 gap-y-5">
                <Avatar
                    url={profile.avatar_url}
                    name={profile.name}
                    className="size-20 rounded-md text-4xl md:size-24"
                />
                <div className="min-w-0 flex-1 basis-52">
                    <h1 className={pageTitleClass}>{profile.name}</h1>
                    <p className="mt-1.5 text-lg text-ink-muted">
                        @{profile.username}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                    {isOwn ? (
                        <>
                            <Link
                                href={settingsProfile()}
                                className={buttonClass('secondary')}
                            >
                                <SettingsIcon className="size-5" />
                                {t('profile.edit')}
                            </Link>
                            {/* Below lg these two are not in the tab bar. */}
                            <Link
                                href={friendsIndex()}
                                className={buttonClass(
                                    'secondary',
                                    'md',
                                    'lg:hidden',
                                )}
                            >
                                <UsersIcon className="size-5" />
                                {t('friends.nav')}
                            </Link>
                            <Link
                                href={logout()}
                                as="button"
                                className={buttonClass(
                                    'ghost',
                                    'md',
                                    'px-2 lg:hidden',
                                )}
                            >
                                <LogOutIcon className="size-5" />
                                {t('auth.logout')}
                            </Link>
                        </>
                    ) : (
                        <>
                            <Link
                                href={journalOf(profile.username)}
                                className={buttonClass('secondary')}
                            >
                                <JournalIcon className="size-5" />
                                {t('journal.nav')}
                            </Link>
                            <Link
                                href={libraryOf(profile.username)}
                                className={buttonClass('secondary')}
                            >
                                <LibraryIcon className="size-5" />
                                {t('nav.library_short')}
                            </Link>
                        </>
                    )}
                </div>
            </div>
            {isOwn && (
                <p className="mt-4 text-ink-muted">
                    {t('profile.visible_note')}
                </p>
            )}
        </header>
    );
}

function Counts({ stats }: { stats: ProfileStats }) {
    const { t } = useTranslation();
    const { counts } = stats;
    const cells: { label: string; value: number }[] = [
        { label: t('profile.counts.finished'), value: counts.finished },
        {
            label: t('profile.counts.finished_this_year', {
                year: stats.current_year,
            }),
            value: counts.finished_this_year,
        },
        { label: t('profile.counts.playing'), value: counts.playing },
        { label: t('profile.counts.backlog'), value: counts.backlog },
        { label: t('profile.counts.abandoned'), value: counts.abandoned },
        { label: t('profile.counts.library'), value: counts.library },
    ];

    return (
        <dl className="self-end">
            {cells.map((cell) => (
                <div
                    key={cell.label}
                    className="flex items-baseline justify-between gap-4 py-2 rule-t"
                >
                    <dt>{cell.label}</dt>
                    <dd className="type-headline text-3xl">{cell.value}</dd>
                </div>
            ))}
        </dl>
    );
}

function Ratings({
    histogram,
    average,
    libraryHref,
}: {
    histogram: number[];
    average: number | null;
    libraryHref: (rating: number) => RouteDefinition<'get'>;
}) {
    const { t, tc } = useTranslation();
    const rated = histogram.reduce((sum, count) => sum + count, 0);

    return (
        <section className="min-w-0">
            <h2 className={sectionTitleClass}>{t('profile.ratings_title')}</h2>
            {average === null ? (
                <p className="mt-4 text-ink-muted">{t('profile.no_ratings')}</p>
            ) : (
                <>
                    <p className="mt-4 flex items-end gap-4">
                        <span className="type-headline text-8xl leading-[0.8] text-accent">
                            {formatAverage(average)}
                        </span>
                        <span className="leading-snug text-ink-muted">
                            {t('profile.average_rating')}
                            <span className="block">
                                {tc('profile.rated_count', rated)}
                            </span>
                        </span>
                    </p>
                    <RatingHistogram
                        histogram={histogram}
                        libraryHref={libraryHref}
                    />
                </>
            )}
        </section>
    );
}

function Ranking({ title, items }: { title: string; items: BarItem[] }) {
    const { t } = useTranslation();

    return (
        // Subgrid: a heading that wraps doesn't push its bars out of line.
        <section className="row-span-2 grid grid-rows-subgrid gap-y-0">
            <SectionHeading className="self-end">{title}</SectionHeading>
            {items.length === 0 ? (
                <p className="mt-4 text-ink-muted">
                    {t('profile.nothing_yet')}
                </p>
            ) : (
                <div>
                    <BarList items={items} />
                </div>
            )}
        </section>
    );
}

/** Named platforms before the rest are folded into "Otras". */
const COMPLETED_PLATFORMS = 5;

function completedBars(
    platforms: ProfileStats['completed_platforms'],
    unnamed: string,
    other: string,
    countLabel: (count: number) => string,
): BarItem[] {
    const folds = platforms.length > COMPLETED_PLATFORMS;
    const shown = folds ? COMPLETED_PLATFORMS - 1 : COMPLETED_PLATFORMS;
    const bars = platforms.slice(0, shown).map((platform) => ({
        key: platform.id ?? 'none',
        label: platform.name ?? unnamed,
        count: platform.count,
        countLabel: countLabel(platform.count),
    }));

    if (!folds) {
        return bars;
    }

    const rest = platforms
        .slice(shown)
        .reduce((sum, platform) => sum + platform.count, 0);

    return [
        ...bars,
        {
            key: 'other',
            label: other,
            count: rest,
            countLabel: countLabel(rest),
        },
    ];
}

/** The 100% games: how many, and on which platforms. */
function Completed({
    count,
    platforms,
    href,
}: {
    count: number;
    platforms: ProfileStats['completed_platforms'];
    href: RouteDefinition<'get'>;
}) {
    const { t, tc } = useTranslation();

    return (
        <section className={panelClass}>
            <SectionHeading>{t('profile.completed_title')}</SectionHeading>
            {count === 0 ? (
                <p className="mt-4 text-ink-muted">
                    {tc('profile.completed_count', 0)}
                </p>
            ) : (
                <div className="mt-5 grid items-start gap-x-14 gap-y-6 md:grid-cols-2">
                    <div>
                        <p className="flex items-center gap-3 type-headline text-4xl text-accent md:text-5xl">
                            <TrophyIcon
                                filled
                                className="size-[0.8em] shrink-0"
                            />
                            {t('profile.completista')}
                        </p>
                        <p className="mt-2 text-lg">
                            {tc('profile.completed_count', count)}
                        </p>
                        <Link
                            href={href}
                            className={buttonClass('secondary', 'md', 'mt-5')}
                        >
                            {t('profile.completed_link')}
                        </Link>
                    </div>
                    <BarList
                        items={completedBars(
                            platforms,
                            t('library.platform_none'),
                            t('profile.completed_other_platforms'),
                            (total) => tc('profile.game_count', total),
                        )}
                    />
                </div>
            )}
        </section>
    );
}
