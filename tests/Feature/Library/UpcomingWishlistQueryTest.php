<?php

use App\Domain\Games\Models\Game;
use App\Domain\Library\Enums\GameStatus;
use App\Domain\Library\Models\LibraryEntry;
use App\Domain\Library\Queries\UpcomingWishlistQuery;
use App\Domain\Users\Models\User;
use Illuminate\Support\Facades\DB;

beforeEach(function () {
    $this->travelTo('2026-12-01 12:00:00');
    $this->user = User::factory()->create();
});

function wishlistGame(User $user, array $game): LibraryEntry
{
    return LibraryEntry::factory()->wishlist()->for($user)->for(Game::factory()->create($game))->create();
}

function upcomingWishlistSlugs(User $user, int $limit = 20): array
{
    return app(UpcomingWishlistQuery::class)->forUser($user, $limit)->pluck('game.slug')->all();
}

test('the window goes from today to 90 days ahead, both included', function () {
    wishlistGame($this->user, ['slug' => 'yesterday', 'first_release_date' => '2026-11-30']);
    wishlistGame($this->user, ['slug' => 'today', 'first_release_date' => '2026-12-01']);
    wishlistGame($this->user, ['slug' => 'day-90', 'first_release_date' => '2027-03-01']);
    wishlistGame($this->user, ['slug' => 'day-91', 'first_release_date' => '2027-03-02']);
    wishlistGame($this->user, ['slug' => 'no-date', 'first_release_date' => null]);

    expect(UpcomingWishlistQuery::WINDOW_DAYS)->toBe(90)
        ->and(upcomingWishlistSlugs($this->user))->toBe(['today', 'day-90']);
});

test('today is the users\' calendar day, not the UTC one', function () {
    // 23:30 UTC on 1 December is already 2 December in Europe/Madrid.
    config(['app.user_timezone' => 'Europe/Madrid']);
    $this->travelTo('2026-12-01 23:30:00');
    wishlistGame($this->user, ['slug' => 'utc-today', 'first_release_date' => '2026-12-01']);
    wishlistGame($this->user, ['slug' => 'madrid-today', 'first_release_date' => '2026-12-02']);
    wishlistGame($this->user, ['slug' => 'madrid-day-90', 'first_release_date' => '2027-03-02']);

    expect(upcomingWishlistSlugs($this->user))->toBe(['madrid-today', 'madrid-day-90']);
});

test('only wishlist entries are listed', function (GameStatus $status, bool $listed) {
    LibraryEntry::factory()->for($this->user)
        ->for(Game::factory()->create(['first_release_date' => '2026-12-10']))
        ->create(['status' => $status]);

    expect(app(UpcomingWishlistQuery::class)->forUser($this->user))->toHaveCount($listed ? 1 : 0);
})->with([
    'wishlist' => [GameStatus::Wishlist, true],
    'backlog' => [GameStatus::Backlog, false],
    'playing' => [GameStatus::Playing, false],
    'finished' => [GameStatus::Finished, false],
    'abandoned' => [GameStatus::Abandoned, false],
]);

test('every game type is kept, it is the user\'s own wish', function () {
    wishlistGame($this->user, ['slug' => 'a-dlc', 'game_type_id' => 1, 'first_release_date' => '2026-12-10']);
    wishlistGame($this->user, ['slug' => 'no-type', 'game_type_id' => null, 'first_release_date' => '2026-12-11']);

    expect(upcomingWishlistSlugs($this->user))->toBe(['a-dlc', 'no-type']);
});

test('only the given user\'s entries are listed', function () {
    $game = Game::factory()->create(['slug' => 'shared', 'first_release_date' => '2026-12-10']);
    LibraryEntry::factory()->wishlist()->for(User::factory())->for($game)->create();
    wishlistGame(User::factory()->create(), ['slug' => 'theirs', 'first_release_date' => '2026-12-05']);

    expect(upcomingWishlistSlugs($this->user))->toBe([]);

    LibraryEntry::factory()->wishlist()->for($this->user)->for($game)->create();

    expect(upcomingWishlistSlugs($this->user))->toBe(['shared']);
});

test('entries are ordered by release date, then game name, then id', function () {
    wishlistGame($this->user, ['slug' => 'late', 'name' => 'Aardvark', 'first_release_date' => '2027-01-20']);
    wishlistGame($this->user, ['slug' => 'soon-b', 'name' => 'Beta', 'first_release_date' => '2026-12-05']);
    wishlistGame($this->user, ['slug' => 'soon-a', 'name' => 'Alpha', 'first_release_date' => '2026-12-05']);
    $first = wishlistGame($this->user, ['slug' => 'twin-1', 'name' => 'Twin', 'first_release_date' => '2026-12-02']);
    $second = wishlistGame($this->user, ['slug' => 'twin-2', 'name' => 'Twin', 'first_release_date' => '2026-12-02']);

    expect($first->id)->toBeLessThan($second->id)
        ->and(upcomingWishlistSlugs($this->user))->toBe(['twin-1', 'twin-2', 'soon-a', 'soon-b', 'late']);
});

test('the entries keep their own ids and timestamps, not the game\'s', function () {
    $entry = wishlistGame($this->user, ['first_release_date' => '2026-12-10']);

    $listed = app(UpcomingWishlistQuery::class)->forUser($this->user)->sole();

    expect($listed->id)->toBe($entry->id)
        ->and($listed->game_id)->toBe($entry->game_id)
        ->and($listed->status)->toBe(GameStatus::Wishlist);
});

test('the list is limited, 20 by default, keeping the soonest', function () {
    foreach (range(1, 22) as $day) {
        wishlistGame($this->user, ['slug' => "day-{$day}", 'first_release_date' => now()->addDays($day)->toDateString()]);
    }

    expect(upcomingWishlistSlugs($this->user))->toHaveCount(20)
        ->and(upcomingWishlistSlugs($this->user, 3))->toBe(['day-1', 'day-2', 'day-3']);
});

test('the games are eager loaded in a fixed number of queries', function () {
    foreach (range(1, 5) as $day) {
        wishlistGame($this->user, ['first_release_date' => now()->addDays($day)->toDateString()]);
    }

    DB::enableQueryLog();
    $entries = app(UpcomingWishlistQuery::class)->forUser($this->user);
    $entries->each(fn (LibraryEntry $entry) => $entry->game->name);

    expect(DB::getQueryLog())->toHaveCount(2)
        ->and($entries->every(fn (LibraryEntry $entry) => $entry->relationLoaded('game')))->toBeTrue();
});
