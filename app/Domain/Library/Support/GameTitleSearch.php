<?php

namespace App\Domain\Library\Support;

use App\Domain\Library\Models\LibraryEntry;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Str;

/**
 * Library search by game title: a case-insensitive substring match, the
 * whole query as one phrase. Accents are handled without unaccent or an
 * extra column by also matching the slugified query against the game's
 * (ASCII) slug, so "pokemon" finds "Pokémon X" through `pokemon-x`.
 */
final class GameTitleSearch
{
    /**
     * @param  Builder<LibraryEntry>  $query
     * @return Builder<LibraryEntry>
     */
    public static function apply(Builder $query, ?string $search): Builder
    {
        if ($search === null || trim($search) === '') {
            return $query;
        }

        $name = '%'.self::escapeLike($search).'%';
        $slug = Str::slug($search);

        // EXISTS instead of a join: some sorts already join games.
        return $query->whereHas('game', function (Builder $games) use ($name, $slug) {
            $games->where(function (Builder $match) use ($name, $slug) {
                $match->where('games.name', 'ilike', $name);

                // Only symbols (e.g. "%") slugify to nothing: match the name alone.
                if ($slug !== '') {
                    $match->orWhere('games.slug', 'ilike', '%'.self::escapeLike($slug).'%');
                }
            });
        });
    }

    /**
     * User input is literal: Postgres LIKE's default escape character is "\".
     */
    private static function escapeLike(string $value): string
    {
        return str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $value);
    }
}
