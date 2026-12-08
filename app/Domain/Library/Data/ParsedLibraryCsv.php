<?php

namespace App\Domain\Library\Data;

use App\Domain\Library\Enums\GameStatus;
use Carbon\CarbonImmutable;

/**
 * A library CSV read and checked by ImportLibraryAction::parse(), before
 * any game is looked up: each data row is either its parsed values or its
 * error message, keyed by file line (the header is line 1).
 *
 * @phpstan-type LibraryCsvRow array{igdb_id: int, status: GameStatus, rating: int|null, completed: bool, platform: string, started_on: CarbonImmutable|null, finished_on: CarbonImmutable|null}
 */
final readonly class ParsedLibraryCsv
{
    /**
     * @param  array<int, LibraryCsvRow|string>  $rows
     */
    public function __construct(public array $rows) {}

    /**
     * The games the valid rows need, for the caller to resolve.
     *
     * @return list<int>
     */
    public function igdbIds(): array
    {
        return array_values(array_unique(array_column(array_filter($this->rows, is_array(...)), 'igdb_id')));
    }
}
