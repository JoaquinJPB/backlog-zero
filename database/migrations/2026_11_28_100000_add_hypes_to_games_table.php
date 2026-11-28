<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * IGDB "hypes": follows a game gets before its release. Ranks upcoming
 * releases on the landing. Nullable so the running version keeps working
 * during a deploy and existing rows simply have no value until resynced.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('games', function (Blueprint $table) {
            $table->unsignedInteger('hypes')->nullable()->after('game_type_id');

            // UpcomingGamesQuery filters a short release-date range and then
            // sorts the few rows left by hypes: range column first.
            $table->index(['first_release_date', 'hypes']);
        });

        // Postgres has no unsigned integers; Laravel drops the modifier.
        DB::statement('ALTER TABLE games ADD CONSTRAINT games_hypes_non_negative CHECK (hypes IS NULL OR hypes >= 0)');
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE games DROP CONSTRAINT IF EXISTS games_hypes_non_negative');

        Schema::table('games', function (Blueprint $table) {
            $table->dropIndex(['first_release_date', 'hypes']);
            $table->dropColumn('hypes');
        });
    }
};
