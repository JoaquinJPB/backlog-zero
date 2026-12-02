<?php

use App\Domain\Games\Models\Game;
use App\Domain\Games\Models\Platform;
use App\Domain\Library\Enums\GameStatus;
use App\Domain\Library\Models\LibraryEntry;
use App\Domain\Library\Queries\GamePlayersQuery;
use App\Domain\Users\Models\User;
use App\Http\Resources\Library\GamePlayerResource;
use App\Http\Resources\Library\GamePlayersResource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->game = Game::factory()->create();
    $this->viewer = User::factory()->create();
});

/**
 * @param  array<string, mixed>  $attributes
 */
function gamePlayerEntry(User $user, Game $game, GameStatus $status, array $attributes = []): LibraryEntry
{
    return LibraryEntry::factory()->for($user)->for($game)->create([
        'status' => $status,
        'finished_on' => $status->allowsFinishDate() ? '2026-11-20' : null,
        ...$attributes,
    ]);
}

/**
 * @return list<string|null>
 */
function gamePlayerUsernames(User $viewer, Game $game): array
{
    return array_map(
        fn (LibraryEntry $entry): ?string => $entry->user->username,
        app(GamePlayersQuery::class)->forGame($viewer, $game)->entries,
    );
}

test('guests get no players data on the game page', function () {
    gamePlayerEntry(User::factory()->create(), $this->game, GameStatus::Finished, ['rating' => 8]);

    $this->get(route('games.show', $this->game))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('games/show')
            ->where('players', null)
        );
});

test('signed-in users see who played the game, themselves included', function () {
    $viewer = User::factory()->create(['name' => 'Ana', 'username' => 'ana', 'avatar_url' => 'https://example.test/ana.png']);
    $friend = User::factory()->create(['name' => 'Luis', 'username' => 'luis', 'avatar_url' => null]);
    $platform = Platform::factory()->create(['name' => 'Nintendo Switch']);

    gamePlayerEntry($viewer, $this->game, GameStatus::Playing, [
        'rating' => 7,
        'platform_id' => $platform,
        'started_on' => '2026-11-01',
    ]);
    gamePlayerEntry($friend, $this->game, GameStatus::Finished, [
        'rating' => 10,
        'completed' => true,
        'started_on' => '2026-10-01',
        'finished_on' => '2026-11-15',
    ]);

    $this->actingAs($viewer)
        ->get(route('games.show', $this->game))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('players.summary', [
                'average_rating' => 8.5,
                'rated_count' => 2,
                'backlog_count' => 0,
                'wishlist_count' => 0,
            ])
            ->has('players.entries', 2)
            ->where('players.entries.0', [
                'user' => [
                    'id' => $viewer->id,
                    'username' => 'ana',
                    'name' => 'Ana',
                    'avatar_url' => 'https://example.test/ana.png',
                ],
                'status' => 'playing',
                'rating' => 7,
                'completed' => false,
                'platform' => 'Nintendo Switch',
                'started_on' => '2026-11-01',
                'finished_on' => null,
            ])
            ->where('players.entries.1', [
                'user' => [
                    'id' => $friend->id,
                    'username' => 'luis',
                    'name' => 'Luis',
                    'avatar_url' => null,
                ],
                'status' => 'finished',
                'rating' => 10,
                'completed' => true,
                'platform' => null,
                'started_on' => '2026-10-01',
                'finished_on' => '2026-11-15',
            ])
        );
});

test('signed-in users get an empty list and summary when nobody has the game', function () {
    $this->actingAs($this->viewer)
        ->get(route('games.show', $this->game))
        ->assertInertia(fn (Assert $page) => $page->where('players', [
            'summary' => [
                'average_rating' => null,
                'rated_count' => 0,
                'backlog_count' => 0,
                'wishlist_count' => 0,
            ],
            'entries' => [],
        ]));
});

test('backlog and wishlist entries are counted in the summary but not listed', function () {
    gamePlayerEntry(User::factory()->create(['username' => 'player']), $this->game, GameStatus::Finished);
    gamePlayerEntry(User::factory()->create(), $this->game, GameStatus::Backlog);
    gamePlayerEntry(User::factory()->create(), $this->game, GameStatus::Backlog);
    gamePlayerEntry($this->viewer, $this->game, GameStatus::Wishlist);

    $players = app(GamePlayersQuery::class)->forGame($this->viewer, $this->game);

    expect(gamePlayerUsernames($this->viewer, $this->game))->toBe(['player'])
        ->and($players->backlogCount)->toBe(2)
        ->and($players->wishlistCount)->toBe(1);
});

test('the average leaves out abandoned and unrated entries and keeps one decimal', function () {
    gamePlayerEntry(User::factory()->create(), $this->game, GameStatus::Finished, ['rating' => 9]);
    gamePlayerEntry(User::factory()->create(), $this->game, GameStatus::Finished, ['rating' => 8]);
    gamePlayerEntry(User::factory()->create(), $this->game, GameStatus::Playing, ['rating' => 8]);
    gamePlayerEntry(User::factory()->create(), $this->game, GameStatus::Finished, ['rating' => null]);
    gamePlayerEntry(User::factory()->create(), $this->game, GameStatus::Abandoned, ['rating' => 2]);

    $players = app(GamePlayersQuery::class)->forGame($this->viewer, $this->game);

    // (9 + 8 + 8) / 3 = 8.333…; the abandoned 2 would drag it to 6.75.
    expect($players->averageRating)->toBe(8.3)
        ->and($players->ratedCount)->toBe(3)
        ->and($players->entries)->toHaveCount(5);
});

