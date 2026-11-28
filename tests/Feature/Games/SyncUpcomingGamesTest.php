<?php

use App\Domain\Games\Actions\SyncUpcomingGamesAction;
use App\Domain\Games\Exceptions\CatalogUnavailable;
use App\Domain\Games\Jobs\RefreshGameJob;
use App\Domain\Games\Jobs\SyncUpcomingGamesJob;
use App\Domain\Games\Models\Game;
use Carbon\CarbonImmutable;
use Illuminate\Console\Scheduling\Event;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Http\Client\Request;
use Illuminate\Queue\Middleware\RateLimited;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;

/**
 * @param  array<mixed>|int  $games  fixture rows, or an HTTP status to fail with
 */
function fakeIgdbUpcoming(array|int $games): void
{
    Http::fake([
        'id.twitch.tv/*' => Http::response(igdbFixture('token')),
        'api.igdb.com/v4/games' => is_int($games) ? Http::response('error', $games) : Http::response($games),
    ]);
}

beforeEach(fn () => $this->travelTo('2026-12-01 12:00:00'));

test('the sync asks the catalog for the next 30 days, 50 games at most', function () {
    fakeIgdbUpcoming([]);

    app(SyncUpcomingGamesAction::class)->execute();

    // 2026-12-01 00:00Z .. 2027-01-01 00:00Z (exclusive): today and day 30 included.
    Http::assertSent(fn (Request $request) => str_contains(
        $request->body(),
        'where first_release_date >= 1796083200 & first_release_date < 1798761600 ',
    ) && str_ends_with($request->body(), 'sort hypes desc; limit 50;'));
});

test('the sync stores the games with their hypes and platforms', function () {
    fakeIgdbUpcoming(igdbFixture('games-upcoming'));

    $count = app(SyncUpcomingGamesAction::class)->execute();

    $game = Game::query()->where('igdb_id', 343335)->firstOrFail();
    expect($count)->toBe(5)
        ->and(Game::query()->count())->toBe(5)
        ->and($game->hypes)->toBe(140)
        ->and($game->game_type_id)->toBe(0)
        ->and($game->first_release_date?->toDateString())->toBe('2026-12-14')
        // Name order depends on the database collation ("iOS"), so compare as sets.
        ->and($game->platforms->pluck('abbreviation')->all())->toEqualCanonicalizing(['Android', 'PC', 'iOS', 'PS5'])
        ->and(Game::query()->where('igdb_id', 405156)->value('game_type_id'))->toBe(9);
});

test('the sync stores games the catalog sends without hypes', function () {
    $rows = igdbFixture('games-upcoming');
    unset($rows[0]['hypes']);
    fakeIgdbUpcoming($rows);

    app(SyncUpcomingGamesAction::class)->execute();

    expect(Game::query()->where('igdb_id', 343335)->value('hypes'))->toBeNull()
        ->and(Game::query()->where('igdb_id', 404044)->value('hypes'))->toBe(63);
});

test('the sync updates games already stored instead of duplicating them', function () {
    fakeIgdbUpcoming(igdbFixture('games-upcoming'));
    Game::factory()->create(['igdb_id' => 343335, 'hypes' => 3]);

    app(SyncUpcomingGamesAction::class)->execute();

    expect(Game::query()->count())->toBe(5)
        ->and(Game::query()->where('igdb_id', 343335)->value('hypes'))->toBe(140);
});

test('a successful sync records when it happened', function () {
    fakeIgdbUpcoming([]);

    app(SyncUpcomingGamesAction::class)->execute();

    expect(Cache::get(SyncUpcomingGamesAction::SYNCED_AT_CACHE_KEY))->toBe(now()->getTimestamp());
});

test('a failed sync stores nothing and is not recorded', function () {
    fakeIgdbUpcoming(503);

    expect(fn () => app(SyncUpcomingGamesAction::class)->execute())->toThrow(CatalogUnavailable::class);

    expect(Cache::has(SyncUpcomingGamesAction::SYNCED_AT_CACHE_KEY))->toBeFalse()
        ->and(Game::query()->count())->toBe(0);
});

