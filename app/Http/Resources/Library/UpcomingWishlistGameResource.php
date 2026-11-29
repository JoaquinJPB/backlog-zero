<?php

namespace App\Http\Resources\Library;

use App\Domain\Games\Queries\UpcomingGamesQuery;
use App\Domain\Library\Models\LibraryEntry;
use Carbon\CarbonInterface;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use LogicException;

/**
 * A wishlist game coming out soon, on the landing. UpcomingWishlistQuery
 * only lists games with a release date; anything else is a caller bug and
 * fails loudly instead of sending the frontend an empty date.
 *
 * @property LibraryEntry $resource
 */
class UpcomingWishlistGameResource extends JsonResource
{
    /**
     * @return array{slug: string, name: string, cover_image_id: string|null, release_date: string, days_until: int<0, max>}
     */
    public function toArray(Request $request): array
    {
        $game = $this->resource->game;
        $releaseDate = $this->releaseDate();

        return [
            'slug' => $game->slug,
            'name' => $game->name,
            'cover_image_id' => $game->cover_image_id,
            'release_date' => $releaseDate->toDateString(),
            'days_until' => UpcomingGamesQuery::daysUntil($releaseDate),
        ];
    }

    private function releaseDate(): CarbonInterface
    {
        $game = $this->resource->game;

        if ($game->first_release_date === null) {
            throw new LogicException("Upcoming wishlist game [{$game->slug}] has no release date; only dated games can be listed as upcoming.");
        }

        return $game->first_release_date;
    }
}
