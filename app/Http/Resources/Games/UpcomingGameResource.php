<?php

namespace App\Http\Resources\Games;

use App\Domain\Games\Models\Game;
use App\Domain\Games\Models\Platform;
use App\Domain\Games\Queries\UpcomingGamesQuery;
use Carbon\CarbonInterface;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use LogicException;

/**
 * An upcoming release on the landing. UpcomingGamesQuery only lists games
 * with a release date; anything else is a caller bug and fails loudly
 * instead of sending the frontend an empty date.
 *
 * @mixin Game
 */
class UpcomingGameResource extends JsonResource
{
    /**
     * @return array{slug: string, name: string, cover_image_id: string|null, release_date: string, days_until: int<0, max>, platforms: list<string>}
     */
    public function toArray(Request $request): array
    {
        $releaseDate = $this->releaseDate();

        return [
            'slug' => $this->slug,
            'name' => $this->name,
            'cover_image_id' => $this->cover_image_id,
            'release_date' => $releaseDate->toDateString(),
            'days_until' => UpcomingGamesQuery::daysUntil($releaseDate),
            'platforms' => array_values($this->platforms
                ->map(fn (Platform $platform): string => $platform->abbreviation ?? $platform->name)
                ->all()),
        ];
    }

    private function releaseDate(): CarbonInterface
    {
        if ($this->first_release_date === null) {
            throw new LogicException("Upcoming game [{$this->slug}] has no release date; only dated games can be listed as upcoming.");
        }

        return $this->first_release_date;
    }
}
