<?php

namespace App\Domain\Library\Queries;

use App\Domain\Library\Models\LibraryEntry;
use App\Domain\Users\Models\User;
use Illuminate\Database\Eloquent\Collection;

/**
 * Every entry of a user's library, whatever the status, for the CSV export.
 */
final class LibraryExportQuery
{
    /**
     * By game name (then id, so ties keep a stable order), game and platform loaded.
     *
     * @return Collection<int, LibraryEntry>
     */
    public function for(User $user): Collection
    {
        return LibraryEntry::query()
            ->select('library_entries.*')
            ->join('games', 'games.id', '=', 'library_entries.game_id')
            ->where('library_entries.user_id', $user->id)
            ->with(['game', 'platform'])
            ->orderBy('games.name')
            ->orderBy('library_entries.id')
            ->get();
    }
}
