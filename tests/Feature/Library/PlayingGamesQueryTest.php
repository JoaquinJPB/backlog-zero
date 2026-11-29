<?php

use App\Domain\Games\Models\Platform;
use App\Domain\Library\Data\UserPlayingGames;
use App\Domain\Library\Enums\GameStatus;
use App\Domain\Library\Models\LibraryEntry;
use App\Domain\Library\Queries\PlayingGamesQuery;
use App\Domain\Users\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

beforeEach(function () {
    $this->travelTo('2026-11-27 12:00:00');
    $this->viewer = User::factory()->create();
});

/**
 * @return list<int>
 */
function playingUserIds(User $viewer, int $userLimit = 30, int $gamesPerUser = 5): array
{
    return array_map(
        fn (UserPlayingGames $group): int => $group->user->id,
        app(PlayingGamesQuery::class)->forEveryone($viewer, $userLimit, $gamesPerUser),
    );
}

function playingAt(User $user, string $updatedAt, array $attributes = []): LibraryEntry
{
    $entry = LibraryEntry::factory()->playing()->for($user)->create($attributes);
    // updated_at is what "activity" means; set it without touching it again.
    DB::table('library_entries')->where('id', $entry->id)->update(['updated_at' => $updatedAt]);

    return $entry->refresh();
}

test('nobody playing anything gives an empty list', function () {
    LibraryEntry::factory()->for($this->viewer)->create(['status' => GameStatus::Backlog]);

    expect(app(PlayingGamesQuery::class)->forEveryone($this->viewer))->toBe([]);
});

test('only playing entries count; backlog, wishlist, finished and abandoned are left out', function () {
    $player = User::factory()->create();
    $playing = LibraryEntry::factory()->playing()->for($player)->create();
    LibraryEntry::factory()->for($player)->create(['status' => GameStatus::Backlog]);
    LibraryEntry::factory()->for($player)->create(['status' => GameStatus::Wishlist]);
    LibraryEntry::factory()->finished()->for($player)->create();
    LibraryEntry::factory()->for($player)->create(['status' => GameStatus::Abandoned]);

    foreach ([GameStatus::Backlog, GameStatus::Wishlist, GameStatus::Abandoned] as $status) {
        LibraryEntry::factory()->for(User::factory()->create())->create(['status' => $status]);
    }
    LibraryEntry::factory()->finished()->for(User::factory()->create())->create();

    $groups = app(PlayingGamesQuery::class)->forEveryone($this->viewer);

    expect($groups)->toHaveCount(1)
        ->and($groups[0]->user->id)->toBe($player->id)
        ->and(array_map(fn (LibraryEntry $entry): int => $entry->id, $groups[0]->entries))->toBe([$playing->id]);
});

test('users without a username are left out', function () {
    LibraryEntry::factory()->playing()->for(User::factory()->withoutUsername()->create())->create();
    $named = User::factory()->create();
    LibraryEntry::factory()->playing()->for($named)->create();

    expect(playingUserIds($this->viewer))->toBe([$named->id]);
});

test('the viewer comes first, then the most recently active, ties by user id', function () {
    $stale = User::factory()->create();
    $recent = User::factory()->create();
    $tieA = User::factory()->create();
    $tieB = User::factory()->create();

    playingAt($stale, '2026-10-01 10:00:00');
    // Activity is the latest updated_at among all playing entries.
    playingAt($recent, '2026-09-01 10:00:00');
    playingAt($recent, '2026-11-26 10:00:00');
    playingAt($tieB, '2026-11-20 10:00:00');
    playingAt($tieA, '2026-11-20 10:00:00');
    // The viewer is the least active and still goes first.
    playingAt($this->viewer, '2026-01-01 10:00:00');

    expect(playingUserIds($this->viewer))
        ->toBe([$this->viewer->id, $recent->id, $tieA->id, $tieB->id, $stale->id]);
});

test('a viewer who plays nothing is simply not in the list', function () {
    $player = User::factory()->create();
    LibraryEntry::factory()->playing()->for($player)->create();

    expect(playingUserIds($this->viewer))->toBe([$player->id]);
});

