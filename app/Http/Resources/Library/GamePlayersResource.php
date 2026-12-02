<?php

namespace App\Http\Resources\Library;

use App\Domain\Library\Data\GamePlayers;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * The game page's "who played it" block: the group's summary plus one
 * GamePlayerResource per person who played the game.
 *
 * @property GamePlayers $resource
 */
class GamePlayersResource extends JsonResource
{
    /**
     * @return array{
     *     summary: array{average_rating: float|null, rated_count: int, backlog_count: int, wishlist_count: int},
     *     entries: list<array<string, mixed>>,
     * }
     */
    public function toArray(Request $request): array
    {
        $players = $this->resource;

        return [
            'summary' => [
                'average_rating' => $players->averageRating,
                'rated_count' => $players->ratedCount,
                'backlog_count' => $players->backlogCount,
                'wishlist_count' => $players->wishlistCount,
            ],
            'entries' => array_values(GamePlayerResource::collection($players->entries)->resolve($request)),
        ];
    }
}
