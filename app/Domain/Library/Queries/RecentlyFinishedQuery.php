<?php

namespace App\Domain\Library\Queries;

use App\Domain\Games\Queries\UpcomingGamesQuery;
use App\Domain\Library\Enums\GameStatus;
use App\Domain\Library\Models\LibraryEntry;
use App\Domain\Users\Models\User;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Gate;

/**
 * Public, read-only view of the games people finished or abandoned lately,
 * for the landing. "Lately" is judged in the users' calendar day
 * (UpcomingGamesQuery::today()), like the other landing strips.
 */
final class RecentlyFinishedQuery
{
    /** Window length before today; today and its first day are both included. */
    public const WINDOW_DAYS = 30;

    public const LIMIT = 20;

    /**
     * Finished and abandoned entries of every user with a username whose
     * profile the viewer may see (viewer included), finish date in the last
     * WINDOW_DAYS days; future finish dates are left out. Latest finish
     * first, then the most recently updated, then by id for a stable order.
     *
     * Visibility is resolved first, on the (few) users with an entry in the
     * window, so the SQL limit only counts entries the viewer may see and a
     * hidden user never eats a slot.
     *
     * @return Collection<int, LibraryEntry>
     */
    public function forEveryone(User $viewer, int $limit = self::LIMIT): Collection
    {
        // One "today" for both queries, so a request crossing midnight in
        // the users' timezone can't resolve two different windows.
        $today = UpcomingGamesQuery::today();
        $visibleUserIds = $this->visibleUserIds($viewer, $today);

        if ($visibleUserIds === []) {
            return new Collection;
        }

        return $this->inWindow($today)
            ->whereIn('user_id', $visibleUserIds)
            ->with(['user', 'game', 'platform'])
            ->orderByDesc('finished_on')
            ->orderByDesc('updated_at')
            ->orderByDesc('id')
            ->limit(max(1, $limit))
            ->get();
    }

    /**
     * Whole calendar days from a finish date to today() (0 = finished
     * today). Never negative: the list excludes future dates, so a negative
     * value could only come from a clock edge and "today" is the honest
     * answer.
     *
     * @return int<0, max>
     */
    public static function daysAgo(CarbonInterface $finishedOn): int
    {
        $day = CarbonImmutable::parse($finishedOn->toDateString());

        return max(0, (int) $day->diffInDays(UpcomingGamesQuery::today(), false));
    }

    /**
     * @return list<int>
     */
    private function visibleUserIds(User $viewer, CarbonImmutable $today): array
    {
        $gate = Gate::forUser($viewer);

        return array_values(User::query()
            ->whereNotNull('username')
            ->whereIn('id', $this->inWindow($today)->select('user_id'))
            ->get()
            ->filter(fn (User $user): bool => $gate->allows('viewProfile', $user))
            ->map(fn (User $user): int => $user->id)
            ->all());
    }

    /**
     * @return Builder<LibraryEntry>
     */
    private function inWindow(CarbonImmutable $today): Builder
    {
        return LibraryEntry::query()
            ->whereIn('status', [GameStatus::Finished, GameStatus::Abandoned])
            ->whereBetween('finished_on', [
                $today->subDays(self::WINDOW_DAYS)->toDateString(),
                $today->toDateString(),
            ]);
    }
}
