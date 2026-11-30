<?php

use App\Domain\Games\Models\Game;
use App\Domain\Games\Models\Platform;
use App\Domain\Library\Enums\GameStatus;
use App\Domain\Library\Models\LibraryEntry;
use App\Domain\Library\Queries\RecentlyFinishedQuery;
use App\Domain\Users\Models\User;
use App\Http\Resources\Library\RecentlyFinishedResource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Testing\AssertableInertia as Assert;

// TestCase::setUp() marks the upcoming sync as attempted, so visiting the
// landing here never queues it (nor reaches IGDB).

beforeEach(function () {
    config(['app.user_timezone' => 'Europe/Madrid']);
    $this->travelTo('2026-12-01 12:00:00');
    $this->viewer = User::factory()->create();
});

/**
 * @param  array<string, mixed>  $attributes
 */
function recentlyFinishedEntry(User $user, string $finishedOn, array $attributes = []): LibraryEntry
{
    return LibraryEntry::factory()->finished($finishedOn)->for($user)->create(['started_on' => null, ...$attributes]);
}

/**
 * @return list<string>
 */
function recentlyFinishedSlugs(User $viewer): array
{
    return app(RecentlyFinishedQuery::class)->forEveryone($viewer)->pluck('game.slug')->all();
}

test('guests get no recently finished data on the landing', function () {
    recentlyFinishedEntry(User::factory()->create(), '2026-11-30');

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('welcome')
            ->where('recentlyFinished', null)
        );
});

test('signed-in users see what everyone finished lately, themselves included', function () {
    $viewer = User::factory()->create(['name' => 'Ana', 'username' => 'ana', 'avatar_url' => 'https://example.test/ana.png']);
    $friend = User::factory()->create(['name' => 'Luis', 'username' => 'luis', 'avatar_url' => null]);
    $platform = Platform::factory()->create(['name' => 'Nintendo Switch']);

    recentlyFinishedEntry($viewer, '2026-12-01', [
        'game_id' => Game::factory()->create(['slug' => 'hollow-knight', 'name' => 'Hollow Knight', 'cover_image_id' => 'co93cr']),
        'rating' => 9,
        'completed' => true,
        'platform_id' => $platform,
    ]);
    LibraryEntry::factory()->for($friend)->create([
        'game_id' => Game::factory()->create(['slug' => 'dropped', 'name' => 'Dropped', 'cover_image_id' => null]),
        'status' => GameStatus::Abandoned,
        'finished_on' => '2026-11-28',
    ]);

    $this->actingAs($viewer)
        ->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('recentlyFinished', 2)
            ->where('recentlyFinished.0', [
                'user' => [
                    'id' => $viewer->id,
                    'username' => 'ana',
                    'name' => 'Ana',
                    'avatar_url' => 'https://example.test/ana.png',
                ],
                'game' => [
                    'slug' => 'hollow-knight',
                    'name' => 'Hollow Knight',
                    'cover_image_id' => 'co93cr',
                ],
                'status' => 'finished',
                'rating' => 9,
                'completed' => true,
                'platform' => 'Nintendo Switch',
                'finished_on' => '2026-12-01',
                'days_ago' => 0,
            ])
            ->where('recentlyFinished.1', [
                'user' => [
                    'id' => $friend->id,
                    'username' => 'luis',
                    'name' => 'Luis',
                    'avatar_url' => null,
                ],
                'game' => [
                    'slug' => 'dropped',
                    'name' => 'Dropped',
                    'cover_image_id' => null,
                ],
                'status' => 'abandoned',
                'rating' => null,
                'completed' => false,
                'platform' => null,
                'finished_on' => '2026-11-28',
                'days_ago' => 3,
            ])
        );
});

test('signed-in users get an empty list when nobody finished anything lately', function () {
    recentlyFinishedEntry($this->viewer, '2026-10-01');

    $this->actingAs($this->viewer)
        ->get(route('home'))
        ->assertInertia(fn (Assert $page) => $page->where('recentlyFinished', []));
});

test('the window goes from 30 days ago to today, both included, never the future', function () {
    $user = User::factory()->create();
    recentlyFinishedEntry($user, '2026-12-02', ['game_id' => Game::factory()->create(['slug' => 'tomorrow'])]);
    recentlyFinishedEntry($user, '2026-12-01', ['game_id' => Game::factory()->create(['slug' => 'today'])]);
    recentlyFinishedEntry($user, '2026-11-01', ['game_id' => Game::factory()->create(['slug' => 'day-30'])]);
    recentlyFinishedEntry($user, '2026-10-31', ['game_id' => Game::factory()->create(['slug' => 'day-31'])]);

    expect(RecentlyFinishedQuery::WINDOW_DAYS)->toBe(30)
        ->and(recentlyFinishedSlugs($this->viewer))->toBe(['today', 'day-30']);
});

test('today is the users\' calendar day, not the UTC one', function () {
    // 23:30 UTC on 1 December is already 2 December in Europe/Madrid.
    $this->travelTo('2026-12-01 23:30:00');
    recentlyFinishedEntry($this->viewer, '2026-12-02', ['game_id' => Game::factory()->create(['slug' => 'madrid-today'])]);
    recentlyFinishedEntry($this->viewer, '2026-11-01', ['game_id' => Game::factory()->create(['slug' => 'day-31-in-madrid'])]);

    expect(recentlyFinishedSlugs($this->viewer))->toBe(['madrid-today']);
});

