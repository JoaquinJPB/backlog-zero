/**
 * 'YYYY-MM-DD' as a local calendar date. `new Date('YYYY-MM-DD')` parses as
 * UTC midnight, which is the day before west of Greenwich.
 */
export function parseLocalDate(date: string): Date {
    const [year, month, day] = date.split('-').map(Number);

    return new Date(year, month - 1, day);
}

/** "vie, 5 dic", with the day numeral split out so it can be set as a score. */
export function releaseDateParts(
    date: string,
    locale: string,
): Intl.DateTimeFormatPart[] {
    return new Intl.DateTimeFormat(locale, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
    }).formatToParts(parseLocalDate(date));
}
