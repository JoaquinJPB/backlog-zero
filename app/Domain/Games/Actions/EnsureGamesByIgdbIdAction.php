<?php

namespace App\Domain\Games\Actions;

use App\Domain\Games\Contracts\GameCatalog;
use App\Domain\Games\Exceptions\CatalogUnavailable;
use App\Domain\Games\Models\Game;

/**
 * Local games for a batch of IGDB ids (imports): the ones we already have
 * are read from our DB, the rest are fetched from the catalog in one go
 * and stored. Ids the catalog doesn't know are missing from the result.
 * Local games are returned as they are; staleness is RefreshGameJob's job.
 */
final class EnsureGamesByIgdbIdAction
{
    public function __construct(
        private readonly GameCatalog $catalog,
        private readonly UpsertGameAction $upsert,
    ) {}

    /**
     * @param  list<int>  $igdbIds
     * @return array<int, Game> keyed by igdb_id, platforms loaded
     *
     * @throws CatalogUnavailable only when some games aren't local yet
     */
    public function execute(array $igdbIds): array
    {
        $ids = array_values(array_unique($igdbIds));

        if ($ids === []) {
            return [];
        }

        $games = [];

        foreach (Game::query()->whereIn('igdb_id', $ids)->with('platforms')->get() as $game) {
            $games[$game->igdb_id] = $game;
        }

        $missing = array_values(array_diff($ids, array_keys($games)));

        foreach ($this->catalog->findMany($missing) as $catalogGame) {
            $game = $this->upsert->execute($catalogGame)->load('platforms');
            $games[$game->igdb_id] = $game;
        }

        return $games;
    }
}
