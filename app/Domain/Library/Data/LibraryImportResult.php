<?php

namespace App\Domain\Library\Data;

/**
 * Outcome of ImportLibraryAction. `errors` keeps the first MAX_ERRORS row
 * errors; `errorCount` is the total.
 */
final readonly class LibraryImportResult
{
    public const MAX_ERRORS = 50;

    /**
     * @param  list<array{line: int, message: string}>  $errors
     */
    public function __construct(
        public int $imported,
        public int $skipped,
        public array $errors,
        public int $errorCount,
    ) {}

    /**
     * @return array{imported: int, skipped: int, errors: list<array{line: int, message: string}>, error_count: int}
     */
    public function toArray(): array
    {
        return [
            'imported' => $this->imported,
            'skipped' => $this->skipped,
            'errors' => $this->errors,
            'error_count' => $this->errorCount,
        ];
    }
}
