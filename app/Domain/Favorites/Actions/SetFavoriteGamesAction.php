<?php

namespace App\Domain\Favorites\Actions;

use App\Domain\Favorites\Data\FavoriteGamesData;
use App\Domain\Favorites\Models\FavoriteGame;
use App\Domain\Users\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Replaces the user's favourites with the given list, in order. Rewriting
 * the whole list keeps positions compact (1..n) and sidesteps the unique
 * (user, position) index while slots shuffle.
 */
final class SetFavoriteGamesAction
{
    public function execute(User $user, FavoriteGamesData $data): void
    {
        DB::transaction(function () use ($user, $data): void {
            // Serialises concurrent saves of the same user (two tabs): without
            // it both deletes run first and the second insert hits the
            // unique (user, position) index.
            User::query()->whereKey($user->id)->lockForUpdate()->first();

            FavoriteGame::query()->whereBelongsTo($user)->delete();

            $now = now();

            FavoriteGame::query()->insert(array_map(
                fn (int $gameId, int $index): array => [
                    'user_id' => $user->id,
                    'game_id' => $gameId,
                    'position' => $index + 1,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                $data->gameIds,
                array_keys($data->gameIds),
            ));
        });
    }
}
