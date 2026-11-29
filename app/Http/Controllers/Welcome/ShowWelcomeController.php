<?php

namespace App\Http\Controllers\Welcome;

use App\Domain\Games\Actions\QueueUpcomingGamesSyncAction;
use App\Domain\Games\Queries\UpcomingGamesQuery;
use App\Domain\Library\Queries\PlayingGamesQuery;
use App\Domain\Users\Models\User;
use App\Http\Controllers\Controller;
use App\Http\Resources\Games\UpcomingGameResource;
use App\Http\Resources\Library\PlayingNowResource;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Public landing with the most hyped upcoming releases. Served from our
 * database only; a stale list is refreshed in the background. Signed-in
 * users also see what everyone is playing; guests get null, never library
 * data.
 */
class ShowWelcomeController extends Controller
{
    private const UPCOMING_LIMIT = 15;

    public function __invoke(
        Request $request,
        UpcomingGamesQuery $upcoming,
        PlayingGamesQuery $playingGames,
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
        ]);
    }
}
