<?php

namespace App\Http\Controllers\Library;

use App\Domain\Library\Enums\GameStatus;
use App\Domain\Library\Enums\LibrarySort;
use App\Domain\Library\Models\LibraryEntry;
use App\Domain\Library\Queries\LibraryStatsQuery;
use App\Domain\Library\Support\GameTitleSearch;
use App\Http\Controllers\Controller;
use App\Http\Requests\Library\ShowLibraryRequest;
use App\Http\Resources\Library\LibraryEntryResource;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

/**
 * A user's library, filterable by status, most recently touched first.
 * Without a filter it lists played games only (the backlog and the wishlist
 * are left out, as is any future non-played status);
 * ?completed=1 lists only games at 100%. ?rating=N (1-10) keeps only games
 * rated exactly N and combines with any tab; the tab counts follow it, so
 * each count is what that tab would list. ?q= keeps only games whose title
 * contains it (GameTitleSearch) and, like the rating, the counts follow it.
 * ?sort= picks a LibrarySort and ?dir= its SortDirection (each sort has a
 * natural default: title A-Z, everything else newest/highest first).
 * Serves both /library (the signed-in user's) and /u/{username}/library.
 */
class ShowLibraryController extends Controller
{
    private const PER_PAGE = 48;

    public function __invoke(ShowLibraryRequest $request, LibraryStatsQuery $stats): Response
    {
        $user = $request->profileOwner();

        Gate::authorize('viewProfile', $user);

        $status = $request->statusFilter();
        $completedOnly = $request->completedOnly();
        $rating = $request->ratingFilter();
        $sort = $request->sortOrder();
        $direction = $request->sortDirection();
        $search = $request->searchQuery();

        $byStatus = $stats->countsByStatus($user, $rating, $search);
        $counts = [
            // "Todos" means what you've played: every other status has its own tab.
            'all' => array_sum(array_map(
                fn (GameStatus $played): int => $byStatus[$played->value],
                GameStatus::played(),
            )),
            ...$byStatus,
        ];
        $counts['completed'] = GameTitleSearch::apply(LibraryEntry::query(), $search)
            ->where('library_entries.user_id', $user->id)
            ->where('library_entries.completed', true)
            ->when($rating !== null, fn ($query) => $query->where('library_entries.rating', $rating))
            ->count();

        // Columns are qualified: some sorts join games, which has its own id and timestamps.
        $query = GameTitleSearch::apply(LibraryEntry::query(), $search)
            ->where('library_entries.user_id', $user->id)
            ->when(
                $status !== null,
                fn ($query) => $query->where('library_entries.status', $status),
                // "All" is what you've played: the backlog and the wishlist have their own tabs.
                fn ($query) => $query->whereIn('library_entries.status', GameStatus::played()),
            )
            ->when($completedOnly, fn ($query) => $query->where('library_entries.completed', true))
            ->when($rating !== null, fn ($query) => $query->where('library_entries.rating', $rating))
            ->with(['game.platforms', 'platform']);

        $entries = $sort->apply($query, $direction)
            ->paginate(self::PER_PAGE)
            ->withQueryString();

        return Inertia::render('library/index', [
            'owner' => [
                'name' => $user->name,
                'username' => $user->username,
                'avatar_url' => $user->avatar_url,
            ],
            'status' => $status?->value,
            'completed' => $completedOnly,
            'rating' => $rating,
            'q' => $search,
            'sort' => $sort->value,
            'dir' => $direction->value,
            'sortDefaults' => LibrarySort::defaultDirections(),
            'counts' => $counts,
            'entries' => LibraryEntryResource::collection($entries->getCollection())->resolve($request),
            'pagination' => [
                'current_page' => $entries->currentPage(),
                'last_page' => $entries->lastPage(),
                'prev_url' => $entries->previousPageUrl(),
                'next_url' => $entries->nextPageUrl(),
            ],
        ]);
    }
}
