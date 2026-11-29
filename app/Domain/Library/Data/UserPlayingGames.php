<?php

namespace App\Domain\Library\Data;

use App\Domain\Library\Models\LibraryEntry;
use App\Domain\Users\Models\User;
use InvalidArgumentException;

/**
 * One user and the games they are playing right now, most recently started
 * first (the same order as PlayingGamesQuery::forUser()).
 */
final readonly class UserPlayingGames
{
    /**
     * @param  list<LibraryEntry>  $entries  never empty
     */
    public function __construct(
        public User $user,
        public array $entries,
    ) {
        if ($entries === []) {
            throw new InvalidArgumentException('A user in the playing strip needs at least one playing entry.');
        }
    }
}
