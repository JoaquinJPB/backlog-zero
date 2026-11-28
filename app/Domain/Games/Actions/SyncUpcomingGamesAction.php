<?php

namespace App\Domain\Games\Actions;

use App\Domain\Games\Contracts\GameCatalog;
use App\Domain\Games\Data\CatalogGame;
use App\Domain\Games\Exceptions\CatalogUnavailable;
use App\Domain\Games\Jobs\RefreshGameJob;
use App\Domain\Games\Queries\UpcomingGamesQuery;
use Illuminate\Contracts\Cache\Repository as Cache;

/**
 * Pulls the most hyped releases of the next days from the catalog into our
 * games table (one catalog request) and records when that last worked, so
 * UpcomingGamesQuery knows whether the local copy is fresh.
 *
 * Games we still list in the window but the catalog no longer returned
 * (release delayed, fell out of the top) get a background refresh, so their
 * old date or hype doesn't linger until the weekly stale refresh.
 */
final class SyncUpcomingGamesAction
{
    public const SYNCED_AT_CACHE_KEY = 'games:upcoming:synced_at';

    /** More than the landing shows: our own ranking re-sorts what we store. */
    private const FETCH_LIMIT = 50;

    /**
     * Cap on refreshes queued per sync. Usually a handful; the cap keeps a
     * catalog hiccup (e.g. an empty answer) from queueing a burst.
     */
    private const MAX_MISSING_REFRESHES = 25;

    public function __construct(
        private readonly GameCatalog $catalog,
        private readonly UpsertGameAction $upsert,
        private readonly UpcomingGamesQuery $upcoming,
        private readonly Cache $cache,
    ) {}

    /**
     * @return int how many games were stored
     *
     * @throws CatalogUnavailable before anything is written, so nothing is marked as synced
     */
    public function execute(): int
    {
        $today = UpcomingGamesQuery::today();

        $games = $this->catalog->upcoming(
            $today,
            $today->addDays(UpcomingGamesQuery::WINDOW_DAYS),
            self::FETCH_LIMIT,
        );

        foreach ($games as $game) {
            $this->upsert->execute($game);
        }

        $this->refreshMissing($games);

        $this->cache->forever(self::SYNCED_AT_CACHE_KEY, now()->getTimestamp());

        return count($games);
    }

    /**
     * @param  list<CatalogGame>  $games
     */
    private function refreshMissing(array $games): void
    {
        $returned = array_map(fn (CatalogGame $game): int => $game->igdbId, $games);

        foreach ($this->upcoming->missingFrom($returned, self::MAX_MISSING_REFRESHES, $this->hypeCutoff($games)) as $game) {
            RefreshGameJob::dispatch($game);
        }
    }

    /**
     * A full answer is a cut of a longer list: a local game below its lowest
     * hype was never in the top (e.g. stored by a search), so its absence
     * says nothing and refreshing it daily would be wasted. A short answer
     * is the whole window: anything missing is worth a refresh.
     *
     * @param  list<CatalogGame>  $games
     */
    private function hypeCutoff(array $games): ?int
    {
        if (count($games) < self::FETCH_LIMIT) {
            return null;
        }

        $hypes = array_filter(array_map(fn (CatalogGame $game): ?int => $game->hypes, $games), is_int(...));

        return $hypes === [] ? null : min($hypes);
    }
}
