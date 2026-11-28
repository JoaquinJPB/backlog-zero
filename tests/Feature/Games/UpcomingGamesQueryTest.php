<?php

use App\Domain\Games\Actions\SyncUpcomingGamesAction;
use App\Domain\Games\Models\Game;
use App\Domain\Games\Models\Platform;
use App\Domain\Games\Queries\UpcomingGamesQuery;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Cache;

beforeEach(fn () => $this->travelTo('2026-12-01 12:00:00'));

test('the window goes from today to 30 days ahead, both included', function () {
    Game::factory()->create(['slug' => 'yesterday', 'first_release_date' => '2026-11-30']);
    Game::factory()->create(['slug' => 'today', 'first_release_date' => '2026-12-01']);
    Game::factory()->create(['slug' => 'day-30', 'first_release_date' => '2026-12-31']);
    Game::factory()->create(['slug' => 'day-31', 'first_release_date' => '2027-01-01']);
    Game::factory()->create(['slug' => 'no-date', 'first_release_date' => null]);

    $slugs = app(UpcomingGamesQuery::class)->get()->pluck('slug')->sort()->values()->all();

    expect($slugs)->toBe(['day-30', 'today']);
});

test('only standalone releases are listed', function (?int $gameTypeId, bool $listed) {
    Game::factory()->create(['game_type_id' => $gameTypeId, 'first_release_date' => '2026-12-10']);

    expect(app(UpcomingGamesQuery::class)->get())->toHaveCount($listed ? 1 : 0);
})->with([
    'main game' => [0, true],
    'standalone expansion' => [4, true],
    'remake' => [8, true],
    'remaster' => [9, true],
    'DLC' => [1, false],
    'expansion' => [2, false],
    'bundle' => [3, false],
    'port' => [11, false],
    'unknown type' => [null, false],
]);

test('games are ordered by hypes, unknown hype last, then release date, then name', function () {
    Game::factory()->create(['name' => 'No hype', 'hypes' => null, 'first_release_date' => '2026-12-02']);
    Game::factory()->create(['name' => 'Zero hype', 'hypes' => 0, 'first_release_date' => '2026-12-02']);
    Game::factory()->create(['name' => 'Late hit', 'hypes' => 500, 'first_release_date' => '2026-12-20']);
    Game::factory()->create(['name' => 'Early hit B', 'hypes' => 500, 'first_release_date' => '2026-12-05']);
    Game::factory()->create(['name' => 'Early hit A', 'hypes' => 500, 'first_release_date' => '2026-12-05']);
    Game::factory()->create(['name' => 'Top', 'hypes' => 900, 'first_release_date' => '2026-12-30']);

    $names = app(UpcomingGamesQuery::class)->get()->pluck('name')->all();

    expect($names)->toBe(['Top', 'Early hit A', 'Early hit B', 'Late hit', 'Zero hype', 'No hype']);
});

test('the list is limited, 15 by default', function () {
    Game::factory()->count(17)->upcoming()->create();

    expect(app(UpcomingGamesQuery::class)->get())->toHaveCount(15)
        ->and(app(UpcomingGamesQuery::class)->get(3))->toHaveCount(3);
});

test('the most hyped games are kept when the list is cut', function () {
    Game::factory()->count(15)->upcoming(hypes: 10)->create();
    $top = Game::factory()->upcoming(hypes: 11)->create();
    $bottom = Game::factory()->upcoming(hypes: 9)->create();

    $ids = app(UpcomingGamesQuery::class)->get()->pluck('id');

    expect($ids->first())->toBe($top->id)
        ->and($ids)->not->toContain($bottom->id);
});

test('platforms come eager loaded', function () {
    $game = Game::factory()->upcoming()->create();
    $game->platforms()->attach(Platform::factory()->create()->id);

    $listed = app(UpcomingGamesQuery::class)->get()->first();

    expect($listed?->relationLoaded('platforms'))->toBeTrue()
        ->and($listed?->platforms)->toHaveCount(1);
});

test('the list is stale when it was never synced', function () {
    expect(app(UpcomingGamesQuery::class)->isStale())->toBeTrue();
});

