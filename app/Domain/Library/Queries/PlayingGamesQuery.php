<?php

namespace App\Domain\Library\Queries;

use App\Domain\Library\Data\UserPlayingGames;
use App\Domain\Library\Enums\GameStatus;
use App\Domain\Library\Models\LibraryEntry;
use App\Domain\Users\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Gate;

/**
 * Public, read-only view of what users are playing right now. Other modules
 * (Journal, the landing, later Stats) use this instead of querying library
 * tables.
 */
final class PlayingGamesQuery
{
    /**
     * Most recently started first; entries without a start date go last.
     *
     * @return Collection<int, LibraryEntry>
     */
    public function forUser(User $user, int $limit = 6): Collection
    {
        return LibraryEntry::query()
            ->whereBelongsTo($user)
            ->where('status', GameStatus::Playing)
            ->with(['game', 'platform'])
            ->orderByRaw('started_on DESC NULLS LAST')
            ->orderByDesc('updated_at')
            ->orderByDesc('id')
            ->limit($limit)
            ->get();
    }

    /**
     * Everyone with a username who is playing something and whose profile
     * the viewer may see: the viewer first, then the most recently active
     * (latest updated playing entry), each with up to $gamesPerUser entries
     * ordered like forUser().
     *
     * Cost grows with the number of users who are playing: every user's
     * capped entries are loaded before the PHP-side user cap, so the
     * viewProfile filter runs first and hidden users never eat a slot. Fine
     * for the small invite-only group; if it ever isn't, a partial index on
     * library_entries WHERE status = 'playing' is the escape hatch.
     *
     * @return list<UserPlayingGames>
     */
    public function forEveryone(User $viewer, int $userLimit = 30, int $gamesPerUser = 5): array
    {
        $entries = $this->rankedPlayingEntries($gamesPerUser);

        $gate = Gate::forUser($viewer);

        $groups = $entries
            ->groupBy('user_id')
            ->filter(fn (Collection $userEntries): bool => $gate->allows('viewProfile', $userEntries->first()?->user))
            ->sortBy([
                fn (Collection $a, Collection $b): int => $this->isViewer($b, $viewer) <=> $this->isViewer($a, $viewer),
                fn (Collection $a, Collection $b): int => $this->lastActivity($b) <=> $this->lastActivity($a),
                fn (Collection $a, Collection $b): int => $a->first()?->user_id <=> $b->first()?->user_id,
            ])
            ->take($userLimit);

        return array_values($groups
            ->map(function (Collection $userEntries): UserPlayingGames {
                /** @var LibraryEntry $first */
                $first = $userEntries->first();

                return new UserPlayingGames($first->user, array_values($userEntries->all()));
            })
            ->all());
    }

    /**
     * All playing entries of users with a username, capped per user in SQL
     * with a window function, so a user with a huge "playing" list can't
     * inflate the result. Each row also carries its user's latest activity
     * over *all* their playing entries, not only the ones kept.
     *
     * @return Collection<int, LibraryEntry>
     */
    private function rankedPlayingEntries(int $gamesPerUser): Collection
    {
        $ranked = LibraryEntry::query()
            ->select('library_entries.*')
            ->selectRaw('ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY started_on DESC NULLS LAST, updated_at DESC, id DESC) AS user_rank')
            ->selectRaw('MAX(updated_at) OVER (PARTITION BY user_id) AS user_last_activity')
            ->where('status', GameStatus::Playing)
            ->whereHas('user', fn (Builder $users) => $users->whereNotNull('username'));

        return LibraryEntry::query()
            ->fromSub($ranked, 'library_entries')
            ->where('user_rank', '<=', $gamesPerUser)
            ->with(['user', 'game'])
            ->withCasts(['user_last_activity' => 'datetime'])
            ->orderBy('user_id')
            ->orderBy('user_rank')
            ->get();
    }

    /**
     * @param  Collection<int, LibraryEntry>  $userEntries
     */
    private function isViewer(Collection $userEntries, User $viewer): bool
    {
        return $userEntries->first()?->user_id === $viewer->id;
    }

    /**
     * @param  Collection<int, LibraryEntry>  $userEntries
     */
    private function lastActivity(Collection $userEntries): int
    {
        $activity = $userEntries->first()?->getAttribute('user_last_activity');

        return $activity instanceof CarbonInterface ? $activity->getTimestamp() : 0;
    }
}
