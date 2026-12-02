<?php

namespace App\Domain\Library\Data;

use App\Domain\Library\Models\LibraryEntry;
use InvalidArgumentException;

/**
 * Who in the group has played one game, and how the group sees it. Built by
 * GamePlayersQuery for a given viewer, so it only ever holds users that
 * viewer may see.
 */
final readonly class GamePlayers
{
    /**
     * @param  list<LibraryEntry>  $entries  played entries (playing, finished, abandoned), in display order
     * @param  float|null  $averageRating  one decimal, over playing and finished ratings only; null when nobody rated it
     * @param  int  $ratedCount  how many ratings went into $averageRating
     * @param  int  $backlogCount  visible users with the game in their backlog
     * @param  int  $wishlistCount  visible users with the game in their wishlist
     */
    public function __construct(
        public array $entries,
        public ?float $averageRating,
        public int $ratedCount,
        public int $backlogCount,
        public int $wishlistCount,
    ) {
        if ($ratedCount < 0 || $backlogCount < 0 || $wishlistCount < 0) {
            throw new InvalidArgumentException('Game player counts cannot be negative.');
        }

        if (($averageRating === null) !== ($ratedCount === 0)) {
            throw new InvalidArgumentException('An average rating needs at least one rating, and ratings need an average.');
        }

        if ($averageRating !== null && ($averageRating < 1 || $averageRating > 10)) {
            throw new InvalidArgumentException('An average rating must be between 1 and 10.');
        }
    }
}
