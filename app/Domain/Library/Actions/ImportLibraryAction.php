<?php

namespace App\Domain\Library\Actions;

use App\Domain\Games\Models\Game;
use App\Domain\Games\Models\Platform;
use App\Domain\Library\Data\LibraryEntryData;
use App\Domain\Library\Data\LibraryImportResult;
use App\Domain\Library\Data\ParsedLibraryCsv;
use App\Domain\Library\Enums\GameStatus;
use App\Domain\Library\Exceptions\GameAlreadyInLibrary;
use App\Domain\Library\Exceptions\InvalidLibraryImport;
use App\Domain\Library\Models\LibraryEntry;
use App\Domain\Library\Support\LibraryCsv;
use App\Domain\Users\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Str;
use InvalidArgumentException;

/**
 * Adds the rows of a library CSV (LibraryCsv format) to a user's library.
 * Rows are independent: a bad row is reported with its line and the rest
 * still go in. Games already in the library (or repeated in the file) are
 * skipped, never overwritten. Every row goes through LibraryEntryData and
 * AddGameToLibraryAction, so the same invariants and events apply as in
 * the form; dates can't be in the future, like in the form.
 *
 * Two steps so the caller resolves the games in between (the Games module
 * owns the catalog; Library never calls it): parse() the file, get local
 * Game models for its igdbIds() (EnsureGamesByIgdbIdAction) and its
 * titles() (EnsureGamesByNameAction), then execute().
 *
 * @phpstan-import-type LibraryCsvRow from ParsedLibraryCsv
 */
final class ImportLibraryAction
{
    // ponytail: imports run inside the request; 500 new games (one upsert
    // each) fits Render + Neon's timeouts. A queued job is the upgrade path.
    public const MAX_ROWS = 500;

    /** igdb_id is a bigint; longer digit strings can't be real ids. */
    private const IGDB_ID_MAX_DIGITS = 18;

    /** Cell values quoted in error messages are cut to this length. */
    private const QUOTED_VALUE_LENGTH = 40;

    public function __construct(private readonly AddGameToLibraryAction $add) {}

    /**
     * @throws InvalidLibraryImport when the file as a whole is unusable
     */
    public function parse(string $path): ParsedLibraryCsv
    {
        return new ParsedLibraryCsv(array_map($this->parseRow(...), $this->read($path)));
    }

    /**
     * Platforms loaded on every game; a row whose game is missing is an error.
     *
     * @param  array<int, Game>  $gamesById  keyed by igdb_id
     * @param  array<string, Game>  $gamesByTitle  keyed by ParsedLibraryCsv::titleKey()
     */
    public function execute(User $user, ParsedLibraryCsv $parsed, array $gamesById, array $gamesByTitle = []): LibraryImportResult
    {
        $inLibrary = LibraryEntry::query()
            ->where('user_id', $user->id)
            ->whereIn('game_id', array_map(fn (Game $game): int => $game->id, [...array_values($gamesById), ...array_values($gamesByTitle)]))
            ->pluck('game_id')
            ->flip();

        $imported = 0;
        $skipped = 0;
        $errors = [];
        $errorCount = 0;
        $matches = [];
        $seen = [];

        foreach ($parsed->rows as $line => $row) {
            $error = is_string($row) ? $row : null;

            if (is_array($row)) {
                $byTitle = $row['igdb_id'] === null;
                $game = $byTitle
                    ? $gamesByTitle[ParsedLibraryCsv::titleKey($row['title'])] ?? null
                    : $gamesById[$row['igdb_id']] ?? null;

                if ($game === null) {
                    $error = $byTitle
                        ? $this->message('validation.library_import.unknown_title', ['title' => $this->quote($row['title'])])
                        : $this->message('validation.library_import.unknown_game', ['id' => $row['igdb_id']]);
                } elseif (isset($seen[$game->id]) || $inLibrary->has($game->id)) {
                    $skipped++;
                } else {
                    // Seen only once it's in the library: after a failed row,
                    // a later valid row for the same game still goes in.
                    try {
                        $error = $this->import($user, $game, $row);

                        if ($error === null) {
                            $seen[$game->id] = true;
                            $imported++;

                            if ($byTitle && count($matches) < LibraryImportResult::MAX_MATCHES) {
                                $matches[] = [
                                    'line' => $line,
                                    'title' => $row['title'],
                                    'game' => $game->name,
                                    'year' => $game->first_release_date?->year,
                                ];
                            }
                        }
                    } catch (GameAlreadyInLibrary) {
                        // Added since we looked (another tab, a double submit).
                        $seen[$game->id] = true;
                        $skipped++;
                    }
                }
            }

            if ($error !== null) {
                $errorCount++;

                if (count($errors) < LibraryImportResult::MAX_ERRORS) {
                    $errors[] = ['line' => $line, 'message' => $error];
                }
            }
        }

        return new LibraryImportResult($imported, $skipped, $errors, $errorCount, $matches);
    }