test('a failed sync keeps the previous sync mark', function () {
    fakeIgdbUpcoming(503);
    $previous = now()->subDays(2)->getTimestamp();
    Cache::forever(SyncUpcomingGamesAction::SYNCED_AT_CACHE_KEY, $previous);

    expect(fn () => app(SyncUpcomingGamesAction::class)->execute())->toThrow(CatalogUnavailable::class);

    expect(Cache::get(SyncUpcomingGamesAction::SYNCED_AT_CACHE_KEY))->toBe($previous);
});

test('the job runs the sync', function () {
    fakeIgdbUpcoming(igdbFixture('games-upcoming'));

    SyncUpcomingGamesJob::dispatchSync();

    expect(Game::query()->count())->toBe(5)
        ->and(Cache::has(SyncUpcomingGamesAction::SYNCED_AT_CACHE_KEY))->toBeTrue();
});

test('catalog outages make the job fail so the queue retries it', function () {
    fakeIgdbUpcoming(503);

    expect(fn () => SyncUpcomingGamesJob::dispatchSync())->toThrow(CatalogUnavailable::class);
    expect(Cache::has(SyncUpcomingGamesAction::SYNCED_AT_CACHE_KEY))->toBeFalse();
});

test('the job is unique for an hour and shares the background IGDB limiter', function () {
    $job = new SyncUpcomingGamesJob;
    $middleware = $job->middleware();
    $limiterName = (fn () => $this->limiterName)->call($middleware[0]);

    expect($job)->toBeInstanceOf(ShouldBeUnique::class)
        ->and($job->uniqueFor)->toBe(3600)
        ->and($job->maxExceptions)->toBe(3)
        ->and($job->retryUntil()->getTimestamp())->toBe(now()->addMinutes(30)->getTimestamp())
        ->and(property_exists($job, 'tries'))->toBeFalse()
        ->and($middleware)->toHaveCount(1)
        ->and($middleware[0])->toBeInstanceOf(RateLimited::class)
        ->and($limiterName)->toBe(RefreshGameJob::RATE_LIMITER)
        ->and($limiterName)->toBe('igdb-jobs');
});

test('the command syncs inline and succeeds', function () {
    fakeIgdbUpcoming(igdbFixture('games-upcoming'));

    $this->artisan('games:sync-upcoming')
        ->expectsOutputToContain('Stored 5 upcoming game(s).')
        ->assertSuccessful();

    expect(Game::query()->count())->toBe(5);
});

test('the command fails when the catalog is unavailable', function () {
    fakeIgdbUpcoming(503);

    $this->artisan('games:sync-upcoming')
        ->expectsOutputToContain('Game catalog request failed.')
        ->assertFailed();

    expect(Cache::has(SyncUpcomingGamesAction::SYNCED_AT_CACHE_KEY))->toBeFalse();
});

test('the upcoming sync is scheduled daily at 04:30', function () {
    $event = collect(app(Schedule::class)->events())
        ->first(fn (Event $event) => str_contains((string) $event->command, 'games:sync-upcoming'));

    expect($event)->not->toBeNull()
        ->and($event?->expression)->toBe('30 4 * * *')
        ->and($event?->withoutOverlapping)->toBeTrue()
        ->and($event?->onOneServer)->toBeTrue();
});

test('games still listed but missing from the catalog answer get a refresh', function () {
    fakeIgdbUpcoming(igdbFixture('games-upcoming'));
    Queue::fake();
    // Silver Palace is in the catalog answer (fixture), so it needs no refresh.
    $returned = Game::factory()->create(['igdb_id' => 343335, 'first_release_date' => '2026-12-14', 'game_type_id' => 0]);
    $delayed = Game::factory()->create(['first_release_date' => '2026-12-20', 'game_type_id' => 0, 'hypes' => 80]);
    $outside = Game::factory()->create(['first_release_date' => '2027-03-01', 'game_type_id' => 0]);
    $dlc = Game::factory()->create(['first_release_date' => '2026-12-20', 'game_type_id' => 1]);

    app(SyncUpcomingGamesAction::class)->execute();

    Queue::assertPushed(RefreshGameJob::class, 1);
    Queue::assertPushed(RefreshGameJob::class, fn (RefreshGameJob $job) => $job->game->is($delayed));
    Queue::assertNotPushed(RefreshGameJob::class, fn (RefreshGameJob $job) => $job->game->is($returned)
        || $job->game->is($outside)
        || $job->game->is($dlc));
});

