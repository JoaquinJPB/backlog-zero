<?php

use App\Domain\Library\Data\GamePlayers;

test('a consistent summary is accepted', function () {
    $players = new GamePlayers(entries: [], averageRating: 8.3, ratedCount: 3, backlogCount: 1, wishlistCount: 2);

    expect($players->averageRating)->toBe(8.3)
        ->and($players->ratedCount)->toBe(3);
});

test('no ratings means no average', function () {
    $players = new GamePlayers(entries: [], averageRating: null, ratedCount: 0, backlogCount: 0, wishlistCount: 0);

    expect($players->averageRating)->toBeNull();
});

test('inconsistent summaries are rejected', function (?float $average, int $rated, int $backlog, int $wishlist) {
    new GamePlayers(entries: [], averageRating: $average, ratedCount: $rated, backlogCount: $backlog, wishlistCount: $wishlist);
})->throws(InvalidArgumentException::class)->with([
    'average without ratings' => [7.0, 0, 0, 0],
    'ratings without average' => [null, 2, 0, 0],
    'average below 1' => [0.5, 1, 0, 0],
    'average above 10' => [10.5, 1, 0, 0],
    'negative rated count' => [null, -1, 0, 0],
    'negative backlog count' => [null, 0, -1, 0],
    'negative wishlist count' => [null, 0, 0, -1],
]);
