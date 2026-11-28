<?php

namespace App\Domain\Library\Enums;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * Orders a user's library. Entries missing the sorted value (no start
 * date, no rating...) always go last, whatever the direction; ties fall
 * back to the most recently touched entry.
 */
enum LibrarySort: string
{
    case Recent = 'recent';
    case Added = 'added';
    case StartedDesc = 'started-desc';
    case StartedAsc = 'started-asc';
    case FinishedDesc = 'finished-desc';
    case FinishedAsc = 'finished-asc';
    case RatingDesc = 'rating-desc';
    case RatingAsc = 'rating-asc';
    case TitleAsc = 'title-asc';
    case TitleDesc = 'title-desc';
    case ReleaseDesc = 'release-desc';
    case ReleaseAsc = 'release-asc';

    /**
     * @template TModel of Model
     *
     * @param  Builder<TModel>  $query  over library_entries
     * @return Builder<TModel>
     */
    public function apply(Builder $query): Builder
    {
        match ($this) {
            self::Recent => null,
            self::Added => $query->orderByDesc('library_entries.created_at'),
            self::StartedDesc => $query->orderByRaw('library_entries.started_on desc nulls last'),
            self::StartedAsc => $query->orderByRaw('library_entries.started_on asc nulls last'),
            self::FinishedDesc => $query->orderByRaw('library_entries.finished_on desc nulls last'),
            self::FinishedAsc => $query->orderByRaw('library_entries.finished_on asc nulls last'),
            self::RatingDesc => $query->orderByRaw('library_entries.rating desc nulls last'),
            self::RatingAsc => $query->orderByRaw('library_entries.rating asc nulls last'),
            self::TitleAsc => $this->joinGames($query)->orderByRaw('lower(games.name) asc'),
            self::TitleDesc => $this->joinGames($query)->orderByRaw('lower(games.name) desc'),
            self::ReleaseDesc => $this->joinGames($query)->orderByRaw('games.first_release_date desc nulls last'),
            self::ReleaseAsc => $this->joinGames($query)->orderByRaw('games.first_release_date asc nulls last'),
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
