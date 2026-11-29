<?php

use App\Domain\Library\Data\UserPlayingGames;
use App\Domain\Library\Models\LibraryEntry;
use App\Domain\Users\Models\User;

test('a user with playing entries is accepted', function () {
    $entry = new LibraryEntry;
    $group = new UserPlayingGames(new User, [$entry]);

    expect($group->entries)->toBe([$entry]);
});

test('a user without playing entries is rejected', function () {
    new UserPlayingGames(new User, []);
})->throws(InvalidArgumentException::class);