test('only finished and abandoned entries are listed', function (GameStatus $status, bool $listed) {
    LibraryEntry::factory()->for($this->viewer)->create([
        'status' => $status,
        // Only finished/abandoned may keep a finish date; others would hit
        // the CHECK constraint, so they get none, as in real data.
        'finished_on' => $status->allowsFinishDate() ? '2026-11-30' : null,
    ]);

    expect(app(RecentlyFinishedQuery::class)->forEveryone($this->viewer))->toHaveCount($listed ? 1 : 0);
})->with([
    'finished' => [GameStatus::Finished, true],
    'abandoned' => [GameStatus::Abandoned, true],
    'playing' => [GameStatus::Playing, false],
    'backlog' => [GameStatus::Backlog, false],
    'wishlist' => [GameStatus::Wishlist, false],
]);

test('latest finish first, then the most recently updated, then by id', function () {
    $user = User::factory()->create();
    $older = recentlyFinishedEntry($user, '2026-11-20', ['game_id' => Game::factory()->create(['slug' => 'older'])]);
    $sameDayA = recentlyFinishedEntry($user, '2026-11-25', ['game_id' => Game::factory()->create(['slug' => 'same-day-a'])]);
    $sameDayB = recentlyFinishedEntry($user, '2026-11-25', ['game_id' => Game::factory()->create(['slug' => 'same-day-b'])]);
    $sameDayUpdated = recentlyFinishedEntry($user, '2026-11-25', ['game_id' => Game::factory()->create(['slug' => 'same-day-updated'])]);

    // Same finish date and updated_at for A and B: id breaks the tie.
    LibraryEntry::query()->whereKey([$older->id, $sameDayA->id, $sameDayB->id])->update(['updated_at' => '2026-11-25 10:00:00']);
    LibraryEntry::query()->whereKey($sameDayUpdated->id)->update(['updated_at' => '2026-11-26 10:00:00']);

    expect(recentlyFinishedSlugs($this->viewer))->toBe(['same-day-updated', 'same-day-b', 'same-day-a', 'older']);
});

test('the strip holds at most 20 entries', function () {
    LibraryEntry::factory()->finished('2026-11-30')->count(21)->create();

    expect(RecentlyFinishedQuery::LIMIT)->toBe(20);

    $this->actingAs($this->viewer)
        ->get(route('home'))
        ->assertInertia(fn (Assert $page) => $page->has('recentlyFinished', 20));
});

test('users without a username are left out', function () {
    recentlyFinishedEntry(User::factory()->withoutUsername()->create(), '2026-11-30');

    expect(app(RecentlyFinishedQuery::class)->forEveryone($this->viewer))->toBeEmpty();
});

test('users the viewer may not view are left out before the limit', function () {
    $hidden = User::factory()->create();
    $visible = User::factory()->create();
    recentlyFinishedEntry($hidden, '2026-12-01', ['game_id' => Game::factory()->create(['slug' => 'hidden'])]);
    recentlyFinishedEntry($visible, '2026-11-20', ['game_id' => Game::factory()->create(['slug' => 'visible'])]);

    Gate::before(fn (User $viewer, string $ability, array $arguments): ?bool => $ability === 'viewProfile' && $arguments[0]->is($hidden) ? false : null);

    expect(app(RecentlyFinishedQuery::class)->forEveryone($this->viewer, limit: 1)->pluck('game.slug')->all())
        ->toBe(['visible']);
});

test('users, games and platforms are loaded without N+1 queries', function () {
    foreach (User::factory()->count(3)->create() as $user) {
        LibraryEntry::factory()->finished('2026-11-30')->count(2)->for($user)->create(['platform_id' => Platform::factory()]);
    }

    DB::enableQueryLog();
    $entries = app(RecentlyFinishedQuery::class)->forEveryone($this->viewer);
    RecentlyFinishedResource::collection($entries)->resolve(Request::create('/'));

    // Visible users, entries, then one eager load each for users, games and
    // platforms.
    expect($entries)->toHaveCount(6)
        ->and(DB::getQueryLog())->toHaveCount(5);
});

test('days ago counts calendar days in the users\' timezone', function (string $now, string $finishedOn, int $days) {
    $this->travelTo($now);
    $entry = recentlyFinishedEntry($this->viewer, $finishedOn);

    $resolved = (new RecentlyFinishedResource($entry->load(['user', 'game', 'platform'])))->resolve(Request::create('/'));

    expect($resolved['days_ago'])->toBe($days);
})->with([
    'finished today' => ['2026-12-01 12:00:00', '2026-12-01', 0],
    'yesterday' => ['2026-12-01 12:00:00', '2026-11-30', 1],
    // 23:30 UTC is already 2 December in Madrid.
    'past midnight in Madrid' => ['2026-12-01 23:30:00', '2026-12-01', 1],
    'first day of the window' => ['2026-12-01 12:00:00', '2026-11-01', 30],
    'a future date is never negative' => ['2026-12-01 12:00:00', '2026-12-03', 0],
]);

test('an entry without a finish date fails loudly', function () {
    $entry = LibraryEntry::factory()->playing()->for($this->viewer)->create();

    (new RecentlyFinishedResource($entry->load(['user', 'game', 'platform'])))->resolve(Request::create('/'));
})->throws(LogicException::class, 'has no finish date');
