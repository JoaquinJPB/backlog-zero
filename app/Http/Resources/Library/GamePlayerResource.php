<?php

namespace App\Http\Resources\Library;

use App\Domain\Library\Enums\GameStatus;
use App\Domain\Library\Models\LibraryEntry;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use LogicException;

/**
 * One person in the game page's "who played it" list. The user part matches
 * the landing strips (public profile fields only). GamePlayersQuery only
 * lists played entries; anything else is a caller bug and fails loudly.
 *
 * @property LibraryEntry $resource
 */
class GamePlayerResource extends JsonResource
{
    /**
     * @return array{
     *     user: array{id: int, username: string, name: string, avatar_url: string|null},
     *     status: 'playing'|'finished'|'abandoned',
     *     rating: int|null,
     *     completed: bool,
     *     platform: string|null,
     *     started_on: string|null,
     *     finished_on: string|null,
     * }
     */
    public function toArray(Request $request): array
    {
        $entry = $this->resource;

        return [
            'user' => [
                'id' => $entry->user->id,
                'username' => $entry->user->username,
                'name' => $entry->user->name,
                'avatar_url' => $entry->user->avatar_url,
            ],
            'status' => $this->status(),
            'rating' => $entry->rating,
            'completed' => $entry->completed,
            'platform' => $entry->platform?->name,
            'started_on' => $entry->started_on?->toDateString(),
            'finished_on' => $entry->finished_on?->toDateString(),
        ];
    }

    /**
     * @return 'playing'|'finished'|'abandoned'
     */
    private function status(): string
    {
        $entry = $this->resource;

        return match ($entry->status) {
            GameStatus::Playing => 'playing',
            GameStatus::Finished => 'finished',
            GameStatus::Abandoned => 'abandoned',
            default => throw new LogicException("Library entry [{$entry->id}] is {$entry->status->value}; only played games can be listed as game players."),
        };
    }
}
