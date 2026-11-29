<?php

use App\Domain\Games\Actions\QueueUpcomingGamesSyncAction;
use App\Domain\Games\Actions\SyncUpcomingGamesAction;
use App\Domain\Games\Jobs\SyncUpcomingGamesJob;
use App\Domain\Games\Models\Game;
use App\Domain\Games\Models\Platform;
use App\Domain\Games\Queries\UpcomingGamesQuery;
use App\Domain\Users\Models\User;
use Illuminate\Bus\UniqueLock;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    // A stale list queues the sync, which would call IGDB on the sync queue.
    Queue::fake();
    // TestCase marks the sync as attempted so other tests never queue it;
    // these exercise that path.
    Cache::forget(QueueUpcomingGamesSyncAction::ATTEMPT_CACHE_KEY);
    $this->travelTo('2026-12-01 12:00:00');
});

function markUpcomingAsSynced(): void
{
    Cache::forever(SyncUpcomingGamesAction::SYNCED_AT_CACHE_KEY, now()->getTimestamp());
}

test('the landing lists upcoming releases from the local catalog', function () {
    Http::fake();
    markUpcomingAsSynced();
    $game = Game::factory()->create([
        'slug' => 'hollow-crown-ashes-of-veyra',
        'name' => 'Hollow Crown: Ashes of Veyra',
        'cover_image_id' => 'co9zq4',
        'first_release_date' => '2026-12-04',
        'game_type_id' => 0,
        'hypes' => 412,
    ]);
    $game->platforms()->attach([
        Platform::factory()->create(['name' => 'PlayStation 5', 'abbreviation' => 'PS5'])->id,
        Platform::factory()->create(['name' => 'Arcade', 'abbreviation' => null])->id,
    ]);

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('welcome')
            ->where('upcoming', [[
                'slug' => 'hollow-crown-ashes-of-veyra',
                'name' => 'Hollow Crown: Ashes of Veyra',
                'cover_image_id' => 'co9zq4',
                'release_date' => '2026-12-04',
                'days_until' => 3,
                // Sorted by platform name; the name stands in for a missing abbreviation.
                'platforms' => ['Arcade', 'PS5'],
            ]])
        );

    Http::assertNothingSent();
});

test('games without a cover or platforms still render', function () {
    markUpcomingAsSynced();
    Game::factory()->create([
        'slug' => 'quiet-harbor',
        'name' => 'Quiet Harbor',
        'cover_image_id' => null,
        'first_release_date' => '2026-12-30',
        'game_type_id' => 0,
        'hypes' => null,
    ]);

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('upcoming', [[
                'slug' => 'quiet-harbor',
                'name' => 'Quiet Harbor',
                'cover_image_id' => null,
                'release_date' => '2026-12-30',
                'days_until' => 29,
                'platforms' => [],
            ]])
        );
});

