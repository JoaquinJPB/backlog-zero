<?php

use App\Domain\Favorites\Actions\SetFavoriteGamesAction;
use App\Domain\Favorites\Data\FavoriteGamesData;
use App\Domain\Favorites\Models\FavoriteGame;
use App\Domain\Favorites\Queries\FavoriteGamesQuery;
use App\Domain\Games\Models\Game;
use App\Domain\Users\Models\User;
use App\Http\Requests\Settings\UpdateFavoriteGamesRequest;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->user = User::factory()->create(['username' => 'ada']);
});

/**
 * @return list<string>
 */
function favoriteSlugs(User $user): array
{
    return app(FavoriteGamesQuery::class)->for($user)->pluck('slug')->all();
}

// --- Domain ---------------------------------------------------------------

test('favourites keep the given order', function () {
    [$a, $b, $c] = Game::factory()->count(3)->create();

    app(SetFavoriteGamesAction::class)->execute($this->user, new FavoriteGamesData([$c->id, $a->id, $b->id]));

    expect(favoriteSlugs($this->user))->toBe([$c->slug, $a->slug, $b->slug])
        ->and(FavoriteGame::query()->orderBy('position')->pluck('position')->all())->toBe([1, 2, 3]);
});

test('saving replaces the previous favourites', function () {
    [$a, $b] = Game::factory()->count(2)->create();
    $action = app(SetFavoriteGamesAction::class);

    $action->execute($this->user, new FavoriteGamesData([$a->id, $b->id]));
    $action->execute($this->user, new FavoriteGamesData([$b->id]));

    expect(favoriteSlugs($this->user))->toBe([$b->slug]);
});

test('an empty list clears the favourites', function () {
    $game = Game::factory()->create();
    $action = app(SetFavoriteGamesAction::class);

    $action->execute($this->user, new FavoriteGamesData([$game->id]));
    $action->execute($this->user, new FavoriteGamesData([]));

    expect(favoriteSlugs($this->user))->toBe([]);
});

test('saving only touches the given user\'s favourites', function () {
    $other = User::factory()->create();
    [$a, $b] = Game::factory()->count(2)->create();
    $action = app(SetFavoriteGamesAction::class);

    $action->execute($other, new FavoriteGamesData([$a->id]));
    $action->execute($this->user, new FavoriteGamesData([$b->id]));

    expect(favoriteSlugs($other))->toBe([$a->slug]);
});

test('the data object rejects more than five games', function () {
    new FavoriteGamesData([1, 2, 3, 4, 5, 6]);
})->throws(InvalidArgumentException::class);

test('the data object rejects repeated games', function () {
    new FavoriteGamesData([1, 1]);
})->throws(InvalidArgumentException::class);

test('the database rejects a sixth slot', function () {
    $game = Game::factory()->create();

    DB::table('favorite_games')->insert([
        'user_id' => $this->user->id, 'game_id' => $game->id, 'position' => 6,
    ]);
})->throws(QueryException::class);

// --- Settings ---------------------------------------------------------------

test('guests cannot change or search favourites', function () {
    $this->put(route('settings.favorites.update'), ['games' => []])->assertRedirect('/');
    $this->get(route('settings.favorites.search', ['q' => 'zelda']))->assertRedirect('/');
});

