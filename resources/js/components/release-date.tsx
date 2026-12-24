import { usePage } from '@inertiajs/react';
import { formatReleaseDate } from '@/lib/release-date';

/** A plain release day ('YYYY-MM-DD') as "vie, 5 dic". */
export default function ReleaseDate({ date }: { date: string }) {
    const { locale } = usePage().props;

    return <time dateTime={date}>{formatReleaseDate(date, locale)}</time>;
}
