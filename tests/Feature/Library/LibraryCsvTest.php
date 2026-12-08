<?php

use App\Domain\Games\Models\Game;
use App\Domain\Games\Models\Platform;
use App\Domain\Library\Actions\ImportLibraryAction;
use App\Domain\Library\Enums\GameStatus;
use App\Domain\Library\Models\LibraryEntry;
use App\Domain\Library\Support\LibraryCsv;
use App\Domain\Users\Models\User;
use Illuminate\Http\Client\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;

const CSV_HEADER = 'igdb_id,title,status,rating,completed,platform,started_on,finished_on';

beforeEach(function () {
    $this->travelTo('2026-11-27 12:00:00');
    $this->user = User::factory()->create(['username' => 'ada']);
    $this->pc = Platform::factory()->create(['name' => 'PC (Microsoft Windows)', 'abbreviation' => 'PC']);
    $this->game = Game::factory()->create(['igdb_id' => 100, 'name' => 'Hades']);
    $this->game->platforms()->attach($this->pc);
});

/**
 * @param  list<string>  $rows
 */
function importCsv(User $user, array $rows, string $prefix = ''): TestResponse
{
    $content = $prefix.implode("\n", [CSV_HEADER, ...$rows])."\n";

    return test()->actingAs($user)->post(route('settings.library.import'), [
        'file' => UploadedFile::fake()->createWithContent('library.csv', $content),
    ]);
}

/**
 * @return array<string, mixed>
 */
function importResult(): array
{
    /** @var array<string, mixed> $flash */
    $flash = session()->get('inertia.flash_data', []);

    /** @var array<string, mixed> */
    return $flash['libraryImport'] ?? [];
}

// --- Export ---------------------------------------------------------------

test('guests cannot export or import', function () {
    $this->get(route('settings.library.export'))->assertRedirect('/');
    $this->post(route('settings.library.import'))->assertRedirect('/');
});

test('the export lists every entry of the user, by game name', function () {
    $zelda = Game::factory()->create(['igdb_id' => 200, 'name' => 'Zelda']);
    LibraryEntry::factory()->for($this->user)->for($zelda)->wishlist()->create();
    LibraryEntry::factory()->for($this->user)->for($this->game)->create([
        'status' => GameStatus::Finished,
        'rating' => 9,
        'completed' => true,
        'platform_id' => $this->pc->id,
        'started_on' => '2024-01-03',
        'finished_on' => '2024-03-15',
    ]);
    LibraryEntry::factory()->create(); // someone else's

    $response = $this->actingAs($this->user)->get(route('settings.library.export'));

    $response->assertOk()
        ->assertHeader('Content-Type', 'text/csv; charset=UTF-8')
        ->assertDownload('backlog-zero-ada-2026-11-27.csv');

    expect($response->streamedContent())->toBe(implode("\n", [
        CSV_HEADER,
        '100,Hades,finished,9,1,"PC (Microsoft Windows)",2024-01-03,2024-03-15',
        '200,Zelda,wishlist,,0,,,',
    ])."\n");
});

test('the export neutralises cells that spreadsheets would run as formulas', function () {
    $game = Game::factory()->create(['igdb_id' => 300, 'name' => '=HYPERLINK("x")']);
    LibraryEntry::factory()->for($this->user)->for($game)->create();

    $content = $this->actingAs($this->user)->get(route('settings.library.export'))->streamedContent();

    expect($content)->toContain('300,"\'=HYPERLINK(""x"")",backlog');
});

test('formula characters are escaped after leading spaces too, and the pipe counts', function (string $value, string $expected) {
    expect(LibraryCsv::escape($value))->toBe($expected);
})->with([
    'equals' => ['=1+1', "'=1+1"],
    'spaces then equals' => ['  =cmd', "'  =cmd"],
    'pipe' => ['|calc', "'|calc"],
    'tab' => ["\t=x", "'\t=x"],
    'plain' => ['Hades', 'Hades'],
    'inner minus' => ['Half-Life', 'Half-Life'],
    'blank' => ['   ', '   '],
]);

// --- Import ---------------------------------------------------------------

