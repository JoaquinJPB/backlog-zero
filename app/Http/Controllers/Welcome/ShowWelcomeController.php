<?php

namespace App\Http\Controllers\Welcome;

use App\Domain\Games\Actions\QueueUpcomingGamesSyncAction;
use App\Domain\Games\Queries\UpcomingGamesQuery;
use App\Domain\Library\Queries\PlayingGamesQuery;
use App\Domain\Library\Queries\RecentlyFinishedQuery;
use App\Domain\Library\Queries\UpcomingWishlistQuery;
use App\Domain\Users\Models\User;
use App\Http\Controllers\Controller;
use App\Http\Resources\Games\UpcomingGameResource;
use App\Http\Resources\Library\PlayingNowResource;
use App\Http\Resources\Library\RecentlyFinishedResource;
use App\Http\Resources\Library\UpcomingWishlistGameResource;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Public landing with the most hyped upcoming releases. Served from our
 * database only; a stale list is refreshed in the background. Signed-in
 * users also see what everyone is playing, what everyone finished or
 * abandoned in the last RecentlyFinishedQuery::WINDOW_DAYS days, and their
 * own wishlist games releasing in the next UpcomingWishlistQuery::WINDOW_DAYS
 * days; guests get null for all three, never library data.
 */
class ShowWelcomeController extends Controller
{
    private const UPCOMING_LIMIT = 15;

    public function __invoke(
        Request $request,
        UpcomingGamesQuery $upcoming,
        PlayingGamesQuery $playingGames,
        UpcomingWishlistQuery $upcomingWishlist,
        RecentlyFinishedQuery $recentlyFinished,
        QueueUpcomingGamesSyncAction $queueSync,
    ): Response {
        $queueSync->execute();

        /** @var User|null $viewer */
        $viewer = $request->user();

        return Inertia::render('welcome', [
            'upcoming' => UpcomingGameResource::collection($upcoming->get(self::UPCOMING_LIMIT))->resolve($request),
            'playingNow' => $viewer === null
                ? null
                : PlayingNowResource::collection($playingGames->forEveryone($viewer))->resolve($request),
            'upcomingWishlist' => $viewer === null
                ? null
                : UpcomingWishlistGameResource::collection($upcomingWishlist->forUser($viewer))->resolve($request),
            'recentlyFinished' => $viewer === null
                ? null
                : RecentlyFinishedResource::collection($recentlyFinished->forEveryone($viewer))->resolve($request),
        ]);
    }
}
