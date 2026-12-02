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

test('the library is sorted by recent activity, newest first, by default', function () {
    $this->actingAs($this->user)
        ->get(route('library.index'))
        ->assertInertia(fn (Assert $page) => $page->where('sort', 'recent')->where('dir', 'desc'));
});

test('each sort exposes its default direction', function () {
    $this->actingAs($this->user)
        ->get(route('library.index'))
        ->assertInertia(fn (Assert $page) => $page->where('sortDefaults', [
            'recent' => 'desc',
            'added' => 'desc',
            'started' => 'desc',
            'finished' => 'desc',
            'rating' => 'desc',
            'title' => 'asc',
            'release' => 'desc',
        ]));
});

test('without a direction each sort uses its natural one', function (string $sort, string $dir) {
    $this->actingAs($this->user)
        ->get(route('library.index', ['sort' => $sort]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('sort', $sort)->where('dir', $dir));
})->with([
    ['recent', 'desc'],
    ['added', 'desc'],
    ['started', 'desc'],
    ['finished', 'desc'],
    ['rating', 'desc'],
    ['title', 'asc'],
    ['release', 'desc'],
]);

test('an explicit direction is passed back to the page', function () {
    $this->actingAs($this->user)
        ->get(route('library.index', ['sort' => 'title', 'dir' => 'desc']))
        ->assertInertia(fn (Assert $page) => $page->where('sort', 'title')->where('dir', 'desc'));
});

test('a direction without a sort applies to recent activity', function () {
    $old = LibraryEntry::factory()->finished()->for($this->user)->create(['updated_at' => now()->subWeek()]);
    $new = LibraryEntry::factory()->finished()->for($this->user)->create(['updated_at' => now()]);

    expect(librarySortedIds($this->user, ['dir' => 'asc']))->toBe([$old->id, $new->id]);
});

test('the library can be sorted by recent activity in both directions', function () {
    $middle = LibraryEntry::factory()->finished()->for($this->user)->create(['updated_at' => now()->subDay()]);
    $newest = LibraryEntry::factory()->finished()->for($this->user)->create(['updated_at' => now()]);
    $oldest = LibraryEntry::factory()->finished()->for($this->user)->create(['updated_at' => now()->subWeek()]);

    expect(librarySortedIds($this->user, ['sort' => 'recent']))->toBe([$newest->id, $middle->id, $oldest->id])
        ->and(librarySortedIds($this->user, ['sort' => 'recent', 'dir' => 'desc']))->toBe([$newest->id, $middle->id, $oldest->id])
        ->and(librarySortedIds($this->user, ['sort' => 'recent', 'dir' => 'asc']))->toBe([$oldest->id, $middle->id, $newest->id]);
});

test('the library can be sorted by date added in both directions', function () {
    $first = LibraryEntry::factory()->finished()->for($this->user)->create(['created_at' => now()->subYear(), 'updated_at' => now()]);
    $second = LibraryEntry::factory()->finished()->for($this->user)->create(['created_at' => now()->subDay(), 'updated_at' => now()->subWeek()]);

    expect(librarySortedIds($this->user, ['sort' => 'added']))->toBe([$second->id, $first->id])
        ->and(librarySortedIds($this->user, ['sort' => 'added', 'dir' => 'asc']))->toBe([$first->id, $second->id]);
});

test('the library can be sorted by finish date both ways, undated games last', function () {
    $early = LibraryEntry::factory()->finished('2026-01-10')->for($this->user)->create(['started_on' => '2026-01-01']);
    $late = LibraryEntry::factory()->finished('2026-06-10')->for($this->user)->create(['started_on' => '2026-06-01']);
    $playing = LibraryEntry::factory()->playing()->for($this->user)->create();

    expect(librarySortedIds($this->user, ['sort' => 'finished']))->toBe([$late->id, $early->id, $playing->id])
        ->and(librarySortedIds($this->user, ['sort' => 'finished', 'dir' => 'asc']))->toBe([$early->id, $late->id, $playing->id]);
});

test('the library can be sorted by start date both ways, undated games last', function () {
    $early = LibraryEntry::factory()->playing()->for($this->user)->create(['started_on' => '2025-03-01']);
    $late = LibraryEntry::factory()->playing()->for($this->user)->create(['started_on' => '2026-03-01']);
    $undated = LibraryEntry::factory()->for($this->user)->create(['status' => 'abandoned']);

    expect(librarySortedIds($this->user, ['sort' => 'started']))->toBe([$late->id, $early->id, $undated->id])
        ->and(librarySortedIds($this->user, ['sort' => 'started', 'dir' => 'asc']))->toBe([$early->id, $late->id, $undated->id]);
});

test('the library can be sorted by rating both ways, unrated games last', function () {
    $low = LibraryEntry::factory()->finished()->rated(4)->for($this->user)->create();
    $high = LibraryEntry::factory()->finished()->rated(10)->for($this->user)->create();
    $unrated = LibraryEntry::factory()->finished()->for($this->user)->create();

    expect(librarySortedIds($this->user, ['sort' => 'rating']))->toBe([$high->id, $low->id, $unrated->id])
        ->and(librarySortedIds($this->user, ['sort' => 'rating', 'dir' => 'asc']))->toBe([$low->id, $high->id, $unrated->id]);
});

test('the library can be sorted by title both ways, ignoring case', function () {
    $zelda = LibraryEntry::factory()->finished()->for($this->user)
        ->for(Game::factory()->create(['name' => 'Zelda']))->create();
    $hades = LibraryEntry::factory()->finished()->for($this->user)
        ->for(Game::factory()->create(['name' => 'hades']))->create();
    $celeste = LibraryEntry::factory()->finished()->for($this->user)
        ->for(Game::factory()->create(['name' => 'Celeste']))->create();

    expect(librarySortedIds($this->user, ['sort' => 'title']))->toBe([$celeste->id, $hades->id, $zelda->id])
        ->and(librarySortedIds($this->user, ['sort' => 'title', 'dir' => 'desc']))->toBe([$zelda->id, $hades->id, $celeste->id]);
});

test('the library can be sorted by release date both ways, unreleased games last', function () {
    $old = LibraryEntry::factory()->finished()->for($this->user)
        ->for(Game::factory()->create(['first_release_date' => '1986-02-21']))->create();
    $new = LibraryEntry::factory()->finished()->for($this->user)
        ->for(Game::factory()->create(['first_release_date' => '2020-09-17']))->create();
    $undated = LibraryEntry::factory()->finished()->for($this->user)
        ->for(Game::factory()->create(['first_release_date' => null]))->create();

    expect(librarySortedIds($this->user, ['sort' => 'release']))->toBe([$new->id, $old->id, $undated->id])
        ->and(librarySortedIds($this->user, ['sort' => 'release', 'dir' => 'asc']))->toBe([$old->id, $new->id, $undated->id]);
});

test('ties fall back to the most recently touched entry in both directions', function () {
    $older = LibraryEntry::factory()->finished()->rated(8)->for($this->user)->create(['updated_at' => now()->subWeek()]);
    $newer = LibraryEntry::factory()->finished()->rated(8)->for($this->user)->create(['updated_at' => now()]);

    expect(librarySortedIds($this->user, ['sort' => 'rating', 'dir' => 'desc']))->toBe([$newer->id, $older->id])
        ->and(librarySortedIds($this->user, ['sort' => 'rating', 'dir' => 'asc']))->toBe([$newer->id, $older->id]);
});

test('sorting keeps the status and completionist filters', function () {
    $completed = LibraryEntry::factory()->completed()->rated(6)->for($this->user)->create();
    LibraryEntry::factory()->finished()->rated(10)->for($this->user)->create();
    $alsoCompleted = LibraryEntry::factory()->completed()->rated(9)->for($this->user)->create();

    expect(librarySortedIds($this->user, ['completed' => 1, 'sort' => 'rating']))->toBe([$alsoCompleted->id, $completed->id])
        ->and(librarySortedIds($this->user, ['completed' => 1, 'sort' => 'rating', 'dir' => 'asc']))->toBe([$completed->id, $alsoCompleted->id]);

    $this->actingAs($this->user)
        ->get(route('library.index', ['completed' => 1, 'sort' => 'title', 'dir' => 'desc']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('completed', true)
            ->where('sort', 'title')
            ->where('dir', 'desc')
            ->has('entries', 2)
        );
});

test('sorting keeps the status tab and the rating filter', function () {
    $early = LibraryEntry::factory()->playing()->rated(7)->for($this->user)->create(['started_on' => '2025-01-01']);
    $late = LibraryEntry::factory()->playing()->rated(7)->for($this->user)->create(['started_on' => '2026-01-01']);
    LibraryEntry::factory()->playing()->rated(5)->for($this->user)->create(['started_on' => '2025-06-01']);
    LibraryEntry::factory()->finished()->rated(7)->for($this->user)->create(['started_on' => '2025-06-01']);

    expect(librarySortedIds($this->user, ['status' => 'playing', 'rating' => 7, 'sort' => 'started', 'dir' => 'asc']))
        ->toBe([$early->id, $late->id])
        ->and(librarySortedIds($this->user, ['status' => 'playing', 'rating' => 7, 'sort' => 'started', 'dir' => 'desc']))
        ->toBe([$late->id, $early->id]);
});

test('pagination keeps the sort and the direction', function () {
    LibraryEntry::factory()->count(50)->playing()->for($this->user)->create();

    $this->actingAs($this->user)
        ->get(route('library.index', ['sort' => 'title', 'dir' => 'desc']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('entries', 48)
            ->where('pagination.next_url', fn (?string $url) => str_contains((string) $url, 'sort=title')
                && str_contains((string) $url, 'dir=desc')
                && str_contains((string) $url, 'page=2'))
        );

    $this->actingAs($this->user)
        ->get(route('library.index', ['sort' => 'title', 'dir' => 'desc', 'page' => 2]))
        ->assertInertia(fn (Assert $page) => $page
            ->has('entries', 2)
            ->where('sort', 'title')
            ->where('dir', 'desc')
            ->where('pagination.prev_url', fn (?string $url) => str_contains((string) $url, 'sort=title') && str_contains((string) $url, 'dir=desc'))
        );
});

test('both directions page through every entry exactly once', function (string $dir) {
    // Same rating everywhere: the order rests entirely on the tiebreak.
    $ids = LibraryEntry::factory()->count(50)->finished()->rated(8)->for($this->user)
        ->create(['updated_at' => now()])->pluck('id')->sort()->values()->all();

    $seen = [
        ...librarySortedIds($this->user, ['sort' => 'rating', 'dir' => $dir]),
        ...librarySortedIds($this->user, ['sort' => 'rating', 'dir' => $dir, 'page' => 2]),
    ];
    sort($seen);

    expect($seen)->toBe($ids);
})->with(['asc', 'desc']);

test('unknown sort orders are rejected', function (string $sort) {
    $this->actingAs($this->user)
        ->get(route('library.index', ['sort' => $sort]))
        ->assertSessionHasErrors('sort');
})->with(['random', 'title-desc', 'title-asc', 'rating-desc', 'started-asc']);

test('unknown sort directions are rejected', function (string $dir) {
    $this->actingAs($this->user)
        ->get(route('library.index', ['sort' => 'title', 'dir' => $dir]))
        ->assertSessionHasErrors('dir');
})->with(['up', 'DESC', 'ascending']);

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