test('a user imports games already in the catalog', function () {
    Http::fake();
    $other = Game::factory()->create(['igdb_id' => 101]);

    $response = importCsv($this->user, [
        '100,Hades,finished,9,1,pc,2024-01-03,2024-03-15',
        '101,Whatever,wishlist,,,,,',
    ]);

    $response->assertRedirect(route('settings.profile'))
        ->assertInertiaFlash('success', '2 juegos importados.');
    expect(importResult())->toBe(['imported' => 2, 'skipped' => 0, 'errors' => [], 'error_count' => 0, 'matches' => []]);

    $entry = LibraryEntry::query()->where('game_id', $this->game->id)->sole();
    expect($entry->user_id)->toBe($this->user->id)
        ->and($entry->status)->toBe(GameStatus::Finished)
        ->and($entry->rating)->toBe(9)
        ->and($entry->completed)->toBeTrue()
        ->and($entry->platform_id)->toBe($this->pc->id)
        ->and($entry->started_on?->toDateString())->toBe('2024-01-03')
        ->and($entry->finished_on?->toDateString())->toBe('2024-03-15')
        ->and(LibraryEntry::query()->where('game_id', $other->id)->sole()->status)->toBe(GameStatus::Wishlist);
    Http::assertNothingSent();
});

test('a BOM, CRLF line endings, blank lines and a quoted platform are fine', function () {
    Http::fake();

    $content = "\u{FEFF}".CSV_HEADER."\r\n\r\n100,Hades,playing,,0,\"'PC (Microsoft Windows)\",,\r\n";
    $this->actingAs($this->user)->post(route('settings.library.import'), [
        'file' => UploadedFile::fake()->createWithContent('library.csv', $content),
    ])->assertInertiaFlash('success', '1 juego importado.');

    expect(LibraryEntry::query()->sole()->platform_id)->toBe($this->pc->id);
});

test('games missing locally are fetched from IGDB in one request', function () {
    Http::fake([
        'id.twitch.tv/*' => Http::response(igdbFixture('token')),
        'api.igdb.com/v4/games' => Http::response(igdbFixture('game-find')),
    ]);

    $response = importCsv($this->user, [
        '1942,The Witcher 3,finished,10,0,PS5,2024-01-03,2024-03-15',
        '100,Hades,backlog,,,,,',
    ]);

    expect(importResult()['imported'])->toBe(2);
    $witcher = Game::query()->where('igdb_id', 1942)->sole();
    expect(LibraryEntry::query()->where('game_id', $witcher->id)->sole()->platform?->name)->toBe('PlayStation 5');
    Http::assertSentCount(2); // token + one games query
    Http::assertSent(fn (Request $request) => str_contains($request->body(), 'where id = (1942); limit 500;'));
});

test('IGDB being down fails the whole import when games are missing locally', function () {
    Http::fake([
        'id.twitch.tv/*' => Http::response(igdbFixture('token')),
        'api.igdb.com/v4/games' => Http::response('boom', 500),
    ]);

    importCsv($this->user, ['100,Hades,backlog,,,,,', '1942,Witcher,backlog,,,,,'])
        ->assertRedirect(route('settings.profile'))
        ->assertInertiaFlash('error', __('ui.library_import.catalog_unavailable'));

    expect(LibraryEntry::query()->count())->toBe(0);
});

test('games already in the library or repeated in the file are skipped', function () {
    Http::fake();
    LibraryEntry::factory()->for($this->user)->for($this->game)->wishlist()->create();
    $other = Game::factory()->create(['igdb_id' => 101]);

    $response = importCsv($this->user, [
        '100,Hades,finished,9,0,,,',
        '101,Other,playing,,,,,',
        '101,Other again,finished,,,,,',
    ]);

    $response->assertInertiaFlash('success', '1 juego importado. 2 ya estaban en tu biblioteca.');
    expect(importResult())->toMatchArray(['imported' => 1, 'skipped' => 2, 'error_count' => 0])
        ->and(LibraryEntry::query()->where('game_id', $this->game->id)->sole()->status)->toBe(GameStatus::Wishlist)
        ->and(LibraryEntry::query()->where('game_id', $other->id)->sole()->status)->toBe(GameStatus::Playing);
});

