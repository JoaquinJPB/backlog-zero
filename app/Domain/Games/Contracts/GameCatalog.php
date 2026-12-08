<?php

namespace App\Domain\Games\Contracts;

use App\Domain\Games\Data\CatalogGame;
use App\Domain\Games\Exceptions\CatalogUnavailable;
use Carbon\CarbonImmutable;

/**
 * The external source of game data. IgdbGameCatalog is the only
 * implementation; nothing outside the Games module talks to IGDB directly.
 */
interface GameCatalog
{
    /**
     * @return list<CatalogGame>
     *
     * @throws CatalogUnavailable
     */
    public function search(string $query, int $limit = 20): array;

    /**
     * @throws CatalogUnavailable
     */
    public function find(int $igdbId): ?CatalogGame;

    /**
     * Games by IGDB id, in no particular order. Ids the catalog doesn't
     * know are simply missing from the result; no ids = no request.
     *
     * @param  list<int>  $igdbIds
     * @return list<CatalogGame>
     *
     * @throws CatalogUnavailable
     */
    public function findMany(array $igdbIds): array;

    /**
     * At most one game per name: the one whose name matches exactly,
     * ignoring case, that the name most likely means (the original over its
     * remake, then the earliest release). Names nobody has are missing; no
     * names = no request.
     *
     * @param  list<string>  $names
     * @return list<CatalogGame>
     *
     * @throws CatalogUnavailable
     */
    public function findByNames(array $names): array;

    /**
     * Standalone releases (Game::RELEASE_GAME_TYPES, no editions) whose
     * first release date falls between both calendar days, both inclusive,
     * most hyped first.
     *
     * @return list<CatalogGame>
     *
     * @throws CatalogUnavailable
     */
    public function upcoming(CarbonImmutable $from, CarbonImmutable $to, int $limit = 50): array;
}