test('the landing never exposes hypes', function () {
    markUpcomingAsSynced();
    Game::factory()->upcoming(hypes: 99)->create(['game_type_id' => 0]);

    $this->get(route('home'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('upcoming', 1)
            ->missing('upcoming.0.hypes')
        );
});

test('the landing shows the 15 most hyped releases, most hyped first', function () {
    markUpcomingAsSynced();
    Game::factory()->count(15)->upcoming(hypes: 10)->create(['game_type_id' => 0]);
    Game::factory()->upcoming(hypes: 900)->create(['game_type_id' => 0, 'slug' => 'top']);
    Game::factory()->upcoming(hypes: 1)->create(['game_type_id' => 0, 'slug' => 'left-out']);

    $this->get(route('home'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('upcoming', 15)
            ->where('upcoming.0.slug', 'top')
        );
});

test('the landing leaves out past releases, far releases and DLC', function () {
    markUpcomingAsSynced();
    Game::factory()->create(['game_type_id' => 0, 'first_release_date' => '2026-11-30']);
    Game::factory()->create(['game_type_id' => 0, 'first_release_date' => '2027-01-01']);
    Game::factory()->create(['game_type_id' => 1, 'first_release_date' => '2026-12-10']);

    $this->get(route('home'))
        ->assertInertia(fn (Assert $page) => $page->where('upcoming', []));
});

test('upcoming releases carry whole days until release in the users\' timezone', function (string $now, string $releaseDate, int $days) {
    markUpcomingAsSynced();
    config(['app.user_timezone' => 'Europe/Madrid']);
    $this->travelTo($now);
    Game::factory()->create(['game_type_id' => 0, 'first_release_date' => $releaseDate]);

    $this->get(route('home'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('upcoming', 1)
            ->where('upcoming.0.days_until', $days)
        );
})->with([
    'out today' => ['2026-12-01 12:00:00', '2026-12-01', 0],
    'tomorrow, late in the day' => ['2026-12-01 22:59:00', '2026-12-02', 1],
    // 23:30 UTC is already 2 December in Madrid: tomorrow (UTC) is out today.
    'past midnight in Madrid' => ['2026-12-01 23:30:00', '2026-12-02', 0],
    'last day of the window' => ['2026-12-01 12:00:00', '2026-12-31', UpcomingGamesQuery::WINDOW_DAYS],
]);

test('the landing is public for guests and signed-in users', function (bool $signedIn) {
    markUpcomingAsSynced();
    Game::factory()->upcoming()->create(['game_type_id' => 0]);

    if ($signedIn) {
        $this->actingAs(User::factory()->create());
    }

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('welcome')->has('upcoming', 1));
})->with(['guest' => false, 'signed in' => true]);

test('a stale list queues a background sync but still renders', function () {
    Http::fake();
    Game::factory()->upcoming()->create(['game_type_id' => 0]);

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->has('upcoming', 1));

    Queue::assertPushed(SyncUpcomingGamesJob::class, 1);
    Http::assertNothingSent();
});

test('a list synced more than a day ago queues a sync', function () {
    Cache::forever(SyncUpcomingGamesAction::SYNCED_AT_CACHE_KEY, now()->subDay()->subMinute()->getTimestamp());

    $this->get(route('home'))->assertOk();

    Queue::assertPushed(SyncUpcomingGamesJob::class, 1);
});

test('a fresh list does not queue a sync', function () {
    markUpcomingAsSynced();

    $this->get(route('home'))->assertOk();

    Queue::assertNotPushed(SyncUpcomingGamesJob::class);
});

test('repeated visits to a stale landing queue the sync only once', function () {
    $this->get(route('home'))->assertOk();
    $this->get(route('home'))->assertOk();

    Queue::assertPushed(SyncUpcomingGamesJob::class, 1);
});

test('a failed or pending sync is not queued again for an hour', function () {
    $this->get(route('home'))->assertOk();

    // The unique lock is gone (job failed or finished) but the list is still stale.
    Cache::lock(UniqueLock::getKey(new SyncUpcomingGamesJob))->forceRelease();
    expect(Cache::lock(UniqueLock::getKey(new SyncUpcomingGamesJob))->get())->toBeTrue();
    Cache::lock(UniqueLock::getKey(new SyncUpcomingGamesJob))->forceRelease();
    $this->get(route('home'))->assertOk();

    Queue::assertPushed(SyncUpcomingGamesJob::class, 1);
    expect(Cache::has(QueueUpcomingGamesSyncAction::ATTEMPT_CACHE_KEY))->toBeTrue();
});

test('the sync is queued again once the attempt mark expires', function () {
    $this->get(route('home'))->assertOk();

    $this->travel(QueueUpcomingGamesSyncAction::ATTEMPT_COOLDOWN_SECONDS + 1)->seconds();
    $this->get(route('home'))->assertOk();

    Queue::assertPushed(SyncUpcomingGamesJob::class, 2);
});

test('a fresh list does not set the attempt mark', function () {
    markUpcomingAsSynced();

    $this->get(route('home'))->assertOk();

    expect(Cache::has(QueueUpcomingGamesSyncAction::ATTEMPT_CACHE_KEY))->toBeFalse();
});
