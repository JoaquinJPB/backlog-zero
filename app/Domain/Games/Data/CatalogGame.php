<?php

namespace App\Domain\Games\Data;

use Carbon\CarbonImmutable;
use InvalidArgumentException;

/**
 * A game as returned by a GameCatalog, independent of the provider's format.
 */
final readonly class CatalogGame
{
    /**
     * @param  list<CatalogTerm>  $platforms
     * @param  list<CatalogTerm>  $genres
     */
    public function __construct(
        public int $igdbId,
        public string $slug,
        public string $name,
        public ?string $summary = null,
        public ?string $coverImageId = null,
        public ?CarbonImmutable $firstReleaseDate = null,
        public ?int $gameTypeId = null,
        public ?CarbonImmutable $updatedAt = null,
        public array $platforms = [],
        public array $genres = [],
        public ?int $hypes = null,
        // How many ratings the game has: a popularity signal for picking
        // between same-name games. Only some queries fetch it; never stored.
        public ?int $totalRatingCount = null,
    ) {
        if ($hypes !== null && $hypes < 0) {
            throw new InvalidArgumentException('Hypes cannot be negative.');
        }
    }
}
