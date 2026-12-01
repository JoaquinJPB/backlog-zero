<?php

use App\Domain\Games\Models\Game;
use App\Domain\Games\Models\Platform;
use App\Domain\Library\Models\LibraryEntry;
use App\Domain\Users\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->user = User::factory()->create();
});

test('guests are sent home', function () {
    $this->get(route('library.index'))->assertRedirect('/');
});

test('the library lists only my entries, most recently updated first', function () {
    $older = LibraryEntry::factory()->finished()->for($this->user)->create(['updated_at' => now()->subDays(2)]);
    $newer = LibraryEntry::factory()->playing()->for($this->user)->create(['updated_at' => now()]);
    LibraryEntry::factory()->create(); // someone else's

    $this->actingAs($this->user)
        ->get(route('library.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('library/index')
            ->where('status', null)
            ->has('entries', 2)
            ->where('entries.0.id', $newer->id)
            ->where('entries.1.id', $older->id)
            ->where('counts', ['all' => 2, 'playing' => 1, 'finished' => 1, 'abandoned' => 0, 'backlog' => 0, 'wishlist' => 0, 'completed' => 0])
        );
});

test('the unfiltered library leaves out the backlog', function () {
    $playing = LibraryEntry::factory()->playing()->for($this->user)->create();
    LibraryEntry::factory()->for($this->user)->create(['status' => 'backlog']);

    $this->actingAs($this->user)
        ->get(route('library.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('entries', 1)
            ->where('entries.0.id', $playing->id)
            ->where('counts.all', 1)
            ->where('counts.backlog', 1)
        );
});

test('the unfiltered library leaves out the wishlist', function () {
    $playing = LibraryEntry::factory()->playing()->for($this->user)->create();
    LibraryEntry::factory()->for($this->user)->wishlist()->create();

    $this->actingAs($this->user)
        ->get(route('library.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('entries', 1)
            ->where('entries.0.id', $playing->id)
            ->where('counts.all', 1)
            ->where('counts.wishlist', 1)
        );
});

test('the completionist tab lists only games at 100%', function () {
    $completed = LibraryEntry::factory()->completed()->for($this->user)->create();
    LibraryEntry::factory()->finished()->for($this->user)->create();
    LibraryEntry::factory()->completed()->create(); // someone else's

    $this->actingAs($this->user)
        ->get(route('library.index', ['completed' => 1]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('status', null)
            ->where('completed', true)
            ->has('entries', 1)
            ->where('entries.0.id', $completed->id)
            ->where('counts.completed', 1)
            ->where('counts.all', 2)
        );
});

test('the completionist filter must be a boolean', function () {
    $this->actingAs($this->user)
        ->get(route('library.index', ['completed' => 'maybe']))
        ->assertSessionHasErrors('completed');
});

test('the backlog tab still lists backlog games', function () {
    $backlog = LibraryEntry::factory()->for($this->user)->create(['status' => 'backlog']);

    $this->actingAs($this->user)
        ->get(route('library.index', ['status' => 'backlog']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('entries', 1)
            ->where('entries.0.id', $backlog->id)
        );
});

test('the wishlist tab lists only wished games', function () {
    $wished = LibraryEntry::factory()->for($this->user)->wishlist()->create();
    LibraryEntry::factory()->playing()->for($this->user)->create();
    LibraryEntry::factory()->for($this->user)->create(['status' => 'backlog']);
    LibraryEntry::factory()->for(User::factory())->wishlist()->create(); // someone else's

    $this->actingAs($this->user)
        ->get(route('library.index', ['status' => 'wishlist']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('status', 'wishlist')
            ->has('entries', 1)
            ->where('entries.0.id', $wished->id)
            ->where('counts.wishlist', 1)
            ->where('counts.all', 1)
        );
});

test('entries include the game summary, platform and dates', function () {
    $game = Game::factory()->create(['name' => 'Hades', 'slug' => 'hades', 'first_release_date' => '2020-09-17']);
    $pc = Platform::factory()->create(['name' => 'PC (Microsoft Windows)', 'abbreviation' => 'PC']);
    $game->platforms()->attach($pc);
    LibraryEntry::factory()->for($this->user)->for($game)->create([
        'status' => 'finished',
        'rating' => 10,
        'platform_id' => $pc->id,
        'started_on' => '2026-01-02',
        'finished_on' => '2026-02-03',
    ]);

    $this->actingAs($this->user)
        ->get(route('library.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('entries.0.status', 'finished')
            ->where('entries.0.rating', 10)
            ->where('entries.0.platform', 'PC (Microsoft Windows)')
            ->where('entries.0.started_on', '2026-01-02')
            ->where('entries.0.finished_on', '2026-02-03')
            ->where('entries.0.game.slug', 'hades')
            ->where('entries.0.game.year', 2020)
            ->where('entries.0.game.platforms', ['PC'])
        );
});

test('the library can be filtered by status', function () {
    LibraryEntry::factory()->for($this->user)->create();
    $finished = LibraryEntry::factory()->finished()->for($this->user)->create();

    $this->actingAs($this->user)
        ->get(route('library.index', ['status' => 'finished']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('status', 'finished')
            ->has('entries', 1)
            ->where('entries.0.id', $finished->id)
            ->where('counts.all', 1)
        );
});

test('unknown status filters are rejected', function () {
    $this->actingAs($this->user)
        ->get(route('library.index', ['status' => 'dropped']))
        ->assertSessionHasErrors('status');
});

test('large libraries are paginated', function () {
    LibraryEntry::factory()->count(50)->playing()->for($this->user)->create();

    $this->actingAs($this->user)
        ->get(route('library.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('entries', 48)
            ->where('pagination.current_page', 1)
            ->where('pagination.last_page', 2)
            ->where('pagination.prev_url', null)
            ->where('pagination.next_url', fn (?string $url) => str_contains((string) $url, 'page=2'))
        );

    $this->actingAs($this->user)
        ->get(route('library.index', ['page' => 2]))
        ->assertInertia(fn (Assert $page) => $page->has('entries', 2));
});

test('guests cannot see someone else\'s library', function () {
    $this->get(route('library.show', $this->user->username))->assertRedirect('/');
});

test('an unknown username has no library', function () {
    $this->actingAs(User::factory()->create())
        ->get('/u/nobody/library')
        ->assertNotFound();
});

test("someone else's library shows that user's entries, not the viewer's", function () {
    $visitor = User::factory()->create();
    $mine = LibraryEntry::factory()->finished()->for($this->user)->create();
    LibraryEntry::factory()->playing()->for($visitor)->create();

    $this->actingAs($visitor)
        ->get(route('library.show', $this->user->username))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('library/index')
            ->where('owner', [
                'name' => $this->user->name,
                'username' => $this->user->username,
                'avatar_url' => $this->user->avatar_url,
            ])
            ->has('entries', 1)
            ->where('entries.0.id', $mine->id)
            ->where('counts', ['all' => 1, 'playing' => 0, 'finished' => 1, 'abandoned' => 0, 'backlog' => 0, 'wishlist' => 0, 'completed' => 0])
        );
});

test('the status filter works on someone else\'s library', function () {
    LibraryEntry::factory()->playing()->for($this->user)->create();
    LibraryEntry::factory()->for($this->user)->create();

    $this->actingAs(User::factory()->create())
        ->get(route('library.show', [$this->user->username, 'status' => 'playing']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('status', 'playing')->has('entries', 1));
});

test('the own library route reports the signed-in user as the owner', function () {
    $this->actingAs($this->user)
        ->get(route('library.index'))
        ->assertInertia(fn (Assert $page) => $page->where('owner.username', $this->user->username));
});

/**
 * Ids of the library page's entries, in the order they are listed.
 *
 * @return list<int>
 */
function librarySortedIds(User $user, array $query): array
{
    $ids = [];

    test()->actingAs($user)
        ->get(route('library.index', $query))
        ->assertOk()
        ->assertInertia(function (Assert $page) use (&$ids) {
            $ids = array_column($page->toArray()['props']['entries'], 'id');
        });

    return $ids;
}

test('the library is sorted by recent activity by default', function () {
    $this->actingAs($this->user)
        ->get(route('library.index'))
        ->assertInertia(fn (Assert $page) => $page->where('sort', 'recent'));
});

test('the library can be sorted by finish date, undated games last', function () {
    $early = LibraryEntry::factory()->finished('2026-01-10')->for($this->user)->create(['started_on' => '2026-01-01']);
    $late = LibraryEntry::factory()->finished('2026-06-10')->for($this->user)->create(['started_on' => '2026-06-01']);
    $playing = LibraryEntry::factory()->playing()->for($this->user)->create();

    expect(librarySortedIds($this->user, ['sort' => 'finished-desc']))->toBe([$late->id, $early->id, $playing->id])
        ->and(librarySortedIds($this->user, ['sort' => 'finished-asc']))->toBe([$early->id, $late->id, $playing->id]);
});

test('the library can be sorted by start date, undated games last', function () {
    $early = LibraryEntry::factory()->playing()->for($this->user)->create(['started_on' => '2025-03-01']);
    $late = LibraryEntry::factory()->playing()->for($this->user)->create(['started_on' => '2026-03-01']);
    $undated = LibraryEntry::factory()->for($this->user)->create(['status' => 'abandoned']);

    expect(librarySortedIds($this->user, ['sort' => 'started-desc']))->toBe([$late->id, $early->id, $undated->id])
        ->and(librarySortedIds($this->user, ['sort' => 'started-asc']))->toBe([$early->id, $late->id, $undated->id]);
});

test('the library can be sorted by rating, unrated games last', function () {
    $low = LibraryEntry::factory()->finished()->rated(4)->for($this->user)->create();
    $high = LibraryEntry::factory()->finished()->rated(10)->for($this->user)->create();
    $unrated = LibraryEntry::factory()->finished()->for($this->user)->create();

    expect(librarySortedIds($this->user, ['sort' => 'rating-desc']))->toBe([$high->id, $low->id, $unrated->id])
        ->and(librarySortedIds($this->user, ['sort' => 'rating-asc']))->toBe([$low->id, $high->id, $unrated->id]);
});

test('the library can be sorted by title, ignoring case', function () {
    $zelda = LibraryEntry::factory()->finished()->for($this->user)
        ->for(Game::factory()->create(['name' => 'Zelda']))->create();
    $hades = LibraryEntry::factory()->finished()->for($this->user)
        ->for(Game::factory()->create(['name' => 'hades']))->create();
    $celeste = LibraryEntry::factory()->finished()->for($this->user)
        ->for(Game::factory()->create(['name' => 'Celeste']))->create();

    expect(librarySortedIds($this->user, ['sort' => 'title-asc']))->toBe([$celeste->id, $hades->id, $zelda->id])
        ->and(librarySortedIds($this->user, ['sort' => 'title-desc']))->toBe([$zelda->id, $hades->id, $celeste->id]);
});

test('the library can be sorted by release date, unreleased games last', function () {
    $old = LibraryEntry::factory()->finished()->for($this->user)
        ->for(Game::factory()->create(['first_release_date' => '1986-02-21']))->create();
    $new = LibraryEntry::factory()->finished()->for($this->user)
        ->for(Game::factory()->create(['first_release_date' => '2020-09-17']))->create();
    $undated = LibraryEntry::factory()->finished()->for($this->user)
        ->for(Game::factory()->create(['first_release_date' => null]))->create();

    expect(librarySortedIds($this->user, ['sort' => 'release-desc']))->toBe([$new->id, $old->id, $undated->id])
        ->and(librarySortedIds($this->user, ['sort' => 'release-asc']))->toBe([$old->id, $new->id, $undated->id]);
});

test('the library can be sorted by date added', function () {
    $first = LibraryEntry::factory()->finished()->for($this->user)->create(['created_at' => now()->subYear(), 'updated_at' => now()]);
    $second = LibraryEntry::factory()->finished()->for($this->user)->create(['created_at' => now()->subDay(), 'updated_at' => now()->subWeek()]);

    expect(librarySortedIds($this->user, ['sort' => 'added']))->toBe([$second->id, $first->id]);
});

test('sorting keeps the status and completionist filters', function () {
    $completed = LibraryEntry::factory()->completed()->rated(6)->for($this->user)->create();
    LibraryEntry::factory()->finished()->rated(10)->for($this->user)->create();
    $alsoCompleted = LibraryEntry::factory()->completed()->rated(9)->for($this->user)->create();

    expect(librarySortedIds($this->user, ['completed' => 1, 'sort' => 'rating-desc']))->toBe([$alsoCompleted->id, $completed->id]);

    $this->actingAs($this->user)
        ->get(route('library.index', ['completed' => 1, 'sort' => 'title-asc']))
        ->assertInertia(fn (Assert $page) => $page->where('sort', 'title-asc')->has('entries', 2));
});

test('unknown sort orders are rejected', function () {
    $this->actingAs($this->user)
        ->get(route('library.index', ['sort' => 'random']))
        ->assertSessionHasErrors('sort');
});

test('the library can be filtered by exact rating', function () {
    $eight = LibraryEntry::factory()->finished()->rated(8)->for($this->user)->create();
    LibraryEntry::factory()->finished()->rated(7)->for($this->user)->create();
    LibraryEntry::factory()->finished()->for($this->user)->create(); // unrated
    LibraryEntry::factory()->finished()->rated(8)->create(); // someone else's

    $this->actingAs($this->user)
        ->get(route('library.index', ['rating' => 8]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('rating', 8)
            ->where('status', null)
            ->has('entries', 1)
            ->where('entries.0.id', $eight->id)
        );
});

test('without a rating filter the rating prop is null', function () {
    $this->actingAs($this->user)
        ->get(route('library.index'))
        ->assertInertia(fn (Assert $page) => $page->where('rating', null));
});

test('the rating filter works on someone else\'s library', function () {
    $mine = LibraryEntry::factory()->finished()->rated(9)->for($this->user)->create();
    LibraryEntry::factory()->finished()->rated(5)->for($this->user)->create();
    $visitor = User::factory()->create();
    LibraryEntry::factory()->finished()->rated(9)->for($visitor)->create();

    $this->actingAs($visitor)
        ->get(route('library.show', [$this->user->username, 'rating' => 9]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('rating', 9)
            ->where('owner.username', $this->user->username)
            ->has('entries', 1)
            ->where('entries.0.id', $mine->id)
        );
});

test('invalid rating filters are rejected', function (mixed $rating) {
    $this->actingAs($this->user)
        ->get(route('library.index', ['rating' => $rating]))
        ->assertSessionHasErrors('rating');
})->with([0, 11, -3, 'abc', '7.5']);

test('the rating filter combines with the status tab', function () {
    $playing = LibraryEntry::factory()->playing()->rated(6)->for($this->user)->create();
    LibraryEntry::factory()->finished()->rated(6)->for($this->user)->create();
    LibraryEntry::factory()->playing()->rated(4)->for($this->user)->create();

    $this->actingAs($this->user)
        ->get(route('library.index', ['status' => 'playing', 'rating' => 6]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('status', 'playing')
            ->where('rating', 6)
            ->has('entries', 1)
            ->where('entries.0.id', $playing->id)
        );
});

test('the tab counts follow the rating filter', function () {
    LibraryEntry::factory()->playing()->rated(6)->for($this->user)->create();
    LibraryEntry::factory()->completed()->rated(6)->for($this->user)->create();
    LibraryEntry::factory()->completed()->rated(9)->for($this->user)->create();
    LibraryEntry::factory()->for($this->user)->create(); // backlog
    LibraryEntry::factory()->for($this->user)->wishlist()->create();

    $this->actingAs($this->user)
        ->get(route('library.index', ['rating' => 6]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('counts', ['all' => 2, 'playing' => 1, 'finished' => 1, 'abandoned' => 0, 'backlog' => 0, 'wishlist' => 0, 'completed' => 1])
        );
});

test('the rating filter combines with the completionist tab and the sort', function () {
    $older = LibraryEntry::factory()->completed()->rated(10)->for($this->user)->create(['created_at' => now()->subYear()]);
    $newer = LibraryEntry::factory()->completed()->rated(10)->for($this->user)->create(['created_at' => now()->subDay()]);
    LibraryEntry::factory()->finished()->rated(10)->for($this->user)->create(); // not at 100%
    LibraryEntry::factory()->completed()->rated(8)->for($this->user)->create();

    expect(librarySortedIds($this->user, ['completed' => 1, 'rating' => 10, 'sort' => 'added']))
        ->toBe([$newer->id, $older->id]);

    $this->actingAs($this->user)
        ->get(route('library.index', ['completed' => 1, 'rating' => 10, 'sort' => 'added']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('completed', true)
            ->where('rating', 10)
            ->where('sort', 'added')
        );
});

test('pagination keeps the rating filter', function () {
    LibraryEntry::factory()->count(50)->playing()->rated(7)->for($this->user)->create();
    LibraryEntry::factory()->count(3)->playing()->rated(3)->for($this->user)->create();

    $this->actingAs($this->user)
        ->get(route('library.index', ['rating' => 7]))
        ->assertInertia(fn (Assert $page) => $page
            ->has('entries', 48)
            ->where('pagination.last_page', 2)
            ->where('pagination.next_url', fn (?string $url) => str_contains((string) $url, 'rating=7') && str_contains((string) $url, 'page=2'))
        );

    $this->actingAs($this->user)
        ->get(route('library.index', ['rating' => 7, 'page' => 2]))
        ->assertInertia(fn (Assert $page) => $page
            ->has('entries', 2)
            ->where('pagination.prev_url', fn (?string $url) => str_contains((string) $url, 'rating=7'))
        );
});
