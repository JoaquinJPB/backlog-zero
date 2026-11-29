<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Adds the "wishlist" status. Deploy-safe even though
 * library_entries_completed_played gets stricter: the running version doesn't
 * know "wishlist", so no existing row can violate the narrower constraint, and
 * widening the status constraint can't reject anything it used to accept.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE library_entries DROP CONSTRAINT IF EXISTS library_entries_status_valid');
        DB::statement("ALTER TABLE library_entries ADD CONSTRAINT library_entries_status_valid CHECK (status IN ('playing', 'finished', 'abandoned', 'backlog', 'wishlist'))");

        // A game you only wish for can't be at 100% either.
        DB::statement('ALTER TABLE library_entries DROP CONSTRAINT IF EXISTS library_entries_completed_played');
        DB::statement("ALTER TABLE library_entries ADD CONSTRAINT library_entries_completed_played CHECK (NOT completed OR status NOT IN ('backlog', 'wishlist'))");
    }

    public function down(): void
    {
        // Keep the entries: "backlog" satisfies both constraints we restore.
        DB::statement("UPDATE library_entries SET status = 'backlog' WHERE status = 'wishlist'");

        DB::statement('ALTER TABLE library_entries DROP CONSTRAINT IF EXISTS library_entries_status_valid');
        DB::statement("ALTER TABLE library_entries ADD CONSTRAINT library_entries_status_valid CHECK (status IN ('playing', 'finished', 'abandoned', 'backlog'))");

        DB::statement('ALTER TABLE library_entries DROP CONSTRAINT IF EXISTS library_entries_completed_played');
        DB::statement("ALTER TABLE library_entries ADD CONSTRAINT library_entries_completed_played CHECK (NOT completed OR status <> 'backlog')");
    }
};
