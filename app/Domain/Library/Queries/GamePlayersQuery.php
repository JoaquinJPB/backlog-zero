<?php

namespace App\Domain\Library\Queries;

use App\Domain\Games\Models\Game;
use App\Domain\Library\Data\GamePlayers;
use App\Domain\Library\Enums\GameStatus;
use App\Domain\Library\Models\LibraryEntry;
use App\Domain\Users\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Gate;

/**
 * Public, read-only view of who in the group has played a game, for the game
 * page. Like the landing strips, it only lists users with a username whose
 * profile the viewer may see (viewer included).
 */
final class GamePlayersQuery
{
    /**
     * Display order of played statuses: what people finished first, then
     * what they're on, then what they dropped.
     */
    private const STATUS_ORDER = [GameStatus::Finished, GameStatus::Playing, GameStatus::Abandoned];

    /**
     * Statuses whose ratings count towards the average: an abandoned game's
     * rating judges the part you played, not the game, so it's left out.
     */
    private const AVERAGED_STATUSES = [GameStatus::Playing, GameStatus::Finished];

    /**
     * One SQL query for every entry of the game (played, backlog and
     * wishlist alike; at most one per user, so it's bounded by the group's
     * size), plus one eager load each for users and platforms. No limit: the
     * group is small, and the viewProfile filter runs in PHP on the whole
     * set, so a hidden user can never shift what's shown. The summary is
     * computed from the same filtered set, so hidden users never leak into
     * the counts or the average either.
     *
     * Entries: viewer first; then finished, playing, abandoned; within a
     * status rating desc (unrated last), then the most recently updated, then
     * by id for a stable order.
     */
    public function forGame(User $viewer, Game $game): GamePlayers
    {
        $gate = Gate::forUser($viewer);

        $entries = $this->entriesOf($game, $viewer)
            ->filter(fn (LibraryEntry $entry): bool => $gate->allows('viewProfile', $entry->user));

        $played = $entries->filter(fn (LibraryEntry $entry): bool => in_array($entry->status, GameStatus::played(), true));

        $ratings = $entries
            ->filter(fn (LibraryEntry $entry): bool => $entry->rating !== null && in_array($entry->status, self::AVERAGED_STATUSES, true))
            ->map(fn (LibraryEntry $entry): int => (int) $entry->rating);

        return new GamePlayers(
            entries: array_values($played->all()),
            averageRating: $ratings->isEmpty() ? null : round((float) $ratings->avg(), 1),
            ratedCount: $ratings->count(),
            backlogCount: $entries->where('status', GameStatus::Backlog)->count(),
            wishlistCount: $entries->where('status', GameStatus::Wishlist)->count(),
        );
    }

    /**
     * @return Collection<int, LibraryEntry>
     */
    private function entriesOf(Game $game, User $viewer): Collection
    {
        $statusOrder = implode(' ', array_map(
            fn (int $position): string => "WHEN ? THEN {$position}",
            array_keys(self::STATUS_ORDER),
        ));

        return LibraryEntry::query()
            ->where('game_id', $game->id)
            ->whereHas('user', fn (Builder $users) => $users->whereNotNull('username'))
            ->with(['user', 'platform'])
            ->orderByRaw('CASE WHEN user_id = ? THEN 0 ELSE 1 END', [$viewer->id])
            ->orderByRaw(
                "CASE status {$statusOrder} ELSE ".count(self::STATUS_ORDER).' END',
                array_map(fn (GameStatus $status): string => $status->value, self::STATUS_ORDER),
            )
            ->orderByRaw('rating DESC NULLS LAST')
            ->orderByDesc('updated_at')
            ->orderByDesc('id')
            ->get();
    }
}
