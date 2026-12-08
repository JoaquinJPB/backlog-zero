<?php

use App\Domain\Games\Data\CatalogGame;
use App\Domain\Games\Igdb\IgdbSearchRanker;
use Carbon\CarbonImmutable;

function rankedGame(int $id, string $name, ?int $gameType): CatalogGame
{
    return new CatalogGame(igdbId: $id, slug: "game-{$id}", name: $name, gameTypeId: $gameType);
}

/**
 * @param  list<CatalogGame>  $games
 * @return list<int>
 */
function rankedIds(array $games, string $term, int $limit = 20): array
{
    return array_map(fn (CatalogGame $game): int => $game->igdbId, (new IgdbSearchRanker)->rank($games, $term, $limit));
}

test('main games, remakes and remasters come before ports, and extras go last', function () {
    // IGDB's own order for "resident evil 2" (simplified).
    $games = [
        rankedGame(1, 'Resident Evil 2 + Resident Evil 3 Bundle', 3),
        rankedGame(2, 'Resident Evil 2', 0),
        rankedGame(3, 'Resident Evil 2', 11),
        rankedGame(4, 'Resident Evil 2: Source', 5),
        rankedGame(5, 'Resident Evil 2', 8),
        rankedGame(6, 'Resident Evil 2: Extra DLC Pack', 13),
    ];

    expect(rankedIds($games, 'resident evil 2'))->toBe([2, 5, 3, 1, 4, 6]);
});

test('an exact name match wins within its tier, ignoring case and punctuation', function () {
    $games = [
        rankedGame(1, 'Prince of Persia: The Lost Crown - Dark Prince Skin', 13),
        rankedGame(2, 'Prince of Persia: The Sands of Time', 0),
        rankedGame(3, 'Prince of Persia: The Lost Crown', 0),
    ];

    expect(rankedIds($games, 'prince of persia the lost crown'))->toBe([3, 2, 1]);
});

test('games without a known type are treated as main games', function () {
    $games = [rankedGame(1, 'Some Bundle', 3), rankedGame(2, 'Old Game', null)];

    expect(rankedIds($games, 'game'))->toBe([2, 1]);
});

test('duplicates are dropped and the result is capped', function () {
    $games = [
        rankedGame(1, 'A', 0),
        rankedGame(2, 'B', 0),
        rankedGame(1, 'A', 0),
        rankedGame(3, 'C', 0),
    ];

    expect(rankedIds($games, 'x', limit: 2))->toBe([1, 2]);
});

test('among equal matches, games with a release date come before undated ones', function () {
    // IGDB lists an undated homonym before "It Takes Two" (2021).
    $games = [
        new CatalogGame(igdbId: 1, slug: 'a', name: 'It Takes Two'),
        new CatalogGame(igdbId: 2, slug: 'b', name: 'It Takes Two', firstReleaseDate: CarbonImmutable::parse('2021-03-26')),
    ];

    expect(rankedIds($games, 'it takes two'))->toBe([2, 1]);
});

function datedGame(int $id, string $name, ?int $gameType, ?string $date, ?int $ratings = null): CatalogGame
{
    return new CatalogGame(
        igdbId: $id,
        slug: "game-{$id}",
        name: $name,
        firstReleaseDate: $date === null ? null : CarbonImmutable::parse($date),
        gameTypeId: $gameType,
        totalRatingCount: $ratings,
    );
}

/**
 * @param  list<CatalogGame>  $games
 * @return array<string, int>
 */
function bestIds(array $games): array
{
    return array_map(fn (CatalogGame $game): int => $game->igdbId, (new IgdbSearchRanker)->bestByName($games));
}

test('by name, the original beats its remaster, remake and expanded game', function () {
    expect(bestIds([
        datedGame(132181, 'Resident Evil 4', 8, '2023-03-24'),
        datedGame(20065, 'Resident Evil 4', 9, '2011-09-20'),
        datedGame(145191, 'Resident Evil 4', 10, '2005-01-11'),
        datedGame(974, 'resident evil 4', 0, '2005-01-11'),
    ]))->toBe(['resident evil 4' => 974]);
});

test('by name, a remake beats a port and a mod', function () {
    expect(bestIds([
        datedGame(1, 'Doom', 11, '1990-01-01'),
        datedGame(2, 'Doom', 5, '1990-01-01'),
        datedGame(3, 'Doom', 8, '2016-05-13'),
    ]))->toBe(['doom' => 3]);
});

test('by name, the most rated game of the same type beats an earlier one', function () {
    expect(bestIds([
        datedGame(1, 'Hades', 0, '1995-01-01', 3),
        datedGame(2, 'Hades', 0, '2020-09-17', 2500),
        datedGame(3, 'Hades', 0, '2018-01-01'), // no ratings counts as 0
    ]))->toBe(['hades' => 2]);
});

test('by name, an unrated original still beats a popular remake', function () {
    expect(bestIds([
        datedGame(19686, 'Resident Evil 2', 8, '2019-01-25', 1800),
        datedGame(974, 'Resident Evil 2', 0, '1998-01-21'),
    ]))->toBe(['resident evil 2' => 974]);
});

test('by name, the earliest release wins at equal ratings, undated last, then the lowest id', function () {
    expect(bestIds([
        datedGame(30, 'Doom', 0, '2016-05-13', 40),
        datedGame(31, 'Doom', 0, '1993-12-10', 40),
    ]))->toBe(['doom' => 31]);

    expect(bestIds([
        datedGame(10, 'Celeste', 0, null),
        datedGame(11, 'Celeste', 0, '2020-01-01'),
        datedGame(12, 'Celeste', 0, '2018-01-25'),
    ]))->toBe(['celeste' => 12])
        ->and(bestIds([
            datedGame(21, 'Tetris', 0, null),
            datedGame(20, 'Tetris', null, null),
        ]))->toBe(['tetris' => 20])
        ->and(bestIds([
            datedGame(41, 'Tetris', 0, null, 0),
            datedGame(40, 'Tetris', 0, null),
        ]))->toBe(['tetris' => 40]);
});

test('by name, each name keeps its own best game', function () {
    expect(bestIds([
        datedGame(1, 'Celeste', 0, '2018-01-25'),
        datedGame(2, 'Hollow Knight', 5, '2023-01-01'),
        datedGame(3, 'Hollow Knight', 0, '2017-02-24'),
    ]))->toBe(['celeste' => 1, 'hollow knight' => 3]);
});