test('invalid rows are reported by line while valid rows are imported', function () {
    Http::fake([
        'id.twitch.tv/*' => Http::response(igdbFixture('token')),
        'api.igdb.com/v4/games' => Http::response([]),
    ]);
    $ok = Game::factory()->create(['igdb_id' => 101]);

    $response = importCsv($this->user, [
        'abc,Bad id,playing,,,,,',             // line 2
        '100,Hades,sleeping,,,,,',             // line 3
        '100,Hades,playing,11,,,,',            // line 4
        '100,Hades,backlog,8,,,,',             // line 5
        '100,Hades,playing,,yes,,,',           // line 6
        '100,Hades,finished,,,,,2024-02-30',   // line 7
        '100,Hades,finished,,,,2024-03-02,2024-03-01', // line 8
        '100,Hades,playing,,,,2027-01-01,',    // line 9
        '100,Hades,playing,,,Dreamcast,,',     // line 10
        '999999,Unknown,playing,,,,,',         // line 11
        '101,Fine,playing,,,,,',               // line 12
    ]);

    $response->assertInertiaFlash('success', '1 juego importado. 10 filas con errores.');
    expect(importResult())->toBe([
        'imported' => 1,
        'skipped' => 0,
        'errors' => [
            ['line' => 2, 'message' => 'El igdb_id «abc» no es válido.'],
            ['line' => 3, 'message' => 'El estado «sleeping» no es válido. Usa uno de estos: playing, finished, abandoned, backlog, wishlist.'],
            ['line' => 4, 'message' => 'La nota «11» no es válida: debe ser un número entero del 1 al 10.'],
            ['line' => 5, 'message' => __('validation.library.rating_not_allowed')],
            ['line' => 6, 'message' => 'El valor «yes» de completed no es válido: usa 1, 0 o déjalo vacío.'],
            ['line' => 7, 'message' => 'La fecha «2024-02-30» no es válida: usa el formato AAAA-MM-DD.'],
            ['line' => 8, 'message' => __('validation.custom.finished_on.after_or_equal')],
            ['line' => 9, 'message' => __('validation.custom.started_on.before_or_equal')],
            ['line' => 10, 'message' => 'La plataforma «Dreamcast» no está disponible para Hades.'],
            ['line' => 11, 'message' => 'No existe ningún juego con el igdb_id 999999.'],
        ],
        'error_count' => 10,
        'matches' => [],
    ]);
    expect(LibraryEntry::query()->sole()->game_id)->toBe($ok->id);
});

test('a later valid row for a game still goes in after a failed one', function () {
    Http::fake();

    $response = importCsv($this->user, [
        '100,Hades,playing,,,Dreamcast,,',
        '100,Hades,playing,,,PC,,',
    ]);

    expect(importResult())->toMatchArray(['imported' => 1, 'skipped' => 0, 'error_count' => 1])
        ->and(importResult()['errors'][0]['line'])->toBe(2)
        ->and(LibraryEntry::query()->sole()->platform_id)->toBe($this->pc->id);
});

test('a semicolon separated file from a Spanish Excel is read', function () {
    Http::fake();

    $content = "\u{FEFF}".str_replace(',', ';', CSV_HEADER)."\r\n100;Hades;finished;8;0;\"PC (Microsoft Windows)\";2024-01-03;2024-03-15\r\n";
    $this->actingAs($this->user)->post(route('settings.library.import'), [
        'file' => UploadedFile::fake()->createWithContent('library.csv', $content),
    ])->assertInertiaFlash('success', '1 juego importado.');

    $entry = LibraryEntry::query()->sole();
    expect($entry->rating)->toBe(8)
        ->and($entry->platform_id)->toBe($this->pc->id)
        ->and($entry->finished_on?->toDateString())->toBe('2024-03-15');
});

/**
 * games-by-names (Resident Evil 4, Hollow Knight) answers name lookups,
 * game-find (The Witcher 3) id lookups.
 */
function fakeIgdbIdsAndNames(): void
{
    Http::fake([
        'id.twitch.tv/*' => Http::response(igdbFixture('token')),
        'api.igdb.com/v4/games' => fn (Request $request) => Http::response(
            str_contains($request->body(), 'name ~') ? igdbFixture('games-by-names') : igdbFixture('game-find'),
        ),
    ]);
}

