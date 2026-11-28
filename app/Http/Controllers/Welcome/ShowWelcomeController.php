<?php

namespace App\Http\Controllers\Welcome;

use App\Domain\Games\Actions\QueueUpcomingGamesSyncAction;
use App\Domain\Games\Queries\UpcomingGamesQuery;
use App\Http\Controllers\Controller;
use App\Http\Resources\Games\UpcomingGameResource;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Public landing with the most hyped upcoming releases. Served from our
 * database only; a stale list is refreshed in the background.
 */
class ShowWelcomeController extends Controller
{
    private const UPCOMING_LIMIT = 15;

    public function __invoke(Request $request, UpcomingGamesQuery $upcoming, QueueUpcomingGamesSyncAction $queueSync): Response
    {
        $queueSync->execute();

        return Inertia::render('welcome', [
            'upcoming' => UpcomingGameResource::collection($upcoming->get(self::UPCOMING_LIMIT))->resolve($request),
        ]);
    }
}
