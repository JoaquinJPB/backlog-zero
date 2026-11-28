<?php

namespace App\Domain\Games\Actions;

use App\Domain\Games\Jobs\SyncUpcomingGamesJob;
use App\Domain\Games\Queries\UpcomingGamesQuery;
use Illuminate\Contracts\Cache\Repository as Cache;

/**
 * Queues a background sync of upcoming releases when the list is stale, at
 * most once per cooldown. Without the cooldown, an IGDB outage (or missing
 * credentials) would requeue a failing job on every landing visit as soon
 * as the unique lock is released.
 */
final class QueueUpcomingGamesSyncAction
{
    public const ATTEMPT_CACHE_KEY = 'games:upcoming:sync_attempted';

    public const ATTEMPT_COOLDOWN_SECONDS = 3600;

    public function __construct(
        private readonly UpcomingGamesQuery $upcoming,
        private readonly Cache $cache,
    ) {}

    /**
     * @return bool whether a sync was queued
     */
    public function execute(): bool
    {
        if (! $this->upcoming->isStale()) {
            return false;
        }

        // add() only writes when the key is missing, atomically: concurrent
        // visits can't both win.
        if (! $this->cache->add(self::ATTEMPT_CACHE_KEY, true, self::ATTEMPT_COOLDOWN_SECONDS)) {
            return false;
        }

        SyncUpcomingGamesJob::dispatch();

        return true;
    }
}