test('rows without igdb_id are matched by exact title in one request', function () {
    fakeIgdbIdsAndNames();

    $response = importCsv($this->user, [
        '1942,The Witcher 3,finished,10,0,,,',            // line 2: by id, fetched
        ',resident evil 4,finished,9,0,,2024-01-01,2024-02-01', // line 3: by name
        '100,Hades,backlog,,,,,',                          // line 4: local
        ',Not A Real Game,playing,,,,,',                   // line 5: unknown name
        ',  Hollow Knight ,playing,,,,,',                  // line 6: by name
        ',,playing,,,,,',                                  // line 7: neither
    ]);

    $response->assertInertiaFlash('success', '4 juegos importados. 2 filas con errores.');
    expect(importResult())->toBe([
        'imported' => 4,
        'skipped' => 0,
        'errors' => [
            ['line' => 5, 'message' => 'No hay ningún juego llamado «Not A Real Game» en IGDB; revisa el nombre o añade el igdb_id.'],
            ['line' => 7, 'message' => __('validation.library_import.missing_game')],
        ],
        'error_count' => 2,
        'matches' => [
            ['line' => 3, 'title' => 'resident evil 4', 'game' => 'Resident Evil 4', 'year' => 2005],
            ['line' => 6, 'title' => 'Hollow Knight', 'game' => 'Hollow Knight', 'year' => 2017],
        ],
    ]);

    $re4 = Game::query()->where('igdb_id', 974)->sole();
    expect(LibraryEntry::query()->where('game_id', $re4->id)->sole()->rating)->toBe(9);
    Http::assertSentCount(3); // token + findMany + findByNames
    Http::assertSent(fn (Request $request) => str_contains($request->body(), 'where id = (1942); limit 500;'));
    Http::assertSent(fn (Request $request) => str_contains(
        $request->body(),
        'where (name ~ "resident evil 4" | name ~ "Not A Real Game" | name ~ "Hollow Knight") & version_parent = null;',
    ));
});

test('the same game by id and by title is imported once', function () {
    fakeIgdbIdsAndNames();
    Game::factory()->create(['igdb_id' => 974, 'name' => 'Resident Evil 4']);

    $response = importCsv($this->user, [
        '974,RE4,backlog,,,,,',
        ',Resident Evil 4,playing,,,,,',
    ]);

    expect(importResult())->toMatchArray(['imported' => 1, 'skipped' => 1, 'error_count' => 0, 'matches' => []])
        ->and(LibraryEntry::query()->sole()->status)->toBe(GameStatus::Backlog);
});

test('a file without the expected header is rejected', function () {
    $this->actingAs($this->user)->post(route('settings.library.import'), [
        'file' => UploadedFile::fake()->createWithContent('library.csv', "id,name\n100,Hades\n"),
    ])->assertInertiaFlash('error', __('validation.library_import.bad_header', ['columns' => CSV_HEADER]));

    expect(LibraryEntry::query()->count())->toBe(0);
});

test('a file with only the header is rejected', function () {
    importCsv($this->user, [])->assertInertiaFlash('error', __('validation.library_import.empty'));
});

test('a file over the row limit is rejected', function () {
    $rows = array_fill(0, ImportLibraryAction::MAX_ROWS + 1, '100,Hades,backlog,,,,,');

    importCsv($this->user, $rows)
        ->assertInertiaFlash('error', __('validation.library_import.too_many_rows', ['max' => ImportLibraryAction::MAX_ROWS]));

    expect(LibraryEntry::query()->count())->toBe(0);
});

