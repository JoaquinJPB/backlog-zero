<?php

use App\Domain\Games\Models\Game;
use App\Domain\Library\Models\LibraryEntry;
use App\Domain\Users\Models\User;
use App\Http\Resources\Library\UpcomingWishlistGameResource;
use Illuminate\Http\Request;
use Inertia\Testing\AssertableInertia as Assert;

// TestCase::setUp() marks the upcoming sync as attempted, so visiting the
// landing here never queues it (nor reaches IGDB).

beforeEach(fn () => $this->travelTo('2026-12-01 12:00:00'));

test('guests get no wishlist data on the landing', function () {
    LibraryEntry::factory()->wishlist()
        ->for(Game::factory()->create(['first_release_date' => '2026-12-10']))
        ->create();

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('welcome')
            ->where('upcomingWishlist', null)
        );
});

test('signed-in users see their upcoming wishlist games, soonest first', function () {
    $viewer = User::factory()->create();
    LibraryEntry::factory()->wishlist()->for($viewer)->for(Game::factory()->create([
        'slug' => 'hollow-crown',
        'name' => 'Hollow Crown',
        'cover_image_id' => 'co9zq4',
        'first_release_date' => '2026-12-04',
    ]))->create();
    LibraryEntry::factory()->wishlist()->for($viewer)->for(Game::factory()->create([
        'slug' => 'out-today',
        'name' => 'Out Today',
        'cover_image_id' => null,
        'first_release_date' => '2026-12-01',
    ]))->create();
    LibraryEntry::factory()->wishlist()
        ->for(Game::factory()->create(['first_release_date' => '2026-12-02']))
        ->create();

    $this->actingAs($viewer)
        ->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('upcomingWishlist', 2)
            ->where('upcomingWishlist.0', [
                'slug' => 'out-today',
                'name' => 'Out Today',
                'cover_image_id' => null,
                'release_date' => '2026-12-01',
                'days_until' => 0,
            ])
            ->where('upcomingWishlist.1', [
                'slug' => 'hollow-crown',
                'name' => 'Hollow Crown',
                'cover_image_id' => 'co9zq4',
                'release_date' => '2026-12-04',
                'days_until' => 3,
            ])
        );
});

test('signed-in users get an empty list when nothing on their wishlist comes out soon', function () {
    $viewer = User::factory()->create();
    LibraryEntry::factory()->wishlist()->for($viewer)
        ->for(Game::factory()->create(['first_release_date' => '2027-06-01']))
        ->create();

    $this->actingAs($viewer)
        ->get(route('home'))
        ->assertInertia(fn (Assert $page) => $page->where('upcomingWishlist', []));
});

test('days until counts calendar days in the users\' timezone', function (string $now, string $releaseDate, int $days) {
    config(['app.user_timezone' => 'Europe/Madrid']);
    $this->travelTo($now);
    $entry = LibraryEntry::factory()->wishlist()
        ->for(Game::factory()->create(['first_release_date' => $releaseDate]))
        ->create();

    $resolved = (new UpcomingWishlistGameResource($entry->load('game')))->resolve(Request::create('/'));

    expect($resolved['days_until'])->toBe($days);
})->with([
    'out today' => ['2026-12-01 12:00:00', '2026-12-01', 0],
    'tomorrow, late in the day' => ['2026-12-01 22:59:00', '2026-12-02', 1],
    // 23:30 UTC is already 2 December in Madrid.
    'past midnight in Madrid' => ['2026-12-01 23:30:00', '2026-12-02', 0],
    'last day of the window' => ['2026-12-01 12:00:00', '2027-03-01', 90],
]);

test('a wishlist game without a release date fails loudly', function () {
    $entry = LibraryEntry::factory()->wishlist()
        ->for(Game::factory()->create(['slug' => 'undated', 'first_release_date' => null]))
        ->create();

    (new UpcomingWishlistGameResource($entry->load('game')))->resolve(Request::create('/'));
})->throws(LogicException::class, 'Upcoming wishlist game [undated] has no release date');

test('days until is never negative when the users\' midnight passes after the list was read', function () {
    config(['app.user_timezone' => 'Europe/Madrid']);
    $this->travelTo('2026-12-01 23:30:00');
    $entry = LibraryEntry::factory()->wishlist()
        ->for(Game::factory()->create(['first_release_date' => '2026-12-01']))
        ->create();

    $resolved = (new UpcomingWishlistGameResource($entry->load('game')))->resolve(Request::create('/'));

    expect($resolved['days_until'])->toBe(0);
});
