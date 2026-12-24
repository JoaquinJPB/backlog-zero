import StickerLink from '@/components/sticker-link';
import { useTranslation } from '@/lib/i18n';
import { captionClass, formatDate, formatDateRange } from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { LibraryEntry } from '@/types/library';

type SortedDate = 'started' | 'finished' | null;

/**
 * One library entry. `sortedBy` names the date the list is ordered by: that
 * date alone is shown, in full ink, so the order explains itself.
 */
export default function LibrarySticker({
    entry,
    sortedBy = null,
    showDates = true,
}: {
    entry: LibraryEntry;
    sortedBy?: SortedDate;
    showDates?: boolean;
}) {
    if (entry.game === undefined) {
        return null;
    }

    return (
        <li>
            <StickerLink game={entry.game} entry={entry}>
                {showDates && <Dates entry={entry} sortedBy={sortedBy} />}
            </StickerLink>
        </li>
    );
}

function Dates({
    entry,
    sortedBy,
}: {
    entry: LibraryEntry;
    sortedBy: SortedDate;
}) {
    const { t } = useTranslation();
    const { started_on: start, finished_on: end } = entry;
    const started =
        start === null
            ? null
            : t('library.started', { date: formatDate(start) });
    const finished =
        end === null
            ? null
            : t(
                  entry.status === 'abandoned'
                      ? 'library.abandoned'
                      : 'library.finished',
                  { date: formatDate(end) },
              );

    if (started === null && finished === null) {
        return null;
    }

    const sorted =
        sortedBy === 'started'
            ? started
            : sortedBy === 'finished'
              ? finished
              : null;

    return (
        <span className={cn(captionClass, sorted !== null && 'text-ink')}>
            {/* Two dates read as a range; spelled out for screen readers. */}
            <span aria-hidden="true">
                {sorted ??
                    (start !== null && end !== null
                        ? formatDateRange(start, end)
                        : (started ?? finished))}
            </span>
            <span className="sr-only">
                {[started, finished].filter(Boolean).join(', ')}
            </span>
        </span>
    );
}
