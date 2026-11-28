<?php

namespace App\Http\Requests\Settings;

use App\Domain\Favorites\Data\FavoriteGamesData;
use App\Domain\Games\Models\Game;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * `games`: slugs in slot order, first slot first. An empty list clears the
 * favourites.
 */
class UpdateFavoriteGamesRequest extends FormRequest
{
    /**
     * A list over the limit fails on `games` and stops there, before
     * `games.*` runs one `exists` query per slug.
     *
     * @var bool
     */
    protected $stopOnFirstFailure = true;

    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'games' => ['present', 'array', 'list', 'max:'.FavoriteGamesData::MAX],
            'games.*' => ['required', 'string', 'distinct', 'exists:games,slug'],
        ];
    }

    public function favorites(): FavoriteGamesData
    {
        /** @var list<string> $slugs */
        $slugs = $this->validated('games');
        $ids = Game::query()->whereIn('slug', $slugs)->pluck('id', 'slug');

        return new FavoriteGamesData(array_map(
            fn (string $slug): int => (int) $ids[$slug],
            $slugs,
        ));
    }
}
