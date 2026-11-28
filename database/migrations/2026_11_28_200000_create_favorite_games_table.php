<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Up to five favourite games per user, shown on their profile in order.
 * Any game in our catalog qualifies, not only the user's library.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('favorite_games', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('game_id')->constrained()->cascadeOnDelete();
            // 1 = first slot.
            $table->unsignedSmallInteger('position');
            $table->timestamps();

            $table->unique(['user_id', 'position']);
            $table->unique(['user_id', 'game_id']);
        });

        // Last line of defence behind validation and FavoriteGamesData::MAX.
        DB::statement('ALTER TABLE favorite_games ADD CONSTRAINT favorite_games_position_range CHECK (position BETWEEN 1 AND 5)');
    }

    public function down(): void
    {
        Schema::dropIfExists('favorite_games');
    }
};
