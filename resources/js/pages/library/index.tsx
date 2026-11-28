import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import AppLayout from '@/components/app-layout';
import GameRow from '@/components/game-row';
import { LibraryIcon, SearchIcon, TrophyIcon } from '@/components/icons';
import PaginationNav from '@/components/pagination-nav';
import type { Pagination } from '@/components/pagination-nav';
import { useTranslation } from '@/lib/i18n';
import { STATUS_INK } from '@/lib/status';
import { buttonClass, pillClass } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { search } from '@/routes/games';
import { index, show } from '@/routes/library';
import type { GameStatus, LibraryEntry } from '@/types/library';
import type { RouteQueryOptions } from '@/wayfinder';
import { GAME_STATUSES } from '@/types/library';

interface LibraryPageProps {
    owner: {
        name: string;
        username: string;
        avatar_url: string | null;
    };
    status: GameStatus | null;
    /** Only games at 100% (the "Completista" tab). */
    completed: boolean;
    counts: Record<GameStatus | 'all' | 'completed', number>;
    entries: LibraryEntry[];
    pagination: Pagination;
}

export default function LibraryPage({
    owner,
    status,
    completed,
    counts,
    entries,
    pagination,
}: LibraryPageProps) {
    const { t } = useTranslation();
    const { auth } = usePage().props;
    const isOwn = auth.user?.username === owner.username;
    const title = isOwn
        ? t('library.title')
        : t('library.title_of', { name: `@${owner.username}` });
    // Keep the status tabs on the library being looked at.
    const tabsRoute = (options: RouteQueryOptions) =>
        isOwn ? index(options) : show(owner.username, options);
    const tabsRef = useRef<HTMLElement>(null);

    // On phones the tabs scroll sideways: bring the current one into view
    // (horizontally only, so the page itself never jumps).
    useEffect(() => {
        const nav = tabsRef.current;
        const current = nav?.querySelector<HTMLElement>(
            '[aria-current="page"]',
        );

        if (!nav || !current) {
            return;
        }

        const navBox = nav.getBoundingClientRect();
        const tabBox = current.getBoundingClientRect();

        if (tabBox.left < navBox.left || tabBox.right > navBox.right) {
            nav.scrollLeft += tabBox.left - navBox.left - 16;
        }
    }, [status, completed]);

    const tabs: LibraryTab[] = [
        {
            id: 'all',
            label: t('library.all'),
            count: counts.all,
            query: {},
            current: status === null && !completed,
            marker: null,
        },
        ...GAME_STATUSES.map((value) => ({
            id: value,
            label: t(`library.statuses.${value}`),
            count: counts[value],
            query: { status: value },
            current: status === value && !completed,
            marker: (
                <span
                    aria-hidden="true"
                    className={cn('size-2 rounded-full', STATUS_INK[value].dot)}
                />
            ),
        })),
        {
            id: 'completed',
            label: t('library.completionist'),
            count: counts.completed,
            query: { completed: 1 },
            current: completed,
            marker: (
                <TrophyIcon
                    filled
                    aria-hidden="true"
                    className="size-3.5 text-gold"
                />
            ),
        },
    ];

    return (
        <AppLayout>
            <Head title={title} />
            <header className="flex items-baseline justify-between gap-4">
                <h1 className="font-marquee text-[1.7rem] leading-tight sm:text-5xl">
                    {title}
                </h1>
                <span className="font-score text-3xl text-ink-faint sm:text-5xl">
                    {counts.all}
                </span>
            </header>

            <nav
                ref={tabsRef}
                className="-mx-4 mt-6 flex [scrollbar-width:none] gap-2 overflow-x-auto border-b border-rule px-4 pb-5 sm:mx-0 sm:flex-wrap sm:px-0"
                aria-label={t('library.status_label')}
            >
                {tabs.map((tab) => (
                    <Link
                        key={tab.id}
                        href={tabsRoute({ query: tab.query })}
                        aria-current={tab.current ? 'page' : undefined}
                        preserveScroll
                        className={pillClass(tab.current)}
                    >
                        {tab.marker}
                        {/* Baseline, not centre: the smaller count would float above the label. */}
                        <span className="inline-flex items-baseline gap-2">
                            {tab.label}
                            <span className="font-score text-xs opacity-60">
                                {tab.count}
                            </span>
                        </span>
                    </Link>
                ))}
            </nav>

            {entries.length === 0 ? (
                <LibraryEmpty
                    owner={isOwn ? null : `@${owner.username}`}
                    completed={completed}
                />
            ) : (
                <ul>
                    {entries.map((entry) => (
                        <GameRow key={entry.id} entry={entry} />
                    ))}
                </ul>
            )}

            <PaginationNav pagination={pagination} />
        </AppLayout>
    );
}

interface LibraryTab {
    id: string;
    label: string;
    count: number;
    query: RouteQueryOptions['query'];
    current: boolean;
    /** Status dot or trophy shown before the label. */
    marker: ReactNode;
}

/** `owner` is the other user's @username, or null when it's your own. */
function LibraryEmpty({
    owner,
    completed,
}: {
    owner: string | null;
    completed: boolean;
}) {
    const { t } = useTranslation();
    const message = completed
        ? owner === null
            ? t('library.empty_completed')
            : t('library.empty_completed_of', { name: owner })
        : owner === null
          ? t('library.empty')
          : t('library.empty_of', { name: owner });
    // Games reach 100% from their own page, not from search.
    const showSearch = owner === null && !completed;

    return (
        <div className="mt-8 flex flex-col items-center rounded-xl border border-dashed border-rule-strong px-6 py-12 text-center">
            {completed ? (
                <TrophyIcon className="size-9 text-ink-faint" />
            ) : (
                <LibraryIcon className="size-9 text-ink-faint" />
            )}
            <p className="mt-4 max-w-sm text-ink-muted">{message}</p>
            {showSearch && (
                <Link
                    href={search()}
                    className={buttonClass('primary', 'md', 'mt-6')}
                >
                    <SearchIcon className="size-[18px]" />
                    {t('games.search.nav')}
                </Link>
            )}
        </div>
    );
}