test('missing games get at most 25 refreshes per sync, most hyped first', function () {
    fakeIgdbUpcoming([]);
    Queue::fake();
    Game::factory()->count(25)->create(['first_release_date' => '2026-12-10', 'game_type_id' => 0, 'hypes' => 50]);
    $leftOut = Game::factory()->create(['first_release_date' => '2026-12-10', 'game_type_id' => 0, 'hypes' => 1]);

    app(SyncUpcomingGamesAction::class)->execute();

    Queue::assertPushed(RefreshGameJob::class, 25);
    Queue::assertNotPushed(RefreshGameJob::class, fn (RefreshGameJob $job) => $job->game->is($leftOut));
});

test('a failed sync queues no refreshes', function () {
    fakeIgdbUpcoming(503);
    Queue::fake();
    Game::factory()->create(['first_release_date' => '2026-12-10', 'game_type_id' => 0]);

    expect(fn () => app(SyncUpcomingGamesAction::class)->execute())->toThrow(CatalogUnavailable::class);

    Queue::assertNotPushed(RefreshGameJob::class);
});

/**
 * A full catalog answer (50 games) with hypes 100..149, released 2026-12-10.
 *
 * @return list<array<string, mixed>>
 */
function fullUpcomingAnswer(): array
{
    return array_map(fn (int $i) => [
        'id' => 900_000 + $i,
        'name' => "Upcoming {$i}",
        'slug' => "upcoming-{$i}",
        'first_release_date' => 1796860800, // 2026-12-10
        'game_type' => 0,
        'hypes' => 100 + $i,
    ], range(0, 49));
}

test('after a full answer, only missing games that could have made the top are refreshed', function () {
    fakeIgdbUpcoming(fullUpcomingAnswer());
    Queue::fake();
    $dropped = Game::factory()->create(['first_release_date' => '2026-12-20', 'game_type_id' => 0, 'hypes' => 100]);
    $unknown = Game::factory()->create(['first_release_date' => '2026-12-20', 'game_type_id' => 0, 'hypes' => null]);
    $neverTop = Game::factory()->create(['first_release_date' => '2026-12-20', 'game_type_id' => 0, 'hypes' => 99]);

    app(SyncUpcomingGamesAction::class)->execute();

    Queue::assertPushed(RefreshGameJob::class, 2);
    Queue::assertPushed(RefreshGameJob::class, fn (RefreshGameJob $job) => $job->game->is($dropped));
    Queue::assertPushed(RefreshGameJob::class, fn (RefreshGameJob $job) => $job->game->is($unknown));
    Queue::assertNotPushed(RefreshGameJob::class, fn (RefreshGameJob $job) => $job->game->is($neverTop));
});

test('after a short answer, missing games are refreshed whatever their hype', function () {
    fakeIgdbUpcoming(igdbFixture('games-upcoming'));
    Queue::fake();
    $lowHype = Game::factory()->create(['first_release_date' => '2026-12-20', 'game_type_id' => 0, 'hypes' => 1]);

    app(SyncUpcomingGamesAction::class)->execute();

    Queue::assertPushed(RefreshGameJob::class, fn (RefreshGameJob $job) => $job->game->is($lowHype));
});

test('the catalog window starts on the users\' calendar day, not the UTC one', function () {
    // 23:30 UTC on Dec 1 is already Dec 2 in Madrid.
    $this->travelTo(CarbonImmutable::parse('2026-12-01 23:30:00', 'UTC'));
    fakeIgdbUpcoming([]);

    app(SyncUpcomingGamesAction::class)->execute();

    // 2026-12-02 00:00Z .. 2027-01-02 00:00Z (exclusive).
    Http::assertSent(fn (Request $request) => str_contains(
        $request->body(),
        'where first_release_date >= 1796169600 & first_release_date < 1798848000 ',
    ));
});