    /**
     * Data rows keyed by their 1-based line (the header is line 1; a quoted
     * cell spanning lines counts as one), as column => trimmed cell.
     * Blank rows are left out.
     *
     * @return array<int, array<string, string>>
     *
     * @throws InvalidLibraryImport
     */
    private function read(string $path): array
    {
        $contents = @file_get_contents($path);

        if ($contents === false || ! mb_check_encoding($contents, 'UTF-8')) {
            throw InvalidLibraryImport::unreadable();
        }

        $handle = fopen('php://temp', 'r+');

        if ($handle === false) {
            throw InvalidLibraryImport::unreadable();
        }

        // Spreadsheets often save UTF-8 with a BOM.
        if (str_starts_with($contents, "\u{FEFF}")) {
            $contents = substr($contents, 3);
        }

        // Excel in a Spanish locale saves CSVs with ";" (the comma is the
        // decimal separator); the header, with no quoted commas, tells which.
        $firstLine = strtok($contents, "\r\n") ?: '';
        $delimiter = substr_count($firstLine, ';') > substr_count($firstLine, ',') ? ';' : ',';

        fwrite($handle, $contents);
        rewind($handle);

        $header = fgetcsv($handle, separator: $delimiter, escape: '');

        if ($header === false) {
            throw InvalidLibraryImport::empty();
        }

        $header = array_map(fn (?string $name): string => strtolower(trim((string) $name)), $header);

        if (array_diff(LibraryCsv::COLUMNS, $header) !== []) {
            throw InvalidLibraryImport::badHeader(LibraryCsv::COLUMNS);
        }

        $index = array_flip($header);
        $rows = [];
        $line = 1;

        while (($cells = fgetcsv($handle, separator: $delimiter, escape: '')) !== false) {
            $line++;
            $cells = array_map(fn (?string $cell): string => trim((string) $cell), $cells);

            if (implode('', $cells) === '') {
                continue;
            }

            if (count($rows) === self::MAX_ROWS) {
                throw InvalidLibraryImport::tooManyRows(self::MAX_ROWS);
            }

            $row = [];

            foreach (LibraryCsv::COLUMNS as $column) {
                $row[$column] = $cells[$index[$column]] ?? '';
            }

            $rows[$line] = $row;
        }

        fclose($handle);

        if ($rows === []) {
            throw InvalidLibraryImport::empty();
        }

        return $rows;
    }

