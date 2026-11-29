<?php

use App\Domain\Games\Models\Game;
use App\Domain\Library\Models\LibraryEntry;
use App\Domain\Users\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

// TestCase::setUp() marks the upcoming sync as attempted, so visiting the
// landing here never queues it (nor reaches IGDB).

test('guests get no playing data on the landing', function () {
    LibraryEntry::factory()->playing()->create();

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('welcome')
            ->where('playingNow', null)
        );
});

test('signed-in users see everyone playing, themselves first', function () {
    $this->travelTo('2026-11-27 12:00:00');
    $viewer = User::factory()->create(['name' => 'Ana', 'username' => 'ana', 'avatar_url' => 'https://example.test/ana.png']);
    $friend = User::factory()->create(['name' => 'Luis', 'username' => 'luis']);

    $game = Game::factory()->create(['slug' => 'hollow-knight', 'name' => 'Hollow Knight', 'cover_image_id' => 'co93cr']);
    LibraryEntry::factory()->playing()->for($viewer)->for($game)->create();

    $this->travel(1)->hours();
    LibraryEntry::factory()->playing()->for($friend)->create();
    LibraryEntry::factory()->finished()->for($friend)->create();

    $this->actingAs($viewer)
        ->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('playingNow', 2)
            ->where('playingNow.0', [
                'user' => [
                    'id' => $viewer->id,
                    'username' => 'ana',
                    'name' => 'Ana',
                    'avatar_url' => 'https://example.test/ana.png',
                ],
                'games' => [[
                    'slug' => 'hollow-knight',
                    'name' => 'Hollow Knight',
                    'cover_image_id' => 'co93cr',
                ]],
            ])
            ->where('playingNow.1.user.username', 'luis')
            ->has('playingNow.1.games', 1)
        );
});

test('signed-in users get an empty list when nobody is playing', function () {
    $viewer = User::factory()->create();
    LibraryEntry::factory()->finished()->for($viewer)->create();

    $this->actingAs($viewer)
        ->get(route('home'))
        ->assertInertia(fn (Assert $page) => $page->where('playingNow', []));
});

test('the landing caps the strip at 30 users and 5 games each', function () {
    $viewer = User::factory()->create();
    LibraryEntry::factory()->playing()->count(6)->for($viewer)->create();
    LibraryEntry::factory()->playing()->count(30)->create();

    $this->actingAs($viewer)
        ->get(route('home'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('playingNow', 30)
            ->where('playingNow.0.user.id', $viewer->id)
            ->has('playingNow.0.games', 5)
        );
});
