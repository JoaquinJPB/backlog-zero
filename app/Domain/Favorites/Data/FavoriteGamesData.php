<?php

namespace App\Domain\Favorites\Data;

use InvalidArgumentException;

/**
 * A user's favourite games in slot order. Any number from none to MAX, no
 * repeats. Invariants live here so every caller gets them; the Form Request
 * only turns them into friendly messages first.
 */
final readonly class FavoriteGamesData
{
    public const MAX = 5;

    /**
     * @param  list<int>  $gameIds  first slot first
     */
    public function __construct(public array $gameIds)
    {
        if (count($gameIds) > self::MAX) {
            throw new InvalidArgumentException('At most '.self::MAX.' favourite games.');
        }

        if (count(array_unique($gameIds)) !== count($gameIds)) {
            throw new InvalidArgumentException('A game can only be a favourite once.');
        }
    }
}
