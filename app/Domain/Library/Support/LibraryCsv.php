<?php

namespace App\Domain\Library\Support;

use App\Domain\Library\Models\LibraryEntry;

/**
 * The library CSV format, shared by the export and ImportLibraryAction.
 * The import keys on `igdb_id`; when it's empty, `title` is used to look
 * the game up by exact name (ignoring case).
 */
final class LibraryCsv
{
    public const COLUMNS = ['igdb_id', 'title', 'status', 'rating', 'completed', 'platform', 'started_on', 'finished_on'];

    /**
     * Needs game and platform loaded.
     *
     * @return list<string>
     */
    public static function row(LibraryEntry $entry): array
    {
        return [
            (string) $entry->game->igdb_id,
            self::escape($entry->game->name),
            $entry->status->value,
            $entry->rating === null ? '' : (string) $entry->rating,
            $entry->completed ? '1' : '0',
            self::escape($entry->platform->name ?? ''),
            $entry->started_on?->toDateString() ?? '',
            $entry->finished_on?->toDateString() ?? '',
        ];
    }

    /**
     * Spreadsheets run cells starting with these as formulas (CSV
     * injection), some after leading spaces, and `|` is used for DDE; a
     * leading apostrophe makes them plain text. The import strips it again
     * from the only text cell it reads (platform).
     */
    public static function escape(string $value): string
    {
        $first = ltrim($value, ' ')[0] ?? '';

        return $first !== '' && str_contains("=+-@|\t\r", $first) ? "'".$value : $value;
    }

    public static function unescape(string $value): string
    {
        return str_starts_with($value, "'") ? substr($value, 1) : $value;
    }
}
