import CompletedBadge from '@/components/completed-badge';
import StickerLink from '@/components/sticker-link';
import { useTranslation } from '@/lib/i18n';
import { formatDate } from '@/lib/ui';
import type { LibraryEntry } from '@/types/library';

/**
 * One library entry in an album: the sticker, its title and, in small
 * print, status, platform and dates. `sortedBy` names the date the album is
 * ordered by: that date is shown on every screen size and in full ink, so
 * the order explains itself.
 */
export default function LibrarySticker({
    entry,
    sortedBy = null,
    showDates = true,
}: {
    entry: LibraryEntry;
    sortedBy?: 'started' | 'finished' | null;
    showDates?: boolean;
}) {
    const { t } = useTranslation();

    if (entry.game === undefined) {
        return null;
    }

    const endLabel =
        entry.status === 'abandoned' ? 'library.abandoned' : 'library.finished';

    return (
        <li className="min-w-0">
            <StickerLink
                game={entry.game}
                entry={entry}
                year={showDates ? entry.game.year : null}
            >
                <span className="mt-1 grid gap-0.5 text-[15px] leading-snug text-ink-muted">
                    <span>
                        {[t(`library.statuses.${entry.status}`), entry.platform]
                            .filter(Boolean)
                            .join(', ')}
                    </span>
                    {showDates && entry.started_on !== null && (
                        <span className={dateClass(sortedBy === 'started')}>
                            {t('library.started', {
                                date: formatDate(entry.started_on),
                            })}
                        </span>
                    )}
                    {showDates && entry.finished_on !== null && (
                        <span className={dateClass(sortedBy === 'finished')}>
                            {t(endLabel, {
                                date: formatDate(entry.finished_on),
                            })}
                        </span>
                    )}
                    {entry.completed && <CompletedBadge />}
                </span>
            </StickerLink>
        </li>
    );
}

/** Dates hide on phones unless the album is sorted by them. */
function dateClass(isSortKey: boolean): string {
    return isSortKey ? 'text-ink' : 'max-sm:hidden';
}
