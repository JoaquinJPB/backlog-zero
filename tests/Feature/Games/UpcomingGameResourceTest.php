<?php

use App\Domain\Games\Models\Game;
use App\Http\Resources\Games\UpcomingGameResource;
use Illuminate\Http\Request;

test('a game without a release date fails loudly instead of sending an empty date', function () {
    $game = Game::factory()->create(['slug' => 'undated', 'first_release_date' => null]);

    (new UpcomingGameResource($game))->resolve(Request::create('/'));
})->throws(LogicException::class, 'Upcoming game [undated] has no release date');

test('the release date is sent as YYYY-MM-DD', function () {
    $game = Game::factory()->create(['first_release_date' => '2026-12-04']);

    expect((new UpcomingGameResource($game))->resolve(Request::create('/'))['release_date'])->toBe('2026-12-04');
});

test('days until is never negative when the users\' midnight passes after the list was read', function () {
    // Listed as out today on 1 December, resolved once Madrid is already on 2 December.
    config(['app.user_timezone' => 'Europe/Madrid']);
    $this->travelTo('2026-12-01 23:30:00');
    $game = Game::factory()->create(['first_release_date' => '2026-12-01']);

    expect((new UpcomingGameResource($game))->resolve(Request::create('/'))['days_until'])->toBe(0);
});
