<?php

namespace App\Domain\Library\Data;

/**
 * Outcome of ImportLibraryAction. `errors` keeps the first MAX_ERRORS row
 * errors; `errorCount` is the total. `matches` lists (first MAX_MATCHES)
 * the rows imported by title, with the game that title was taken to mean.
 */
final readonly class LibraryImportResult
{
    public const MAX_ERRORS = 50;

    public const MAX_MATCHES = 50;

    /**
     * @param  list<array{line: int, message: string}>  $errors
     * @param  list<array{line: int, title: string, game: string, year: int|null}>  $matches
     */
    public function __construct(
        public int $imported,
        public int $skipped,
        public array $errors,
        public int $errorCount,
        public array $matches = [],
    ) {}

    /**
     * @return array{imported: int, skipped: int, errors: list<array{line: int, message: string}>, error_count: int, matches: list<array{line: int, title: string, game: string, year: int|null}>}
     */
    public function toArray(): array
    {
        return [
            'imported' => $this->imported,
            'skipped' => $this->skipped,
            'errors' => $this->errors,
            'error_count' => $this->errorCount,
            'matches' => $this->matches,
        ];
    }
}
