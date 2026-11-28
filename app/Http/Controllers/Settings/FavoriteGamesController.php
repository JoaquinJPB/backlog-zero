<?php

namespace App\Http\Controllers\Settings;

use App\Domain\Favorites\Actions\SetFavoriteGamesAction;
use App\Domain\Games\Actions\SearchGamesAction;
use App\Domain\Games\Exceptions\CatalogUnavailable;
use App\Domain\Users\Models\User;
use App\Http\Controllers\Controller;
use App\Http\Requests\Games\SearchGamesRequest;
use App\Http\Requests\Settings\UpdateFavoriteGamesRequest;
use App\Http\Resources\Games\GameSummaryResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;

/**
 * The favourite games editor in /settings/profile. Both endpoints act on
 * the signed-in user only: there is no {user} to point at someone else's.
 */
class FavoriteGamesController extends Controller
{
    public function update(UpdateFavoriteGamesRequest $request, SetFavoriteGamesAction $setFavorites): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        $setFavorites->execute($user, $request->favorites());

        Inertia::flash('success', __('ui.favorites.saved'));

        return redirect()->route('settings.profile');
    }

    /**
     * The picker's search box. JSON, not an Inertia page: it fills a dialog
     * without leaving the settings form. Same search (and import) as
     * /games/search, behind the same rate limiter.
     */
    public function search(SearchGamesRequest $request, SearchGamesAction $search): JsonResponse
    {
        try {
            $results = GameSummaryResource::collection($search->execute($request->searchQuery()))->resolve($request);
        } catch (CatalogUnavailable $e) {
            report($e);

            return response()->json(['results' => [], 'failed' => true]);
        }

        return response()->json(['results' => $results, 'failed' => false]);
    }
}