test('only abandoned ratings leave the average empty', function () {
    gamePlayerEntry(User::factory()->create(), $this->game, GameStatus::Abandoned, ['rating' => 6]);

    $players = app(GamePlayersQuery::class)->forGame($this->viewer, $this->game);

    expect($players->averageRating)->toBeNull()
        ->and($players->ratedCount)->toBe(0)
        ->and($players->entries)->toHaveCount(1);
});

test('viewer first, then finished, playing and abandoned, each by rating, activity and id', function () {
    $player = fn (string $username): User => User::factory()->create(['username' => $username]);

    gamePlayerEntry($player('abandoned'), $this->game, GameStatus::Abandoned, ['rating' => 10]);
    gamePlayerEntry($player('playing-unrated'), $this->game, GameStatus::Playing, ['rating' => null]);
    gamePlayerEntry($player('playing-5'), $this->game, GameStatus::Playing, ['rating' => 5]);
    $tieA = gamePlayerEntry($player('finished-8-a'), $this->game, GameStatus::Finished, ['rating' => 8]);
    $tieB = gamePlayerEntry($player('finished-8-b'), $this->game, GameStatus::Finished, ['rating' => 8]);
    $recent = gamePlayerEntry($player('finished-8-recent'), $this->game, GameStatus::Finished, ['rating' => 8]);
    gamePlayerEntry($player('finished-unrated'), $this->game, GameStatus::Finished, ['rating' => null]);
    gamePlayerEntry($player('finished-9'), $this->game, GameStatus::Finished, ['rating' => 9]);
    $viewer = $player('viewer');
    gamePlayerEntry($viewer, $this->game, GameStatus::Abandoned, ['rating' => null]);

    // Same rating and updated_at for A and B: id breaks the tie.
    LibraryEntry::query()->whereKey([$tieA->id, $tieB->id])->update(['updated_at' => '2026-11-25 10:00:00']);
    LibraryEntry::query()->whereKey($recent->id)->update(['updated_at' => '2026-11-26 10:00:00']);

    expect(gamePlayerUsernames($viewer, $this->game))->toBe([
        'viewer',
        'finished-9',
        'finished-8-recent',
        'finished-8-b',
        'finished-8-a',
        'finished-unrated',
        'playing-5',
        'playing-unrated',
        'abandoned',
    ]);
});

test('users the viewer may not view are left out of the list and the summary', function () {
    $hidden = User::factory()->create(['username' => 'hidden']);
    $hiddenWisher = User::factory()->create();
    gamePlayerEntry($hidden, $this->game, GameStatus::Finished, ['rating' => 2]);
    gamePlayerEntry($hiddenWisher, $this->game, GameStatus::Wishlist);
    gamePlayerEntry(User::factory()->create(['username' => 'visible']), $this->game, GameStatus::Finished, ['rating' => 9]);

    Gate::before(fn (User $viewer, string $ability, array $arguments): ?bool => $ability === 'viewProfile' && ($arguments[0]->is($hidden) || $arguments[0]->is($hiddenWisher)) ? false : null);

    $players = app(GamePlayersQuery::class)->forGame($this->viewer, $this->game);

    expect(gamePlayerUsernames($this->viewer, $this->game))->toBe(['visible'])
        ->and($players->averageRating)->toBe(9.0)
        ->and($players->ratedCount)->toBe(1)
        ->and($players->wishlistCount)->toBe(0);
});

test('users without a username are left out of the list and the summary', function () {
    $nameless = User::factory()->withoutUsername()->create();
    gamePlayerEntry($nameless, $this->game, GameStatus::Finished, ['rating' => 4]);
    gamePlayerEntry(User::factory()->withoutUsername()->create(), $this->game, GameStatus::Backlog);

    $players = app(GamePlayersQuery::class)->forGame($this->viewer, $this->game);

    expect($players->entries)->toBeEmpty()
        ->and($players->ratedCount)->toBe(0)
        ->and($players->backlogCount)->toBe(0);
});

test('entries of other games are not included', function () {
    $other = Game::factory()->create();
    gamePlayerEntry($this->viewer, $other, GameStatus::Finished, ['rating' => 3]);
    gamePlayerEntry(User::factory()->create(), $other, GameStatus::Wishlist);

    $players = app(GamePlayersQuery::class)->forGame($this->viewer, $this->game);

    expect($players->entries)->toBeEmpty()
        ->and($players->ratedCount)->toBe(0)
        ->and($players->wishlistCount)->toBe(0);
});

test('users and platforms are loaded without N+1 queries', function () {
    foreach (User::factory()->count(4)->create() as $user) {
        gamePlayerEntry($user, $this->game, GameStatus::Finished, ['rating' => 7, 'platform_id' => Platform::factory()]);
    }
    gamePlayerEntry(User::factory()->create(), $this->game, GameStatus::Backlog);

    DB::enableQueryLog();
    $players = app(GamePlayersQuery::class)->forGame($this->viewer, $this->game);
    (new GamePlayersResource($players))->resolve(Request::create('/'));

    // Entries, then one eager load each for users and platforms.
    expect($players->entries)->toHaveCount(4)
        ->and(DB::getQueryLog())->toHaveCount(3);
});

test('an unplayed entry fails loudly in the resource', function () {
    $entry = gamePlayerEntry($this->viewer, $this->game, GameStatus::Backlog);

    (new GamePlayerResource($entry->load(['user', 'platform'])))->resolve(Request::create('/'));
})->throws(LogicException::class, 'only played games');
