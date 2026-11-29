<?php

use App\Domain\Library\Data\LibraryEntryData;
use App\Domain\Library\Enums\GameStatus;
use Carbon\CarbonImmutable;

test('a valid entry maps to model attributes', function () {
    $data = new LibraryEntryData(
        status: GameStatus::Finished,
        rating: 9,
        platformId: 6,
        startedOn: CarbonImmutable::parse('2026-01-05'),
        finishedOn: CarbonImmutable::parse('2026-02-10'),
    );

    expect($data->toAttributes())->toBe([
        'status' => GameStatus::Finished,
        'rating' => 9,
        'completed' => false,
        'platform_id' => 6,
        'started_on' => '2026-01-05',
        'finished_on' => '2026-02-10',
    ]);
});

test('ratings must be between 1 and 10', function (int $rating) {
    new LibraryEntryData(status: GameStatus::Playing, rating: $rating);
})->with([0, 11, -1])->throws(InvalidArgumentException::class, 'between 1 and 10');

test('only finished or abandoned games can have a finish date', function (GameStatus $status, bool $allowed) {
    $build = fn () => new LibraryEntryData(status: $status, finishedOn: CarbonImmutable::parse('2026-02-10'));

    $allowed
        ? expect($build())->toBeInstanceOf(LibraryEntryData::class)
        : expect($build)->toThrow(InvalidArgumentException::class);
})->with([
    'finished' => [GameStatus::Finished, true],
    'abandoned' => [GameStatus::Abandoned, true],
    'playing' => [GameStatus::Playing, false],
    'backlog' => [GameStatus::Backlog, false],
    'wishlist' => [GameStatus::Wishlist, false],
]);

test('only played games can be at 100%', function (GameStatus $status, bool $allowed) {
    $build = fn () => new LibraryEntryData(status: $status, completed: true);

    $allowed
        ? expect($build()->toAttributes()['completed'])->toBeTrue()
        : expect($build)->toThrow(InvalidArgumentException::class, '100%');
})->with([
    'finished' => [GameStatus::Finished, true],
    'playing' => [GameStatus::Playing, true],
    'abandoned' => [GameStatus::Abandoned, true],
    'backlog' => [GameStatus::Backlog, false],
    'wishlist' => [GameStatus::Wishlist, false],
]);

test('only played games can be rated', function (GameStatus $status, bool $allowed) {
    $build = fn () => new LibraryEntryData(status: $status, rating: 7);

    $allowed
        ? expect($build()->toAttributes()['rating'])->toBe(7)
        : expect($build)->toThrow(InvalidArgumentException::class, "can't be rated");
})->with([
    'playing' => [GameStatus::Playing, true],
    'finished' => [GameStatus::Finished, true],
    'abandoned' => [GameStatus::Abandoned, true],
    'backlog' => [GameStatus::Backlog, false],
    'wishlist' => [GameStatus::Wishlist, false],
]);

test('only played games can have a start date', function (GameStatus $status, bool $allowed) {
    $build = fn () => new LibraryEntryData(status: $status, startedOn: CarbonImmutable::parse('2026-01-05'));

    $allowed
        ? expect($build()->toAttributes()['started_on'])->toBe('2026-01-05')
        : expect($build)->toThrow(InvalidArgumentException::class, "can't have a start date");
})->with([
    'playing' => [GameStatus::Playing, true],
    'finished' => [GameStatus::Finished, true],
    'abandoned' => [GameStatus::Abandoned, true],
    'backlog' => [GameStatus::Backlog, false],
    'wishlist' => [GameStatus::Wishlist, false],
]);

test('an unplayed game without rating or dates is valid', function (GameStatus $status) {
    expect((new LibraryEntryData(status: $status))->toAttributes())
        ->toMatchArray(['rating' => null, 'started_on' => null, 'finished_on' => null, 'completed' => false]);
})->with([GameStatus::Backlog, GameStatus::Wishlist]);

test('the start date cannot be after the finish date', function () {
    new LibraryEntryData(
        status: GameStatus::Finished,
        startedOn: CarbonImmutable::parse('2026-03-01'),
        finishedOn: CarbonImmutable::parse('2026-02-01'),
    );
})->throws(InvalidArgumentException::class, 'Start date');

test('status values match the database check constraint', function () {
    expect(GameStatus::values())->toBe(['playing', 'finished', 'abandoned', 'backlog', 'wishlist']);
});
