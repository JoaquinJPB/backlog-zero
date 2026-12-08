<?php

namespace App\Domain\Library\Data;

use App\Domain\Library\Enums\GameStatus;
use Carbon\CarbonImmutable;

/**
 * A library CSV read and checked by ImportLibraryAction::parse(), before
 * any game is looked up: each data row is either its parsed values or its
 * error message, keyed by file line (the header is line 1). A row without
 * igdb_id is looked up by its exact title instead.
 *
 * @phpstan-type LibraryCsvRow array{igdb_id: int|null, title: string, status: GameStatus, rating: int|null, completed: bool, platform: string, started_on: CarbonImmutable|null, finished_on: CarbonImmutable|null}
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
        return array_values(array_unique(array_filter(array_column(array_filter($this->rows, is_array(...)), 'igdb_id'))));
    }

    /**
     * The titles of the valid rows without igdb_id, one per titleKey().
     *
     * @return list<string>
     */
    public function titles(): array
    {
        $titles = [];

        foreach ($this->rows as $row) {
            if (is_array($row) && $row['igdb_id'] === null) {
                $titles[self::titleKey($row['title'])] ??= $row['title'];
            }
        }

        return array_values($titles);
    }

    /**
     * How games resolved by title are keyed (EnsureGamesByNameAction uses
     * the same: exact name, ignoring case).
     */
    public static function titleKey(string $title): string
    {
        return mb_strtolower(trim($title));
    }
}
