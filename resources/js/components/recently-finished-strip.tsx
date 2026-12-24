import { Link } from '@inertiajs/react';
import CompletedBadge from '@/components/completed-badge';
import Rail from '@/components/rail';
import StickerLink from '@/components/sticker-link';
import { useTranslation } from '@/lib/i18n';
import { show as profileShow } from '@/routes/profile';
import type { RecentlyFinishedEntry } from '@/types/library';

/**
 * The landing's "who finished what": each sticker with its score (or the
 * abandoned stamp), who finished it, where and how long ago. The server
 * sorts it latest first and counts the days.
 */
export default function RecentlyFinishedStrip({
    entries,
}: {
    entries: RecentlyFinishedEntry[];
}) {
    const { t } = useTranslation();

    // Nobody finished anything lately: no section at all, not an empty one.
    if (entries.length === 0) {
        return null;
    }

    return (
        <Rail
            title={t('welcome.finished.title')}
            previousLabel={t('welcome.finished.previous')}
            nextLabel={t('welcome.finished.next')}
            count={entries.length}
        >
            {entries.map((entry) => (
                <FinishedGame
                    key={`${entry.user.id}-${entry.game.slug}`}
                    entry={entry}
                />
            ))}
        </Rail>
    );
}

function FinishedGame({ entry }: { entry: RecentlyFinishedEntry }) {
    const { t, tc } = useTranslation();
    const { user, game } = entry;

    return (
        <li className="w-37 shrink-0 snap-start sm:w-41">
            <StickerLink game={game} entry={entry}>
                {entry.status === 'abandoned' && (
                    <span className="sr-only">
                        {t('library.statuses.abandoned')}
                    </span>
                )}
            </StickerLink>
            <p className="mt-1 text-[15px] leading-snug text-ink-muted">
                <Link
                    href={profileShow(user.username)}
                    className="font-bold wrap-anywhere text-ink decoration-2 underline-offset-4 hover:underline"
                >
                    @{user.username}
                </Link>
                {entry.platform !== null && `, ${entry.platform}`}.{' '}
                <time dateTime={entry.finished_on}>
                    {tc('welcome.finished.days_ago', entry.days_ago)}
                </time>
            </p>
            {entry.completed && <CompletedBadge className="mt-1 text-[15px]" />}
        </li>
    );
}
