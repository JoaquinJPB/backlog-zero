<?php

use App\Domain\Games\Models\Game;
use App\Domain\Library\Models\LibraryEntry;
use App\Domain\Users\Models\User;
use App\Http\Requests\Library\ShowLibraryRequest;
use Database\Factories\LibraryEntryFactory;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->user = User::factory()->create();
});

/**
 * A library entry for a game with this exact name (slug derived like IGDB's).
 */
function entryForTitle(User $user, string $name, ?LibraryEntryFactory $factory = null): LibraryEntry
{
    $game = Game::factory()->create(['name' => $name, 'slug' => Str::slug($name)]);

    return ($factory ?? LibraryEntry::factory()->playing())->for($user)->for($game)->create();
}

/**
 * @param  array<string, mixed>  $query
 * @return list<int>
 */
function searchedIds(User $viewer, string $routeName, array $query, array $routeParams = []): array
{
    $ids = [];

    test()->actingAs($viewer)
        ->get(route($routeName, [...$routeParams, ...$query]))
        ->assertOk()
        ->assertInertia(function (Assert $page) use (&$ids) {
            $ids = array_column($page->toArray()['props']['entries'], 'id');
        });

    return $ids;
}

test('the library can be searched by title, case-insensitively', function () {
    $re4 = entryForTitle($this->user, 'Resident Evil 4');
    entryForTitle($this->user, 'Hollow Knight');

    $this->actingAs($this->user)
        ->get(route('library.index', ['q' => 'RESIDENT']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('q', 'RESIDENT')
            ->has('entries', 1)
            ->where('entries.0.id', $re4->id)
        );
});

test('without a search the q prop is null', function () {
    $this->actingAs($this->user)
        ->get(route('library.index'))
        ->assertInertia(fn (Assert $page) => $page->where('q', null));
});

test('the search is trimmed', function () {
    $re4 = entryForTitle($this->user, 'Resident Evil 4');
    entryForTitle($this->user, 'Hollow Knight');

    $this->actingAs($this->user)
        ->get(route('library.index', ['q' => '  resident  ']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('q', 'resident')
            ->has('entries', 1)
            ->where('entries.0.id', $re4->id)
        );
});

test('several words are matched as one phrase', function () {
    $re4 = entryForTitle($this->user, 'Resident Evil 4');
    $village = entryForTitle($this->user, 'Resident Evil Village');
    entryForTitle($this->user, 'The Evil Within');
    entryForTitle($this->user, 'Evil Resident Tycoon');

    expect(searchedIds($this->user, 'library.index', ['q' => 'resident evil', 'sort' => 'title']))
        ->toBe([$re4->id, $village->id]);
});

test('the search ignores accents through the game slug', function () {
    $pokemon = entryForTitle($this->user, 'Pokémon X');
    entryForTitle($this->user, 'Hollow Knight');

    expect(searchedIds($this->user, 'library.index', ['q' => 'pokemon']))->toBe([$pokemon->id]);
});

test('an accented search still finds the accented name', function () {
    $pokemon = entryForTitle($this->user, 'Pokémon X');

    expect(searchedIds($this->user, 'library.index', ['q' => 'Pokémon']))->toBe([$pokemon->id]);
});

test('LIKE wildcards in the search are literal', function (string $search, array $expected) {
    $entries = [
        'percent' => entryForTitle($this->user, '100% Orange Juice'),
        'underscore' => entryForTitle($this->user, 'Snake_Pass'),
        // Decoys: each one matches some term below only if "%" or "_" act as wildcards.
        'halo' => entryForTitle($this->user, 'Halo 2009 Online'), // "0% O" unescaped = "0…O"
        'hollow' => entryForTitle($this->user, 'Hollow Knight'), // "h_llow" unescaped
        'keep' => entryForTitle($this->user, 'Keep Talking and Nobody Explodes'), // "e_p" unescaped matches "eep"
    ];

    // Guard: the slug branch can't explain the result, so only the escaping decides it.
    $slug = Str::slug($search);
    foreach (['halo', 'hollow', 'keep'] as $decoy) {
        expect($slug === '' || ! str_contains($entries[$decoy]->game->slug, $slug))->toBeTrue();
    }

    expect(searchedIds($this->user, 'library.index', ['q' => $search]))
        ->toEqualCanonicalizing(array_map(fn (string $key) => $entries[$key]->id, $expected));
})->with([
    'percent alone' => ['%', ['percent']],
    'underscore alone' => ['_', ['underscore']],
    'percent inside' => ['0% O', ['percent']],
    'underscore inside' => ['e_P', ['underscore']],
    'underscore with no literal match' => ['h_llow', []],
    'backslash' => ['\\', []],
]);

test('the slug widens the search past punctuation in the name', function (string $search, string $title) {
    $match = entryForTitle($this->user, $title);
    entryForTitle($this->user, 'Resident Evil 2');
    entryForTitle($this->user, 'Hollow Knight');

    // The name alone would not match: the hit comes from the slug.
    expect(str_contains(mb_strtolower($title), mb_strtolower($search)))->toBeFalse()
        ->and(searchedIds($this->user, 'library.index', ['q' => $search]))->toBe([$match->id]);
})->with([
    'colon in the name' => ['resident evil 7 biohazard', 'Resident Evil 7: Biohazard'],
    'colon in the search' => ['resident evil: village', 'Resident Evil Village'],
    'hyphen in the search' => ['resident-evil 4', 'Resident Evil 4'],
]);

test('a partial last word finds the title', function () {
    $village = entryForTitle($this->user, 'Resident Evil Village');
    entryForTitle($this->user, 'Resident Evil 4');
    entryForTitle($this->user, 'Hollow Knight');

    expect(searchedIds($this->user, 'library.index', ['q' => 'resident evil v']))->toBe([$village->id]);
});

test('an empty or whitespace search does not filter', function (string $search) {
    entryForTitle($this->user, 'Resident Evil 4');
    entryForTitle($this->user, 'Hollow Knight');

    $this->actingAs($this->user)
        ->get(route('library.index', ['q' => $search]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('q', null)
            ->has('entries', 2)
            ->where('counts.all', 2)
        );
})->with(['empty' => '', 'spaces' => '   ']);

test('a search longer than the limit is rejected', function () {
    $this->actingAs($this->user)
        ->get(route('library.index', ['q' => str_repeat('a', ShowLibraryRequest::SEARCH_MAX_LENGTH + 1)]))
        ->assertSessionHasErrors(['q' => 'El campo búsqueda no puede tener más de 100 caracteres.']);
});

test('a search at the limit is accepted', function () {
    $this->actingAs($this->user)
        ->get(route('library.index', ['q' => str_repeat('a', ShowLibraryRequest::SEARCH_MAX_LENGTH)]))
        ->assertOk();
});

test('a non-string search is rejected', function () {
    $this->actingAs($this->user)
        ->get(route('library.index', ['q' => ['resident']]))
        ->assertSessionHasErrors('q');
});

test("someone else's library can be searched", function () {
    $theirs = entryForTitle($this->user, 'Resident Evil 4');
    entryForTitle($this->user, 'Hollow Knight');
    $visitor = User::factory()->create();
    entryForTitle($visitor, 'Resident Evil Village');

    $this->actingAs($visitor)
        ->get(route('library.show', [$this->user->username, 'q' => 'resident']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('owner.username', $this->user->username)
            ->where('q', 'resident')
            ->has('entries', 1)
            ->where('entries.0.id', $theirs->id)
            ->where('counts.all', 1)
        );
});

test('the search combines with the status tab', function () {
    $playing = entryForTitle($this->user, 'Resident Evil 4');
    entryForTitle($this->user, 'Resident Evil Village', LibraryEntry::factory()->finished());
    entryForTitle($this->user, 'Hollow Knight');

    expect(searchedIds($this->user, 'library.index', ['status' => 'playing', 'q' => 'resident']))
        ->toBe([$playing->id]);
});

test('the search combines with the rating, the completionist tab and the sort', function () {
    $older = entryForTitle($this->user, 'Resident Evil 2', LibraryEntry::factory()->completed()->rated(9)->state(['created_at' => now()->subYear()]));
    $newer = entryForTitle($this->user, 'Resident Evil Village', LibraryEntry::factory()->completed()->rated(9)->state(['created_at' => now()->subDay()]));
    entryForTitle($this->user, 'Resident Evil 4', LibraryEntry::factory()->finished()->rated(9)); // not at 100%
    entryForTitle($this->user, 'Resident Evil 7: Biohazard', LibraryEntry::factory()->completed()->rated(7)); // other rating
    entryForTitle($this->user, 'Hollow Knight', LibraryEntry::factory()->completed()->rated(9)); // other title

    expect(searchedIds($this->user, 'library.index', ['q' => 'resident evil', 'completed' => 1, 'rating' => 9, 'sort' => 'added']))
        ->toBe([$newer->id, $older->id]);

    $this->actingAs($this->user)
        ->get(route('library.index', ['q' => 'resident evil', 'completed' => 1, 'rating' => 9, 'sort' => 'added']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('q', 'resident evil')
            ->where('completed', true)
            ->where('rating', 9)
            ->where('sort', 'added')
            ->where('dir', 'desc')
        );
});

test('the search works with sorts that join the games table', function () {
    $re2 = entryForTitle($this->user, 'Resident Evil 2');
    $village = entryForTitle($this->user, 'Resident Evil Village');
    entryForTitle($this->user, 'Hollow Knight');

    expect(searchedIds($this->user, 'library.index', ['q' => 'resident', 'sort' => 'title', 'dir' => 'desc']))
        ->toBe([$village->id, $re2->id])
        ->and(searchedIds($this->user, 'library.index', ['q' => 'resident', 'sort' => 'title']))
        ->toBe([$re2->id, $village->id]);
});

test('the tab counts follow the search', function () {
    entryForTitle($this->user, 'Resident Evil 4');
    entryForTitle($this->user, 'Resident Evil Village', LibraryEntry::factory()->completed());
    entryForTitle($this->user, 'Resident Evil 2', LibraryEntry::factory()); // backlog
    entryForTitle($this->user, 'Resident Evil Requiem', LibraryEntry::factory()->wishlist());
    entryForTitle($this->user, 'Hollow Knight', LibraryEntry::factory()->completed());
    entryForTitle($this->user, 'Silksong', LibraryEntry::factory()->wishlist());

    $this->actingAs($this->user)
        ->get(route('library.index', ['q' => 'resident evil']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('counts', ['all' => 2, 'playing' => 1, 'finished' => 1, 'abandoned' => 0, 'backlog' => 1, 'wishlist' => 1, 'completed' => 1])
        );
});

test('the tab counts follow the search and the rating together', function () {
    entryForTitle($this->user, 'Resident Evil 4', LibraryEntry::factory()->completed()->rated(8));
    entryForTitle($this->user, 'Resident Evil Village', LibraryEntry::factory()->playing()->rated(6));
    entryForTitle($this->user, 'Hollow Knight', LibraryEntry::factory()->completed()->rated(8));

    $this->actingAs($this->user)
        ->get(route('library.index', ['q' => 'resident', 'rating' => 8]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('counts', ['all' => 1, 'playing' => 0, 'finished' => 1, 'abandoned' => 0, 'backlog' => 0, 'wishlist' => 0, 'completed' => 1])
        );
});

test('pagination keeps the search', function () {
    $games = Game::factory()->count(50)->sequence(fn ($sequence) => [
        'name' => "Resident Evil Clone {$sequence->index}",
        'slug' => "resident-evil-clone-{$sequence->index}",
    ])->create();
    $games->each(fn (Game $game) => LibraryEntry::factory()->playing()->for($this->user)->for($game)->create());
    entryForTitle($this->user, 'Hollow Knight');

    $this->actingAs($this->user)
        ->get(route('library.index', ['q' => 'resident evil']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('entries', 48)
            ->where('pagination.last_page', 2)
            ->where('pagination.next_url', fn (?string $url) => str_contains((string) $url, 'q=resident') && str_contains((string) $url, 'page=2'))
        );

    $this->actingAs($this->user)
        ->get(route('library.index', ['q' => 'resident evil', 'page' => 2]))
        ->assertInertia(fn (Assert $page) => $page
            ->has('entries', 2)
            ->where('pagination.prev_url', fn (?string $url) => str_contains((string) $url, 'q=resident'))
        );
});
