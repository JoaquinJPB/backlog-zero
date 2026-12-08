<?php

use App\Domain\Games\Contracts\GameCatalog;
use App\Domain\Games\Exceptions\CatalogUnavailable;
use App\Domain\Games\Igdb\IgdbGameCatalog;
use Carbon\CarbonImmutable;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;

/**
 * The first matching fake wins, so each test fakes the games response itself.
 *
 * @param  array<mixed>  $games
 */
function fakeIgdbGames(array $games): void
{
    Http::fake([
        'id.twitch.tv/*' => Http::response(igdbFixture('token')),
        'api.igdb.com/v4/games' => Http::response($games),
    ]);
}

test('the container resolves the IGDB implementation', function () {
    expect(app(GameCatalog::class))->toBeInstanceOf(IgdbGameCatalog::class);
});

test('search sends a sanitized Apicalypse query and maps the results', function () {
    fakeIgdbGames(igdbFixture('games-search'));

    $games = app(GameCatalog::class)->search("  The \"Witcher\";\n 3\\ ");

    expect($games)->toHaveCount(4)
        ->and($games[0]->name)->toBe('The Witcher 3: Wild Hunt');

    Http::assertSent(fn (Request $request) => str_starts_with($request->body(), 'search "The Witcher 3"; fields name,slug,')
        && str_ends_with($request->body(), 'where version_parent = null; limit 20;'));
});

test('a blank search does not hit the API', function () {
    fakeIgdbGames([]);

    expect(app(GameCatalog::class)->search(' "; '))->toBe([]);

    Http::assertNothingSent();
});

test('find queries by id and returns the game', function () {
    fakeIgdbGames(igdbFixture('game-find'));

    $game = app(GameCatalog::class)->find(1942);

    expect($game?->igdbId)->toBe(1942)
        ->and($game?->summary)->toStartWith('The Witcher 3: Wild Hunt is an open-world');
    Http::assertSent(fn (Request $request) => str_contains($request->body(), 'where id = 1942; limit 1;'));
});

test('find returns null when IGDB has no such game', function () {
    fakeIgdbGames([]);

    expect(app(GameCatalog::class)->find(123))->toBeNull();
});

test('search also matches by name, so titles made of common words are found', function () {
    // IGDB's full-text search drops very common words: "we were here" finds nothing.
    Http::fake([
        'id.twitch.tv/*' => Http::response(igdbFixture('token')),
        'api.igdb.com/v4/games' => Http::sequence()
            ->push([])
            ->push([
                ['id' => 11, 'name' => 'We Were Here Too', 'slug' => 'we-were-here-too', 'game_type' => 0],
                ['id' => 10, 'name' => 'We Were Here', 'slug' => 'we-were-here', 'game_type' => 0],
            ]),
    ]);

    $games = app(GameCatalog::class)->search('We Were Here');

    expect(array_map(fn ($game) => $game->name, $games))->toBe(['We Were Here', 'We Were Here Too']);
    Http::assertSent(fn (Request $request) => str_contains($request->body(), 'where name ~ *"We Were Here"* & version_parent = null;'));
});

test('search results are ranked: the main game before its skins and bundles', function () {
    Http::fake([
        'id.twitch.tv/*' => Http::response(igdbFixture('token')),
        'api.igdb.com/v4/games' => Http::sequence()
            ->push([
                ['id' => 1, 'name' => 'Prince of Persia: The Lost Crown - Dark Prince Skin', 'slug' => 'skin', 'game_type' => 13],
                ['id' => 2, 'name' => 'Prince of Persia: The Lost Crown', 'slug' => 'lost-crown', 'game_type' => 0],
            ])
            ->push([
                ['id' => 2, 'name' => 'Prince of Persia: The Lost Crown', 'slug' => 'lost-crown', 'game_type' => 0],
            ]),
    ]);

    $games = app(GameCatalog::class)->search('Prince of Persia The Lost Crown');

    expect(array_map(fn ($game) => $game->igdbId, $games))->toBe([2, 1]);
});

test('upcoming sends one query for the release window, most hyped first', function () {
    fakeIgdbGames(igdbFixture('games-upcoming'));

    $games = app(GameCatalog::class)->upcoming(
        CarbonImmutable::parse('2026-12-01'),
        CarbonImmutable::parse('2026-12-31'),
        50,
    );

    expect($games)->toHaveCount(5)
        ->and(array_map(fn ($game) => $game->hypes, $games))->toBe([140, 63, 52, 36, 16])
        ->and($games[0]->name)->toBe('Silver Palace');

    // 2026-12-01 00:00Z .. 2027-01-01 00:00Z (exclusive), so all of the 31st is included.
    Http::assertSentCount(2); // token + games
    Http::assertSent(fn (Request $request) => $request->url() === 'https://api.igdb.com/v4/games'
        && str_starts_with($request->body(), 'fields name,slug,')
        && str_contains($request->body(), ',hypes,')
        && str_ends_with($request->body(), 'where first_release_date >= 1796083200 & first_release_date < 1798761600'
            .' & version_parent = null & game_type = (0,4,8,9); sort hypes desc; limit 50;'));
});

test('upcoming builds the window from UTC calendar days whatever the timezone', function () {
    fakeIgdbGames([]);

    app(GameCatalog::class)->upcoming(
        CarbonImmutable::parse('2026-12-01 23:30', 'Europe/Madrid'),
        CarbonImmutable::parse('2026-12-31 00:15', 'America/New_York'),
    );

    Http::assertSent(fn (Request $request) => str_contains(
        $request->body(),
        'where first_release_date >= 1796083200 & first_release_date < 1798761600 ',
    ));
});