test('the list is fresh for a day after a sync', function () {
    Cache::forever(SyncUpcomingGamesAction::SYNCED_AT_CACHE_KEY, now()->subHours(23)->getTimestamp());

    expect(app(UpcomingGamesQuery::class)->isStale())->toBeFalse();
});

test('the list is stale more than a day after the last sync', function () {
    Cache::forever(SyncUpcomingGamesAction::SYNCED_AT_CACHE_KEY, now()->subHours(24)->subSecond()->getTimestamp());

    expect(app(UpcomingGamesQuery::class)->isStale())->toBeTrue();
});

test('a malformed sync mark counts as stale', function () {
    Cache::forever(SyncUpcomingGamesAction::SYNCED_AT_CACHE_KEY, (string) now()->getTimestamp());

    expect(app(UpcomingGamesQuery::class)->isStale())->toBeTrue();
});

test('missingFrom lists window games the catalog did not return, in list order', function () {
    Game::factory()->create(['igdb_id' => 1, 'slug' => 'returned', 'game_type_id' => 0, 'first_release_date' => '2026-12-05', 'hypes' => 900]);
    Game::factory()->create(['igdb_id' => 2, 'slug' => 'low', 'game_type_id' => 0, 'first_release_date' => '2026-12-05', 'hypes' => 5]);
    Game::factory()->create(['igdb_id' => 3, 'slug' => 'high', 'game_type_id' => 0, 'first_release_date' => '2026-12-05', 'hypes' => 50]);
    Game::factory()->create(['igdb_id' => 4, 'slug' => 'past', 'game_type_id' => 0, 'first_release_date' => '2026-11-20']);
    Game::factory()->create(['igdb_id' => 5, 'slug' => 'dlc', 'game_type_id' => 1, 'first_release_date' => '2026-12-05']);

    $query = app(UpcomingGamesQuery::class);

    expect($query->missingFrom([1], 10)->pluck('slug')->all())->toBe(['high', 'low'])
        ->and($query->missingFrom([1], 1)->pluck('slug')->all())->toBe(['high'])
        ->and($query->missingFrom([], 10)->pluck('slug')->all())->toBe(['returned', 'high', 'low']);
});

test('missingFrom with a hype cutoff keeps games at or above it and unknown hype', function () {
    Game::factory()->create(['slug' => 'above', 'game_type_id' => 0, 'first_release_date' => '2026-12-05', 'hypes' => 60]);
    Game::factory()->create(['slug' => 'at', 'game_type_id' => 0, 'first_release_date' => '2026-12-05', 'hypes' => 50]);
    Game::factory()->create(['slug' => 'below', 'game_type_id' => 0, 'first_release_date' => '2026-12-05', 'hypes' => 49]);
    Game::factory()->create(['slug' => 'unknown', 'game_type_id' => 0, 'first_release_date' => '2026-12-05', 'hypes' => null]);

    expect(app(UpcomingGamesQuery::class)->missingFrom([], 10, 50)->pluck('slug')->all())
        ->toBe(['above', 'at', 'unknown']);
});

test('today is the users\' calendar day (Europe/Madrid), not the UTC one', function () {
    // 23:30 UTC on Dec 1 is already Dec 2 in Madrid: window Dec 2 .. Jan 1.
    $this->travelTo(CarbonImmutable::parse('2026-12-01 23:30:00', 'UTC'));
    Game::factory()->create(['slug' => 'dec-1', 'game_type_id' => 0, 'first_release_date' => '2026-12-01']);
    Game::factory()->create(['slug' => 'dec-2', 'game_type_id' => 0, 'first_release_date' => '2026-12-02']);
    Game::factory()->create(['slug' => 'jan-1', 'game_type_id' => 0, 'first_release_date' => '2027-01-01']);
    Game::factory()->create(['slug' => 'jan-2', 'game_type_id' => 0, 'first_release_date' => '2027-01-02']);

    $slugs = app(UpcomingGamesQuery::class)->get()->pluck('slug')->sort()->values()->all();

    expect(config('app.user_timezone'))->toBe('Europe/Madrid')
        ->and(UpcomingGamesQuery::today()->toDateString())->toBe('2026-12-02')
        ->and($slugs)->toBe(['dec-2', 'jan-1']);
});
