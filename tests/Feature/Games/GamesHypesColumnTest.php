<?php

use App\Domain\Games\Models\Game;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

test('games have a nullable hypes column', function () {
    $game = Game::factory()->create(['hypes' => null]);

    expect(Schema::hasColumn('games', 'hypes'))->toBeTrue()
        ->and($game->refresh()->hypes)->toBeNull();
});

test('hypes are cast to integers', function () {
    $game = Game::factory()->create(['hypes' => 0]);

    expect($game->refresh()->hypes)->toBe(0);
});

test('the database rejects negative hypes', function () {
    $game = Game::factory()->create(['hypes' => 10]);

    expect(fn () => DB::table('games')->where('id', $game->id)->update(['hypes' => -1]))
        ->toThrow(QueryException::class, 'games_hypes_non_negative');
});

test('release date and hypes share an index for the upcoming list', function () {
    $indexes = collect(Schema::getIndexes('games'))
        ->filter(fn (array $index) => $index['columns'] === ['first_release_date', 'hypes']);

    expect($indexes)->toHaveCount(1);
});
