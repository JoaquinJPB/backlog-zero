/**
 * 'YYYY-MM-DD' as a local calendar date. `new Date('YYYY-MM-DD')` parses as
 * UTC midnight, which is the day before west of Greenwich.
 */
export function parseLocalDate(date: string): Date {
    const [year, month, day] = date.split('-').map(Number);

    return new Date(year, month - 1, day);
}

/** "vie, 5 dic". */
export function formatReleaseDate(date: string, locale: string): string {
    return new Intl.DateTimeFormat(locale, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
    }).format(parseLocalDate(date));
}
