<?php

namespace App\Domain\Games\Jobs;

use App\Domain\Games\Actions\SyncUpcomingGamesAction;
use App\Domain\Games\Exceptions\CatalogUnavailable;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Queue\Middleware\RateLimited;

/**
 * Background sync of upcoming releases, queued by the landing when the list
 * is stale. Unique, so a busy landing queues it only once.
 */
class SyncUpcomingGamesJob implements ShouldBeUnique, ShouldQueue
{
    use Queueable;

    /**
     * Retried until a deadline instead of a fixed number of tries: every
     * release by the RateLimited middleware counts as an attempt, so a busy
     * igdb-jobs limiter would burn tries without IGDB ever failing.
     */
    public const RETRY_FOR_MINUTES = 30;

    /** Real failures (IGDB down, bad payload) still give up after this many. */
    public int $maxExceptions = 3;

    /** @var list<int> Seconds between attempts after an exception. */
    public array $backoff = [60, 300];

    public int $uniqueFor = 3600;

    public function retryUntil(): CarbonImmutable
    {
        return CarbonImmutable::now()->addMinutes(self::RETRY_FOR_MINUTES);
    }

    /**
     * Same background budget as game refreshes.
     *
     * @return list<object>
     */
    public function middleware(): array
    {
        return [new RateLimited(RefreshGameJob::RATE_LIMITER)];
    }

    /**
     * @throws CatalogUnavailable so the queue retries with backoff
     */
    public function handle(SyncUpcomingGamesAction $sync): void
    {
        $sync->execute();
    }
}
