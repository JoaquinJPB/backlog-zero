<?php

use App\Domain\Games\Data\CatalogGame;

test('hypes are optional and default to null', function () {
    $game = new CatalogGame(igdbId: 1, slug: 'x', name: 'X');

    expect($game->hypes)->toBeNull();
});

test('zero and positive hypes are accepted', function (int $hypes) {
    $game = new CatalogGame(igdbId: 1, slug: 'x', name: 'X', hypes: $hypes);

    expect($game->hypes)->toBe($hypes);
})->with([0, 1, 4_200]);

test('negative hypes are rejected for every caller', function (int $hypes) {
    new CatalogGame(igdbId: 1, slug: 'x', name: 'X', hypes: $hypes);
})->with([-1, PHP_INT_MIN])->throws(InvalidArgumentException::class, 'Hypes cannot be negative.');
