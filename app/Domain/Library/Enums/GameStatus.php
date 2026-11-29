<?php

namespace App\Domain\Library\Enums;

enum GameStatus: string
{
    case Playing = 'playing';
    case Finished = 'finished';
    case Abandoned = 'abandoned';
    case Backlog = 'backlog';
    case Wishlist = 'wishlist';

    /**
     * Only finished or abandoned games have an end date (for abandoned ones,
     * the day you dropped it).
     */
    public function allowsFinishDate(): bool
    {
        return $this === self::Finished || $this === self::Abandoned;
    }

    /**
     * Only games you actually played can be at 100% (all achievements): a
     * backlogged or wished game hasn't been touched.
     */
    public function allowsCompletion(): bool
    {
        return in_array($this, self::played(), true);
    }

    /**
     * Only games you actually played can be rated.
     */
    public function allowsRating(): bool
    {
        return in_array($this, self::played(), true);
    }

    /**
     * Only games you actually played have a start date.
     */
    public function allowsStartDate(): bool
    {
        return in_array($this, self::played(), true);
    }

    /**
     * Statuses of games you actually played (not the backlog, not the wishlist).
     *
     * @return list<self>
     */
    public static function played(): array
    {
        return [self::Playing, self::Finished, self::Abandoned];
    }

    /**
     * Statuses of games that count as part of your library: everything but the
     * wishlist, which is games you don't have yet. Explicit like played(): a
     * new status has to decide here whether it belongs.
     *
     * @return list<self>
     */
    public static function inLibrary(): array
    {
        return [self::Playing, self::Finished, self::Abandoned, self::Backlog];
    }

    /**
     * @return list<string>
     */
    public static function values(): array
    {
        return array_map(fn (self $status): string => $status->value, self::cases());
    }
}
