<?php

namespace App\Domain\Games\Actions;

use App\Domain\Games\Contracts\GameCatalog;
use App\Domain\Games\Exceptions\CatalogUnavailable;
use App\Domain\Games\Models\Game;

/**
 * Local games for a batch of exact names (imports without an igdb_id). The
 * catalog decides which game each name means (GameCatalog::findByNames), and
 * the chosen ones are stored. Our own table isn't consulted first: it only
 * holds games someone searched, so a local match could be the remake when
 * the name means the original. Names the catalog doesn't know are missing.
 */
final class EnsureGamesByNameAction
{
    public function __construct(
        private readonly GameCatalog $catalog,
        private readonly UpsertGameAction $upsert,
    ) {}

    /**
     * @param  list<string>  $names
     * @return array<string, Game> keyed by mb_strtolower(trim(name)), platforms loaded
     *
     * @throws CatalogUnavailable
     */
    public function execute(array $names): array
    {
        $games = [];

        foreach ($this->catalog->findByNames($names) as $catalogGame) {
            $games[mb_strtolower(trim($catalogGame->name))] = $this->upsert->execute($catalogGame)->load('platforms');
        }

        return $games;
    }
}
