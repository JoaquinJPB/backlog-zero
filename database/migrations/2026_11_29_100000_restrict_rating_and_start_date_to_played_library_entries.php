<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Backlog and wishlist games can't have a rating or a start date: only games
 * you actually played can.
 *
 * Deploy: existing values on those rows are cleared first, so adding the
 * constraints can never fail the boot-time `migrate --force`. The constraints
 * do narrow what the previous version may write (it allows rating a backlog
 * game), so during the seconds both containers serve, such a request to the
 * old version fails with a database error. Accepted for a small group of
 * friends.
 */
return new class extends Migration
{
    public function up(): void
    {
        // Blocks writes until commit (migrations run in a transaction on Postgres), so the
        // old version can't save a rated backlog game between the UPDATE and the CHECKs.
        DB::statement('LOCK TABLE library_entries IN SHARE ROW EXCLUSIVE MODE');

        DB::statement("UPDATE library_entries SET rating = NULL, started_on = NULL WHERE status IN ('backlog', 'wishlist')");

        DB::statement("ALTER TABLE library_entries ADD CONSTRAINT library_entries_rating_played CHECK (rating IS NULL OR status NOT IN ('backlog', 'wishlist'))");
        DB::statement("ALTER TABLE library_entries ADD CONSTRAINT library_entries_started_played CHECK (started_on IS NULL OR status NOT IN ('backlog', 'wishlist'))");
    }

    public function down(): void
    {
        // Only the constraints go away: the ratings and start dates cleared in up() don't come back.
        DB::statement('ALTER TABLE library_entries DROP CONSTRAINT IF EXISTS library_entries_rating_played');
        DB::statement('ALTER TABLE library_entries DROP CONSTRAINT IF EXISTS library_entries_started_played');
    }
};
