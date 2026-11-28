<?php

namespace App\Http\Requests\Settings;

use App\Domain\Favorites\Data\FavoriteGamesData;
use App\Domain\Games\Models\Game;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\ValidationException;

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

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'games.max' => __('validation.favorites.max'),
            'games.*.distinct' => __('validation.favorites.distinct'),
            'games.*.exists' => __('validation.favorites.exists'),
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'games' => __('validation.favorites.attribute'),
            'games.*' => __('validation.favorites.item_attribute'),
        ];
    }

    /**
     * @throws ValidationException when a slug stopped matching between the
     *                             `exists` check and this lookup (a refresh
     *                             renamed the game)
     */
    public function favorites(): FavoriteGamesData
    {
        /** @var list<string> $slugs */
        $slugs = $this->validated('games');
        $ids = Game::query()->whereIn('slug', $slugs)->pluck('id', 'slug');

        if ($ids->count() !== count($slugs)) {
            throw ValidationException::withMessages(['games' => __('validation.favorites.exists')]);
        }

        return new FavoriteGamesData(array_map(
            fn (string $slug): int => (int) $ids[$slug],
            $slugs,
        ));
    }
}
