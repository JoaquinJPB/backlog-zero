<?php

namespace App\Http\Resources\Library;

use App\Domain\Library\Data\UserPlayingGames;
use App\Domain\Library\Models\LibraryEntry;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * A card of the landing's "what people are playing" strip: who, and the
 * covers of what they're playing. Deliberately smaller than
 * LibraryEntryResource: no ratings, dates or platforms.
 *
 * @property UserPlayingGames $resource
 */
class PlayingNowResource extends JsonResource
{
    /**
     * @return array{user: array{id: int, username: string, name: string, avatar_url: string|null}, games: list<array{slug: string, name: string, cover_image_id: string|null}>}
     */
    public function toArray(Request $request): array
    {
        $user = $this->resource->user;

        return [
            'user' => [
                'id' => $user->id,
                'username' => $user->username,
                'name' => $user->name,
                'avatar_url' => $user->avatar_url,
            ],
            'games' => array_map(fn (LibraryEntry $entry): array => [
                'slug' => $entry->game->slug,
                'name' => $entry->game->name,
                'cover_image_id' => $entry->game->cover_image_id,
            ], $this->resource->entries),
        ];
    }
}
