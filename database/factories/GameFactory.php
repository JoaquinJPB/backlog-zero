<?php

namespace Database\Factories;

use App\Domain\Games\Models\Game;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Game>
 */
class GameFactory extends Factory
{
    protected $model = Game::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = Str::title(rtrim(fake()->unique()->sentence(3), '.'));

        return [
            'igdb_id' => fake()->unique()->numberBetween(1, 9_999_999),
            'slug' => Str::slug($name),
            'name' => $name,
            'summary' => fake()->paragraph(),
            'cover_image_id' => Str::lower(Str::random(20)),
            'first_release_date' => fake()->date(),
            'game_type_id' => 0,
            'hypes' => fake()->optional()->numberBetween(0, 5_000),
            'igdb_updated_at' => now()->subMonth(),
            'synced_at' => now(),
        ];
    }

    /**
     * Released within the upcoming-releases window (today .. today + 30).
     */
    public function upcoming(?int $hypes = null): static
    {
        return $this->state(fn (array $attributes) => [
            'first_release_date' => now()->addDays(fake()->numberBetween(0, 30))->toDateString(),
            'hypes' => $hypes ?? fake()->numberBetween(0, 5_000),
        ]);
    }

    public function stale(): static
    {
        return $this->state(fn (array $attributes) => [
            'synced_at' => now()->subDays(Game::STALE_AFTER_DAYS + 1),
        ]);
    }
}