test('upcoming keeps the limit between 1 and 100', function (int $limit, int $sent) {
    fakeIgdbGames([]);

    app(GameCatalog::class)->upcoming(CarbonImmutable::parse('2026-12-01'), CarbonImmutable::parse('2026-12-31'), $limit);

    Http::assertSent(fn (Request $request) => str_ends_with($request->body(), "sort hypes desc; limit {$sent};"));
})->with([
    'zero' => [0, 1],
    'negative' => [-10, 1],
    'one' => [1, 1],
    'within range' => [15, 15],
    'maximum' => [100, 100],
    'above maximum' => [500, 100],
]);

test('upcoming with a single day asks for that whole day', function () {
    fakeIgdbGames([]);

    app(GameCatalog::class)->upcoming(CarbonImmutable::parse('2026-12-04'), CarbonImmutable::parse('2026-12-04'));

    // 2026-12-04 00:00Z .. 2026-12-05 00:00Z.
    Http::assertSent(fn (Request $request) => str_contains(
        $request->body(),
        'first_release_date >= 1796342400 & first_release_date < 1796428800 ',
    ));
});

test('upcoming with the end before the start does not hit the API', function () {
    fakeIgdbGames([]);

    $games = app(GameCatalog::class)->upcoming(CarbonImmutable::parse('2026-12-31'), CarbonImmutable::parse('2026-12-01'));

    expect($games)->toBe([]);
    Http::assertNothingSent();
});

test('upcoming turns IGDB failures into CatalogUnavailable', function () {
    Http::fake([
        'id.twitch.tv/*' => Http::response(igdbFixture('token')),
        'api.igdb.com/v4/games' => Http::response('error', 503),
    ]);

    app(GameCatalog::class)->upcoming(CarbonImmutable::parse('2026-12-01'), CarbonImmutable::parse('2026-12-31'));
})->throws(CatalogUnavailable::class);

test('findMany asks for every id in one request', function () {
    fakeIgdbGames(igdbFixture('game-find'));

    $games = app(GameCatalog::class)->findMany([1942, 7, 1942]);

    expect($games)->toHaveCount(1)
        ->and($games[0]->igdbId)->toBe(1942);
    Http::assertSent(fn (Request $request) => str_contains($request->body(), 'where id = (1942,7); limit 500;'));
});

test('findMany splits more than 500 ids into several requests', function () {
    fakeIgdbGames([]);

    app(GameCatalog::class)->findMany(range(1, 501));

    Http::assertSentCount(3); // token + two games queries
    Http::assertSent(fn (Request $request) => str_contains($request->body(), 'where id = (501); limit 500;'));
});

test('findMany without ids does not hit the API', function () {
    fakeIgdbGames([]);

    expect(app(GameCatalog::class)->findMany([]))->toBe([]);

    Http::assertNothingSent();
});

test('findByNames ORs exact name matches, escaped, without editions', function () {
    fakeIgdbGames([]);

    app(GameCatalog::class)->findByNames(['Celeste', 'Say "hi" \\ bye', '  ', "Line\nbreak"]);

    Http::assertSent(fn (Request $request) => str_contains($request->body(), 'genres.slug,total_rating_count; where'));
    Http::assertSent(fn (Request $request) => str_ends_with(
        $request->body(),
        'where (name ~ "Celeste" | name ~ "Say \"hi\" \\\\ bye" | name ~ "Line break") & version_parent = null; sort id asc; limit 500;',
    ));
});

test('findByNames picks the original, then the most rated, when several games share the name', function () {
    fakeIgdbGames(igdbFixture('games-by-names'));

    // Recorded: RE4 original/expanded/remaster/remake, Hollow Knight and a
    // mod, Hades 1995 (unrated) and Supergiant's 2020 Hades.
    $games = app(GameCatalog::class)->findByNames(['resident evil 4', 'Hollow Knight', 'hades']);

    expect(array_map(fn ($game) => [$game->igdbId, $game->firstReleaseDate?->year], $games))
        ->toEqualCanonicalizing([[974, 2005], [14593, 2017], [113112, 2020]]);
});

test('findByNames splits many names into several requests', function () {
    fakeIgdbGames([]);

    app(GameCatalog::class)->findByNames(array_map(fn (int $i): string => "Game {$i}", range(1, 51)));

    Http::assertSentCount(3); // token + two games queries
    Http::assertSent(fn (Request $request) => str_contains($request->body(), 'where (name ~ "Game 51") & version_parent'));
});

test('findByNames without names does not hit the API', function () {
    fakeIgdbGames([]);

    expect(app(GameCatalog::class)->findByNames(['', ' ']))->toBe([]);

    Http::assertNothingSent();
});

test('findByNames splits a chunk whose page came back full', function () {
    $full = array_map(fn (int $id): array => ['id' => $id, 'name' => 'Doom', 'slug' => "doom-{$id}"], range(1, 500));
    Http::fake([
        'id.twitch.tv/*' => Http::response(igdbFixture('token')),
        'api.igdb.com/v4/games' => Http::sequence()
            ->push($full)             // Doom | Tetris | Celeste: full page
            ->push($full)             // Doom: full again, single name, kept
            ->push([])                // Tetris | Celeste: not full
            ->whenEmpty(Http::response([])),
    ]);

    $games = app(GameCatalog::class)->findByNames(['Doom', 'Tetris', 'Celeste']);

    expect($games)->toHaveCount(1)->and($games[0]->igdbId)->toBe(1);
    Http::assertSentCount(4); // token + 3 games queries
    Http::assertSent(fn (Request $request) => str_contains($request->body(), 'where (name ~ "Doom") & version_parent = null; sort id asc;'));
    Http::assertSent(fn (Request $request) => str_contains($request->body(), 'where (name ~ "Tetris" | name ~ "Celeste") & version_parent'));
});