    /**
     * Everything that can be checked without the game. Mirrors
     * SaveLibraryEntryRequest's messages; LibraryEntryData stays the
     * authority (see import()).
     *
     * @param  array<string, string>  $row
     * @return LibraryCsvRow|string
     */
    private function parseRow(array $row): array|string
    {
        $igdbId = $row['igdb_id'];
        $title = trim(LibraryCsv::unescape($row['title']));

        // No id: the title is looked up instead (exact name).
        if ($igdbId === '' && $title === '') {
            return $this->message('validation.library_import.missing_game');
        }

        if ($igdbId !== '' && (! ctype_digit($igdbId) || strlen($igdbId) > self::IGDB_ID_MAX_DIGITS || (int) $igdbId === 0)) {
            return $this->message('validation.library_import.igdb_id', ['value' => $this->quote($igdbId)]);
        }

        $status = GameStatus::tryFrom(strtolower($row['status']));

        if ($status === null) {
            return $this->message('validation.library_import.status', [
                'value' => $this->quote($row['status']),
                'statuses' => implode(', ', GameStatus::values()),
            ]);
        }

        $rating = null;

        if ($row['rating'] !== '') {
            $rating = ctype_digit($row['rating']) ? (int) $row['rating'] : 0;

            if ($rating < LibraryEntryData::MIN_RATING || $rating > LibraryEntryData::MAX_RATING) {
                return $this->message('validation.library_import.rating', ['value' => $this->quote($row['rating'])]);
            }

            if (! $status->allowsRating()) {
                return $this->message('validation.library.rating_not_allowed');
            }
        }

        if (! in_array($row['completed'], ['', '0', '1'], true)) {
            return $this->message('validation.library_import.completed', ['value' => $this->quote($row['completed'])]);
        }

        $completed = $row['completed'] === '1';

        if ($completed && ! $status->allowsCompletion()) {
            return $this->message('validation.library.completed_not_allowed');
        }

        $dates = [];

        foreach (['started_on', 'finished_on'] as $column) {
            $value = $row[$column];
            $dates[$column] = null;

            if ($value === '') {
                continue;
            }

            $date = CarbonImmutable::createFromFormat('!Y-m-d', $value);

            // The round trip rejects overflowing dates such as 2024-02-30.
            if (! $date instanceof CarbonImmutable || $date->format('Y-m-d') !== $value) {
                return $this->message('validation.library_import.date', ['value' => $this->quote($value)]);
            }

            if ($date->gt(CarbonImmutable::today())) {
                return $this->message("validation.custom.{$column}.before_or_equal");
            }

            $dates[$column] = $date;
        }

        if ($dates['started_on'] !== null && ! $status->allowsStartDate()) {
            return $this->message('validation.library.start_date_not_allowed');
        }

        if ($dates['finished_on'] !== null && ! $status->allowsFinishDate()) {
            return $this->message('validation.library.finish_date_not_allowed');
        }

        if ($dates['started_on'] !== null && $dates['finished_on'] !== null && $dates['started_on']->gt($dates['finished_on'])) {
            return $this->message('validation.custom.finished_on.after_or_equal');
        }

        return [
            'igdb_id' => $igdbId === '' ? null : (int) $igdbId,
            'title' => $title,
            'status' => $status,
            'rating' => $rating,
            'completed' => $completed,
            'platform' => LibraryCsv::unescape($row['platform']),
            'started_on' => $dates['started_on'],
            'finished_on' => $dates['finished_on'],
        ];
    }

    /**
     * @param  LibraryCsvRow  $row
     * @return string|null the error, null when imported
     *
     * @throws GameAlreadyInLibrary
     */
    private function import(User $user, Game $game, array $row): ?string
    {
        $platform = null;

        if ($row['platform'] !== '') {
            $platform = $this->matchPlatform($game, $row['platform']);

            if ($platform === null) {
                return $this->message('validation.library_import.platform', [
                    'value' => $this->quote($row['platform']),
                    'game' => $game->name,
                ]);
            }
        }

        try {
            $this->add->execute($user, $game, new LibraryEntryData(
                status: $row['status'],
                rating: $row['rating'],
                platformId: $platform?->id,
                startedOn: $row['started_on'],
                finishedOn: $row['finished_on'],
                completed: $row['completed'],
            ));
        } catch (InvalidArgumentException) {
            // parseRow() already checks every invariant LibraryEntryData knows today.
            return $this->message('validation.library_import.invalid');
        }

        return null;
    }

    /**
     * By name or abbreviation ("PC (Microsoft Windows)" or "PC"), ignoring case.
     */
    private function matchPlatform(Game $game, string $value): ?Platform
    {
        $value = mb_strtolower($value);

        return $game->platforms->first(fn (Platform $platform): bool => mb_strtolower($platform->name) === $value
            || ($platform->abbreviation !== null && mb_strtolower($platform->abbreviation) === $value));
    }

    /**
     * __() is typed array|string (a key may name a whole group); row
     * errors are always single strings.
     *
     * @param  array<string, string|int>  $replace
     */
    private function message(string $key, array $replace = []): string
    {
        $message = __($key, $replace);

        return is_string($message) ? $message : $key;
    }

    private function quote(string $value): string
    {
        return Str::limit($value, self::QUOTED_VALUE_LENGTH);
    }
}
