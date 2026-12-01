<?php

use App\Domain\Library\Models\LibraryEntry;
use App\Domain\Users\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

/*
 * The profile's histogram bars link to /u/{username}/library?rating=N, so
 * each bar must count exactly what that page lists in the "Todos" tab.
 */
test('each histogram bar counts what the rating-filtered library lists', function () {
    $owner = User::factory()->create(['username' => 'ada']);
    $viewer = User::factory()->create(['username' => 'bob']);

    LibraryEntry::factory()->playing()->rated(8)->for($owner)->create();
    LibraryEntry::factory()->finished()->rated(8)->for($owner)->create();
    LibraryEntry::factory()->completed()->rated(10)->for($owner)->create();
    LibraryEntry::factory()->for($owner)->create(['status' => 'abandoned', 'rating' => 2]);
    LibraryEntry::factory()->finished()->rated(1)->for($owner)->create();
    LibraryEntry::factory()->finished()->for($owner)->create(); // played, unrated
    LibraryEntry::factory()->for($owner)->create(); // backlog, never rated
    LibraryEntry::factory()->for($owner)->wishlist()->create(); // wishlist, never rated
    LibraryEntry::factory()->finished()->rated(8)->for($viewer)->create(); // the viewer's own

    $histogram = [];

    $this->actingAs($viewer)
        ->get(route('profile.show', 'ada'))
        ->assertOk()
        ->assertInertia(function (Assert $page) use (&$histogram) {
            $histogram = $page->toArray()['props']['stats']['rating_histogram'];
        });

    expect($histogram)->toHaveCount(10)
        ->and($histogram)->toBe([1, 1, 0, 0, 0, 0, 0, 2, 0, 1]);

    foreach ($histogram as $index => $count) {
        $this->actingAs($viewer)
            ->get(route('library.show', ['ada', 'rating' => $index + 1]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('status', null)
                ->has('entries', $count)
                ->where('counts.all', $count)
            );
    }
});