test('activity counts entries beyond the per-user cap', function () {
    $busy = User::factory()->create();
    $other = User::factory()->create();

    // Kept (started recently) but long untouched...
    playingAt($busy, '2026-01-01 10:00:00', ['started_on' => '2026-11-20']);
    // ...while the entry beyond the cap is the most recent activity of all.
    playingAt($busy, '2026-11-26 10:00:00', ['started_on' => '2026-01-01']);
    playingAt($other, '2026-11-25 10:00:00');

    $groups = app(PlayingGamesQuery::class)->forEveryone($this->viewer, gamesPerUser: 1);

    expect(array_map(fn (UserPlayingGames $group): int => $group->user->id, $groups))->toBe([$busy->id, $other->id])
        ->and($groups[0]->entries)->toHaveCount(1);
});

test('entries per user are capped and ordered like forUser()', function () {
    $player = User::factory()->create();
    $undated = playingAt($player, '2026-11-26 10:00:00', ['started_on' => null]);
    $oldest = playingAt($player, '2026-11-01 10:00:00', ['started_on' => '2026-08-01']);
    $newest = playingAt($player, '2026-11-01 10:00:00', ['started_on' => '2026-11-20']);
    // Same start date: the most recently updated first, then the highest id.
    $sameDayOlderUpdate = playingAt($player, '2026-11-02 10:00:00', ['started_on' => '2026-10-01']);
    $sameDayNewerUpdate = playingAt($player, '2026-11-03 10:00:00', ['started_on' => '2026-10-01']);
    $sameDaySameUpdate = playingAt($player, '2026-11-02 10:00:00', ['started_on' => '2026-10-01']);

    $ids = fn (int $cap): array => array_map(
        fn (LibraryEntry $entry): int => $entry->id,
        app(PlayingGamesQuery::class)->forEveryone($this->viewer, gamesPerUser: $cap)[0]->entries,
    );

    $expected = [$newest->id, $sameDayNewerUpdate->id, $sameDaySameUpdate->id, $sameDayOlderUpdate->id, $oldest->id, $undated->id];

    expect($ids(10))->toBe($expected)
        ->and($ids(10))->toBe(app(PlayingGamesQuery::class)->forUser($player, 10)->modelKeys())
        ->and($ids(3))->toBe(array_slice($expected, 0, 3));
});

test('the number of users is capped', function () {
    $users = User::factory()->count(4)->create();

    foreach ($users as $index => $user) {
        playingAt($user, "2026-11-2{$index} 10:00:00");
    }

    // Most recent activity first: the last created user played last.
    expect(playingUserIds($this->viewer, userLimit: 2))->toBe([$users[3]->id, $users[2]->id]);
});

test('users the viewer may not view are left out before the cap', function () {
    $hidden = User::factory()->create();
    $visible = User::factory()->create();
    playingAt($hidden, '2026-11-26 10:00:00');
    playingAt($visible, '2026-11-20 10:00:00');

    Gate::before(fn (User $viewer, string $ability, array $arguments): ?bool => $ability === 'viewProfile' && $arguments[0]->is($hidden) ? false : null);

    expect(playingUserIds($this->viewer, userLimit: 1))->toBe([$visible->id]);
});

test('games and users are loaded without N+1 queries', function () {
    foreach (User::factory()->count(3)->create() as $user) {
        LibraryEntry::factory()->playing()->count(2)->for($user)->create(['platform_id' => Platform::factory()]);
    }

    DB::enableQueryLog();
    $groups = app(PlayingGamesQuery::class)->forEveryone($this->viewer);

    foreach ($groups as $group) {
        foreach ($group->entries as $entry) {
            $entry->user->username;
            $entry->game->name;
        }
    }

    // Entries, then one eager load each for users and games. The strip
    // never shows platforms, so they aren't loaded.
    expect(DB::getQueryLog())->toHaveCount(3)
        ->and($groups[0]->entries[0]->relationLoaded('platform'))->toBeFalse();
});
