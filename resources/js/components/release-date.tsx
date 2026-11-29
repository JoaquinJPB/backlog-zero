import { usePage } from '@inertiajs/react';
import { releaseDateParts } from '@/lib/release-date';

/**
 * A plain release day ('YYYY-MM-DD') as "vie, 5 dic", with the day numeral
 * set as a score. Styling comes from the parent.
 */
export default function ReleaseDate({ date }: { date: string }) {
    const { locale } = usePage().props;

    return (
        <time dateTime={date}>
            {releaseDateParts(date, locale).map((part, i) =>
                part.type === 'day' ? (
                    <span key={i} className="font-score">
                        {part.value}
                    </span>
                ) : (
                    part.value
                ),
            )}
        </time>
    );
}
