<?php

namespace App\Http\Resources\Library;

use App\Domain\Library\Enums\GameStatus;
use App\Domain\Library\Models\LibraryEntry;
use App\Domain\Library\Queries\RecentlyFinishedQuery;
use Carbon\CarbonInterface;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use LogicException;

/**
 * A card of the landing's "recently finished" strip: who, which game, and
 * how it went. The user part matches PlayingNowResource (public profile
 * fields only). RecentlyFinishedQuery only lists finished or abandoned
 * entries with a finish date; anything else is a caller bug and fails loudly.
 *
 * @property LibraryEntry $resource
 */
class RecentlyFinishedResource extends JsonResource
{
    /**
     * @return array{
     *     user: array{id: int, username: string, name: string, avatar_url: string|null},
     *     game: array{slug: string, name: string, cover_image_id: string|null},
     *     status: 'finished'|'abandoned',
     *     rating: int|null,
     *     completed: bool,
     *     platform: string|null,
     *     finished_on: string,
     *     days_ago: int<0, max>,
     * }
     */
    public function toArray(Request $request): array
    {
        $entry = $this->resource;
        $finishedOn = $this->finishedOn();

        return [
            'user' => [
                'id' => $entry->user->id,
                'username' => $entry->user->username,
                'name' => $entry->user->name,
                'avatar_url' => $entry->user->avatar_url,
            ],
            'game' => [
                'slug' => $entry->game->slug,
                'name' => $entry->game->name,
                'cover_image_id' => $entry->game->cover_image_id,
            ],
            'status' => $this->status(),
            'rating' => $entry->rating,
            'completed' => $entry->completed,
            'platform' => $entry->platform?->name,
            'finished_on' => $finishedOn->toDateString(),
            'days_ago' => RecentlyFinishedQuery::daysAgo($finishedOn),
        ];
    }

    private function finishedOn(): CarbonInterface
    {
        $entry = $this->resource;

        if ($entry->finished_on === null) {
            throw new LogicException("Library entry [{$entry->id}] has no finish date; only finished or abandoned games can be listed as recently finished.");
        }

        return $entry->finished_on;
    }

    /**
     * @return 'finished'|'abandoned'
     */
    private function status(): string
    {
        $entry = $this->resource;

        return match ($entry->status) {
            GameStatus::Finished => 'finished',
            GameStatus::Abandoned => 'abandoned',
            default => throw new LogicException("Library entry [{$entry->id}] is {$entry->status->value}; only finished or abandoned games can be listed as recently finished."),
        };
    }
}
