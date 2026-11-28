<?php

use App\Domain\Games\Models\Platform;
use App\Domain\Library\Models\LibraryEntry;
use App\Domain\Users\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->travelTo('2026-11-27 12:00:00');
    $this->user = User::factory()->create(['name' => 'Ada Lovelace', 'username' => 'ada']);
});

test('guests are sent home', function () {
    $this->get(route('profile.show', 'ada'))->assertRedirect('/');
});

test('any signed-in user can see someone else\'s profile', function () {
    LibraryEntry::factory()->for($this->user)->create([
        'status' => 'finished', 'rating' => 8, 'finished_on' => '2026-05-01',
    ]);

    $this->actingAs(User::factory()->create(['username' => 'bob']))
        ->get(route('profile.show', 'ada'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('profile/show')
            ->where('profile.username', 'ada')
            ->where('stats.counts.finished', 1)
            ->has('games', 1)
        );
});

test('unknown usernames are a 404', function () {
    $this->actingAs($this->user)
        ->get('/u/nobody')
        ->assertNotFound();
});

test('the owner sees their profile with stats and played games', function () {
    LibraryEntry::factory()->for($this->user)->create([
        'status' => 'finished', 'rating' => 8, 'finished_on' => '2026-05-01',
    ]);
    LibraryEntry::factory()->for($this->user)->create(['status' => 'backlog']);

    $this->actingAs($this->user)
        ->get(route('profile.show', 'ada'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('profile/show')
            ->where('profile', ['name' => 'Ada Lovelace', 'username' => 'ada', 'avatar_url' => null])
            ->where('stats.counts', [
                'library' => 2,
                'finished' => 1,
                'finished_this_year' => 1,
                'playing' => 0,
                'backlog' => 1,
                'abandoned' => 0,
                'completed' => 0,
            ])
            ->where('stats.current_year', 2026)
            ->where('stats.average_rating', 8)
            ->where('stats.rating_histogram', [0, 0, 0, 0, 0, 0, 0, 1, 0, 0])
            ->where('stats.finished_per_year', [['year' => 2026, 'count' => 1]])
            ->where('stats.top_platforms', [])
            ->where('stats.top_genres', [])
            ->has('games', 1)
            ->where('games.0.status', 'finished')
            ->has('games.0.game')
            ->where('pagination.current_page', 1)
        );
});

test('the header links to the profile through the shared username', function () {
    $this->actingAs($this->user)
        ->get(route('profile.show', 'ada'))
        ->assertInertia(fn (Assert $page) => $page->where('auth.user.username', 'ada'));
});

test('the profile counts the games finished to 100%', function () {
    LibraryEntry::factory()->completed()->for($this->user)->create();
    LibraryEntry::factory()->completed()->for($this->user)->create();
    LibraryEntry::factory()->finished()->for($this->user)->create();
    // Backlog entries can't be at 100%, and someone else's don't count.
    LibraryEntry::factory()->completed()->create();

    $this->actingAs($this->user)
        ->get(route('profile.show', 'ada'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('stats.counts.completed', 2)
            ->where('filters.completed', false)
            ->has('games', 3)
        );
});

test('completed=1 narrows the grid to the games at 100%', function () {
    $completed = LibraryEntry::factory()->completed()->for($this->user)->create();
    LibraryEntry::factory()->finished()->for($this->user)->create();

    $this->actingAs($this->user)
        ->get(route('profile.show', ['ada', 'completed' => 1]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('filters.completed', true)
            // The count stays whole: it is what the link offers to filter by.
            ->where('stats.counts.completed', 1)
            ->has('games', 1)
            ->where('games.0.id', $completed->id)
        );
});

test('the filter works on someone else\'s profile too', function () {
    LibraryEntry::factory()->completed()->for($this->user)->create();
    LibraryEntry::factory()->playing()->for($this->user)->create();

    $this->actingAs(User::factory()->create(['username' => 'bob']))
        ->get(route('profile.show', ['ada', 'completed' => 1]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->has('games', 1));
});

test('the 100% games are grouped by platform, most first, unplatformed last', function () {
    $pc = Platform::factory()->create(['name' => 'PC (Microsoft Windows)']);
    $ps5 = Platform::factory()->create(['name' => 'PlayStation 5']);

    LibraryEntry::factory()->count(3)->completed()->for($this->user)->create(['platform_id' => $pc->id]);
    LibraryEntry::factory()->completed()->for($this->user)->create(['platform_id' => $ps5->id]);
    LibraryEntry::factory()->completed()->for($this->user)->create(['platform_id' => null]);
    // Finished but not at 100%, so it stays out of the ring.
    LibraryEntry::factory()->finished()->for($this->user)->create(['platform_id' => $pc->id]);

    $this->actingAs($this->user)
        ->get(route('profile.show', 'ada'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('stats.counts.completed', 5)
            ->where('stats.completed_platforms', [
                ['id' => $pc->id, 'name' => 'PC (Microsoft Windows)', 'count' => 3],
                ['id' => $ps5->id, 'name' => 'PlayStation 5', 'count' => 1],
                ['id' => null, 'name' => null, 'count' => 1],
            ])
        );
});

test('a profile with nothing at 100% has no platforms to show', function () {
    LibraryEntry::factory()->finished()->for($this->user)->create();

    $this->actingAs($this->user)
        ->get(route('profile.show', 'ada'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('stats.counts.completed', 0)
            ->where('stats.completed_platforms', [])
        );
});
