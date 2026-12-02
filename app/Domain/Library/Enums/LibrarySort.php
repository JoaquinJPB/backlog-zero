<?php

namespace App\Domain\Library\Enums;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * What a user's library is ordered by; the direction is a SortDirection.
 * Entries missing the sorted value (no start date, no rating...) always go
 * last, whatever the direction; ties fall back to the most recently touched
 * entry, then the id, so pagination is deterministic.
 */
enum LibrarySort: string
{
    case Recent = 'recent';
    case Added = 'added';
    case Started = 'started';
    case Finished = 'finished';
    case Rating = 'rating';
    case Title = 'title';
    case Release = 'release';

    /**
     * The direction used when none is asked for: A to Z for titles,
     * newest / highest first for everything else.
     */
    public function defaultDirection(): SortDirection
    {
        return $this === self::Title ? SortDirection::Asc : SortDirection::Desc;
    }

    /**
     * Each criterion's default direction, keyed by criterion value.
     *
     * @return array<string, string>
     */
    public static function defaultDirections(): array
    {
        $directions = [];

        foreach (self::cases() as $sort) {
            $directions[$sort->value] = $sort->defaultDirection()->value;
        }

        return $directions;
    }

    /**
     * @template TModel of Model
     *
     * @param  Builder<TModel>  $query  over library_entries
     * @return Builder<TModel>
     */
    public function apply(Builder $query, SortDirection $direction): Builder
    {
        // Only ever one of two literals: safe to interpolate into orderByRaw.
        $dir = $direction->value;

        if ($this === self::Recent) {
            // Activity is the tiebreak itself, so it follows the direction too.
            return $query
                ->orderBy('library_entries.updated_at', $dir)
                ->orderBy('library_entries.id', $dir);
        }

        match ($this) {
            self::Added => $query->orderBy('library_entries.created_at', $dir),
            self::Started => $query->orderByRaw("library_entries.started_on {$dir} nulls last"),
            self::Finished => $query->orderByRaw("library_entries.finished_on {$dir} nulls last"),
            self::Rating => $query->orderByRaw("library_entries.rating {$dir} nulls last"),
            self::Title => $this->joinGames($query)->orderByRaw("lower(games.name) {$dir}"),
            self::Release => $this->joinGames($query)->orderByRaw("games.first_release_date {$dir} nulls last"),
        };

        return $query
            ->orderByDesc('library_entries.updated_at')
            ->orderByDesc('library_entries.id');
    }

    /**
     * @template TModel of Model
     *
     * @param  Builder<TModel>  $query
     * @return Builder<TModel>
     */
    private function joinGames(Builder $query): Builder
    {
        return $query
            ->join('games', 'games.id', '=', 'library_entries.game_id')
            ->select('library_entries.*');
    }
}
