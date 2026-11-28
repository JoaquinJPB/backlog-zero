<?php

namespace App\Domain\Favorites\Queries;

use App\Domain\Games\Models\Game;
use App\Domain\Users\Models\User;
use Illuminate\Database\Eloquent\Collection;

/**
 * Public read side of Favorites: the user's favourite games, first slot
 * first.
 */
final class FavoriteGamesQuery
{
    /**
     * @return Collection<int, Game>
     */
    public function for(User $user): Collection
    {
        return Game::query()
            ->with('platforms')
            ->join('favorite_games', 'favorite_games.game_id', '=', 'games.id')
            ->where('favorite_games.user_id', $user->id)
            ->orderBy('favorite_games.position')
            ->select('games.*')
            ->get();
    }
}
