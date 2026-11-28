<?php

namespace App\Domain\Games\Queries;

use App\Domain\Games\Actions\SyncUpcomingGamesAction;
use App\Domain\Games\Models\Game;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Cache\Repository as Cache;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

/**
 * Public, read-only list of upcoming releases, served from our database
 * only. SyncUpcomingGamesAction keeps it filled from the catalog.
 */
final class UpcomingGamesQuery
{
    /** Window length after today; today and its last day are both included. */
    public const WINDOW_DAYS = 30;

    public const STALE_AFTER_HOURS = 24;

    public function __construct(private readonly Cache $cache) {}

    /**
     * Most hyped first (unknown hype last), then soonest, then by name.
     *
     * @return Collection<int, Game>
     */
    public function get(int $limit = 15): Collection
    {
        return $this->inWindow()
            ->with('platforms')
            ->limit(max(1, $limit))
            ->get();
    }

    /**
     * Games we list in the window that the catalog did not return in its
     * latest top: maybe delayed out of the window or no longer that hyped.
     * Same order as get(), so the most visible ones come first.
     *
     * With $minHypes, games below that hype (that couldn't have made the
     * top) are left out; unknown hype is kept.
     *
     * @param  list<int>  $igdbIds  the catalog's latest response
     * @return Collection<int, Game>
     */
    public function missingFrom(array $igdbIds, int $limit, ?int $minHypes = null): Collection
    {
        return $this->inWindow()
            ->whereNotIn('igdb_id', $igdbIds)
            ->when($minHypes !== null, fn (Builder $query) => $query->where(
                fn (Builder $query) => $query->whereNull('hypes')->orWhere('hypes', '>=', $minHypes),
            ))
            ->limit(max(1, $limit))
            ->get();
    }

    /**
     * Today's calendar day for our users (app.user_timezone), at midnight in
     * the app timezone. Stored release dates are IGDB's UTC day; only which
     * day counts as "today" follows the users' clock.
     */
    public static function today(): CarbonImmutable
    {
        $userTimezone = config('app.user_timezone');

        return CarbonImmutable::parse(
            CarbonImmutable::now(is_string($userTimezone) ? $userTimezone : null)->toDateString(),
        );
    }

    /**
     * @return Builder<Game>
     */
    private function inWindow(): Builder
    {
        $today = self::today();

        return Game::query()
            ->whereBetween('first_release_date', [
                $today->toDateString(),
                $today->addDays(self::WINDOW_DAYS)->toDateString(),
            ])
            // Search also stores DLC, bundles... with a date in the window.
            ->whereIn('game_type_id', Game::RELEASE_GAME_TYPES)
            ->orderByRaw('hypes DESC NULLS LAST')
            ->orderBy('first_release_date')
            ->orderBy('name')
            ->orderBy('id');
    }

    /**
     * True when the list was never synced or the last good sync is older
     * than a day.
     */
    public function isStale(): bool
    {
        $syncedAt = $this->cache->get(SyncUpcomingGamesAction::SYNCED_AT_CACHE_KEY);

        return ! is_int($syncedAt)
            || $syncedAt < now()->subHours(self::STALE_AFTER_HOURS)->getTimestamp();
    }
}
