<?php

namespace App\Domain\Library\Queries;

use App\Domain\Games\Queries\UpcomingGamesQuery;
use App\Domain\Library\Enums\GameStatus;
use App\Domain\Library\Models\LibraryEntry;
use App\Domain\Users\Models\User;
use Illuminate\Database\Eloquent\Collection;

/**
 * Public, read-only view of a user's wishlist games that come out soon, for
 * the landing. Unlike UpcomingGamesQuery it keeps every game type: a DLC on
 * the user's own wishlist is still something they're waiting for.
 */
final class UpcomingWishlistQuery
{
    /** Window length after today; today and its last day are both included. */
    public const WINDOW_DAYS = 90;

    /**
     * Soonest release first, then by game name, then by entry id.
     *
     * The join (rather than whereHas) is needed to order by the game's
     * columns; only library_entries.* is selected so the game's id and
     * timestamps don't overwrite the entry's.
     *
     * @return Collection<int, LibraryEntry>
     */
    public function forUser(User $user, int $limit = 20): Collection
    {
        $today = UpcomingGamesQuery::today();

        return LibraryEntry::query()
            ->select('library_entries.*')
            ->join('games', 'games.id', '=', 'library_entries.game_id')
            ->where('library_entries.user_id', $user->id)
            ->where('library_entries.status', GameStatus::Wishlist)
            ->whereBetween('games.first_release_date', [
                $today->toDateString(),
                $today->addDays(self::WINDOW_DAYS)->toDateString(),
            ])
            ->with('game')
            ->orderBy('games.first_release_date')
            ->orderBy('games.name')
            ->orderBy('library_entries.id')
            ->limit(max(1, $limit))
            ->get();
    }
}