test('the settings page lists the favourites and the limits', function () {
    $game = Game::factory()->create(['slug' => 'hades', 'name' => 'Hades']);
    app(SetFavoriteGamesAction::class)->execute($this->user, new FavoriteGamesData([$game->id]));

    $this->actingAs($this->user)
        ->get(route('settings.profile'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('settings/profile')
            ->has('favorites', 1)
            ->where('favorites.0.slug', 'hades')
            ->where('rules.favorites_max', 5)
            ->where('rules.search_min', 2)
            ->where('rules.search_max', 100)
        );
});

test('users save their favourites as ordered slugs', function () {
    Game::factory()->create(['slug' => 'hades']);
    Game::factory()->create(['slug' => 'celeste']);

    $this->actingAs($this->user)
        ->put(route('settings.favorites.update'), ['games' => ['celeste', 'hades']])
        ->assertRedirect(route('settings.profile'))
        ->assertInertiaFlash('success', __('ui.favorites.saved'));

    expect(favoriteSlugs($this->user))->toBe(['celeste', 'hades']);
});

test('an empty list is accepted', function () {
    $game = Game::factory()->create();
    app(SetFavoriteGamesAction::class)->execute($this->user, new FavoriteGamesData([$game->id]));

    $this->actingAs($this->user)
        ->put(route('settings.favorites.update'), ['games' => []])
        ->assertSessionHasNoErrors();

    expect(favoriteSlugs($this->user))->toBe([]);
});

test('more than five favourites are rejected', function () {
    $slugs = Game::factory()->count(6)->create()->pluck('slug')->all();

    $this->actingAs($this->user)
        ->put(route('settings.favorites.update'), ['games' => $slugs])
        ->assertSessionHasErrors(['games' => 'Puedes tener como máximo 5 juegos favoritos.']);

    expect(favoriteSlugs($this->user))->toBe([]);
});

test('an oversized list stops at the limit without checking every slug', function () {
    $slugs = array_map(fn (int $i): string => "missing-{$i}", range(1, 50));

    DB::enableQueryLog();

    $this->actingAs($this->user)
        ->put(route('settings.favorites.update'), ['games' => $slugs])
        ->assertSessionHasErrors('games')
        ->assertSessionDoesntHaveErrors('games.0');

    $existsQueries = array_filter(
        DB::getQueryLog(),
        fn (array $query): bool => str_contains($query['query'], '"games"') && str_contains($query['query'], 'count'),
    );

    expect($existsQueries)->toBe([]);
});

test('repeated and unknown games are rejected', function () {
    Game::factory()->create(['slug' => 'hades']);

    $this->actingAs($this->user)
        ->put(route('settings.favorites.update'), ['games' => ['hades', 'hades']])
        ->assertSessionHasErrors(['games.0' => 'Ese juego ya está en tus favoritos.']);

    $this->actingAs($this->user)
        ->put(route('settings.favorites.update'), ['games' => ['no-such-game']])
        ->assertSessionHasErrors(['games.0' => 'Ese juego no existe.']);
});

test('a game renamed between validation and saving is a validation error', function () {
    Game::factory()->create(['slug' => 'hades']);

    // Simulates a refresh renaming the slug right after the exists check.
    $request = UpdateFavoriteGamesRequest::create('/settings/favorites', 'PUT', ['games' => ['hades']]);
    $request->setContainer(app())->setRedirector(app('redirect'))->setUserResolver(fn () => $this->user);
    $request->validateResolved();
    Game::query()->where('slug', 'hades')->update(['slug' => 'hades-2018']);

    expect(fn () => $request->favorites())->toThrow(ValidationException::class);
});

test('a field named games elsewhere keeps the default attribute name', function () {
    $validator = Validator::make(['games' => 'x'], ['games' => 'array']);

    expect($validator->errors()->first('games'))->not->toContain('favoritos');
});

test('the games field is required', function () {
    $this->actingAs($this->user)
        ->put(route('settings.favorites.update'), [])
        ->assertSessionHasErrors('games');
});

test('saving only ever changes your own favourites', function () {
    $friend = User::factory()->create(['username' => 'bob']);
    $game = Game::factory()->create(['slug' => 'hades']);
    app(SetFavoriteGamesAction::class)->execute($friend, new FavoriteGamesData([$game->id]));

    // Extra fields can't point the request at someone else.
    $this->actingAs($this->user)
        ->put(route('settings.favorites.update'), ['games' => [], 'user_id' => $friend->id, 'username' => 'bob'])
        ->assertSessionHasNoErrors();

    expect(favoriteSlugs($friend))->toBe(['hades']);
});

test('the picker search returns JSON results', function () {
    Http::fake([
        'id.twitch.tv/*' => Http::response(igdbFixture('token')),
        'api.igdb.com/v4/games' => Http::response(igdbFixture('games-search')),
    ]);

    $this->actingAs($this->user)
        ->getJson(route('settings.favorites.search', ['q' => 'witcher 3']))
        ->assertOk()
        ->assertJsonPath('failed', false)
        ->assertJsonCount(4, 'results')
        ->assertJsonPath('results.0.slug', 'the-witcher-3-wild-hunt');
});

test('the picker search reports an outage without failing', function () {
    Exceptions::fake();
    Http::fake([
        'id.twitch.tv/*' => Http::response(igdbFixture('token')),
        'api.igdb.com/v4/games' => Http::response('error', 500),
    ]);

    $this->actingAs($this->user)
        ->getJson(route('settings.favorites.search', ['q' => 'witcher']))
        ->assertOk()
        ->assertExactJson(['results' => [], 'failed' => true]);
});

test('short picker queries do not call IGDB', function () {
    Http::fake();

    $this->actingAs($this->user)
        ->getJson(route('settings.favorites.search', ['q' => 'w']))
        ->assertExactJson(['results' => [], 'failed' => false]);

    Http::assertNothingSent();
});

// --- Profile ----------------------------------------------------------------

test('a friend sees the favourites in order', function () {
    [$a, $b] = Game::factory()->count(2)->create();
    app(SetFavoriteGamesAction::class)->execute($this->user, new FavoriteGamesData([$b->id, $a->id]));

    $this->actingAs(User::factory()->create(['username' => 'bob']))
        ->get(route('profile.show', 'ada'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('favorites', 2)
            ->where('favorites.0.slug', $b->slug)
            ->where('favorites.1.slug', $a->slug)
        );
});

test('owner and friends get the same empty favourites', function () {
    foreach ([$this->user, User::factory()->create(['username' => 'bob'])] as $viewer) {
        $this->actingAs($viewer)
            ->get(route('profile.show', 'ada'))
            ->assertInertia(fn (Assert $page) => $page->where('favorites', []));
    }
});