test('the upload must be a small CSV', function () {
    $this->actingAs($this->user)
        ->post(route('settings.library.import'), ['file' => UploadedFile::fake()->image('cover.png')])
        ->assertSessionHasErrors(['file' => __('validation.library_import.file_type')]);

    $this->actingAs($this->user)
        ->post(route('settings.library.import'), [
            'file' => UploadedFile::fake()->createWithContent('library.txt', CSV_HEADER."\n100,Hades,backlog,,,,,\n"),
        ])
        ->assertSessionHasErrors(['file' => __('validation.library_import.file_type')]);

    // An image renamed to .csv: the sniffed content type gives it away.
    $png = UploadedFile::fake()->image('cover.png');
    $this->actingAs($this->user)
        ->post(route('settings.library.import'), [
            'file' => new UploadedFile($png->getRealPath(), 'library.csv', null, null, true),
        ])
        ->assertSessionHasErrors(['file' => __('validation.library_import.file_type')]);

    $this->actingAs($this->user)
        ->post(route('settings.library.import'), ['file' => UploadedFile::fake()->create('big.csv', 1025, 'text/csv')])
        ->assertSessionHasErrors(['file' => __('validation.library_import.file_size', ['max' => 1024])]);

    $this->actingAs($this->user)
        ->post(route('settings.library.import'))
        ->assertSessionHasErrors('file');
});

test('a real CSV upload passes the content sniffing', function () {
    Http::fake();
    // Not a fake file: its mime type comes from libmagic (usually text/plain
    // for CSV), as in production.
    $path = tempnam(sys_get_temp_dir(), 'csv');
    file_put_contents($path, CSV_HEADER."\n100,Hades,backlog,,,,,\n");

    $this->actingAs($this->user)->post(route('settings.library.import'), [
        'file' => new UploadedFile($path, 'library.csv', null, null, true),
    ])->assertSessionHasNoErrors()->assertInertiaFlash('success', '1 juego importado.');
});

test('a non UTF-8 file is rejected', function () {
    $this->actingAs($this->user)->post(route('settings.library.import'), [
        'file' => UploadedFile::fake()->createWithContent('library.csv', CSV_HEADER."\n100,Pok\xE9mon,backlog,,,,,\n"),
    ])->assertInertiaFlash('error', __('validation.library_import.unreadable'));
});

test('an export imported into another account gives the same entries', function () {
    Http::fake();
    $zelda = Game::factory()->create(['igdb_id' => 200, 'name' => '-Zelda']);
    LibraryEntry::factory()->for($this->user)->for($zelda)->wishlist()->create();
    LibraryEntry::factory()->for($this->user)->for($this->game)->create([
        'status' => GameStatus::Abandoned,
        'rating' => 3,
        'platform_id' => $this->pc->id,
        'started_on' => '2024-01-03',
        'finished_on' => '2024-03-15',
    ]);
    $csv = $this->actingAs($this->user)->get(route('settings.library.export'))->streamedContent();
    $friend = User::factory()->create();

    $this->actingAs($friend)->post(route('settings.library.import'), [
        'file' => UploadedFile::fake()->createWithContent('library.csv', $csv),
    ])->assertInertiaFlash('success', '2 juegos importados.');

    $snapshot = fn (User $user): array => LibraryEntry::query()
        ->where('user_id', $user->id)
        ->orderBy('game_id')
        ->get(['game_id', 'status', 'rating', 'completed', 'platform_id', 'started_on', 'finished_on'])
        ->toArray();

    expect($snapshot($friend))->toBe($snapshot($this->user));
});

test('the settings page gets the import limits', function () {
    $this->actingAs($this->user)
        ->get(route('settings.profile'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('rules.import_max_kb', 1024)
            ->where('rules.import_max_rows', ImportLibraryAction::MAX_ROWS)
            ->where('rules.import_columns', LibraryCsv::COLUMNS)
        );
});

test('too many imports in a minute get a flash instead of a 429 page', function () {
    Http::fake();

    foreach (range(1, 10) as $attempt) {
        importCsv($this->user, ['100,Hades,backlog,,,,,'])->assertRedirect(route('settings.profile'));
    }

    LibraryEntry::query()->delete();

    importCsv($this->user, ['100,Hades,backlog,,,,,'])
        ->assertRedirect(route('settings.profile'))
        ->assertInertiaFlash('error', __('ui.library_import.too_many_imports'));

    expect(LibraryEntry::query()->count())->toBe(0);
});

test('too many exports in a minute get a flash instead of a 429 page', function () {
    foreach (range(1, 10) as $attempt) {
        $this->actingAs($this->user)->get(route('settings.library.export'))->assertOk();
    }

    $this->actingAs($this->user)->get(route('settings.library.export'))
        ->assertRedirect(route('settings.profile'))
        ->assertInertiaFlash('error', __('ui.library_import.too_many_exports'));
});
