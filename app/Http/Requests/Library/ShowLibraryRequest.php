<?php

namespace App\Http\Requests\Library;

use App\Domain\Library\Data\LibraryEntryData;
use App\Domain\Library\Enums\GameStatus;
use App\Domain\Library\Enums\LibrarySort;
use App\Domain\Library\Enums\SortDirection;
use App\Domain\Users\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ShowLibraryRequest extends FormRequest
{
    public const SEARCH_MAX_LENGTH = 100;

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
            'status' => ['nullable', Rule::enum(GameStatus::class)],
            'completed' => ['nullable', 'boolean'],
            'sort' => ['nullable', Rule::enum(LibrarySort::class)],
            'dir' => ['nullable', Rule::enum(SortDirection::class)],
            'rating' => ['nullable', 'integer', 'between:'.LibraryEntryData::MIN_RATING.','.LibraryEntryData::MAX_RATING],
            'q' => ['nullable', 'string', 'max:'.self::SEARCH_MAX_LENGTH],
            'page' => ['nullable', 'integer', 'min:1'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'q' => __('validation.library.search_attribute'),
        ];
    }

    /**
     * Whose section is being viewed: the {user} in the URL, or the
     * signed-in user on the own-section routes (/journal, /library).
     */
    public function profileOwner(): User
    {
        $owner = $this->route('user');

        if ($owner instanceof User) {
            return $owner;
        }

        /** @var User $user */
        $user = $this->user();

        return $user;
    }

    public function statusFilter(): ?GameStatus
    {
        $status = $this->input('status');

        return is_string($status) ? GameStatus::tryFrom($status) : null;
    }

    /**
     * Only games at 100%: the "Completista" tab.
     */
    public function completedOnly(): bool
    {
        return $this->boolean('completed');
    }

    /**
     * Only games rated exactly this (1-10): the profile's histogram bars link here.
     */
    public function ratingFilter(): ?int
    {
        $rating = $this->input('rating');

        return is_numeric($rating) ? (int) $rating : null;
    }

    /**
     * Title search, trimmed (TrimStrings already does it; this covers any
     * caller that skips the middleware). Null when empty or only whitespace.
     */
    public function searchQuery(): ?string
    {
        $search = $this->input('q');

        if (! is_string($search)) {
            return null;
        }

        $search = trim($search);

        return $search === '' ? null : $search;
    }

    public function sortOrder(): LibrarySort
    {
        $sort = $this->input('sort');

        return (is_string($sort) ? LibrarySort::tryFrom($sort) : null) ?? LibrarySort::Recent;
    }

    /**
     * The asked-for direction, or the sort's natural one when ?dir= is absent.
     */
    public function sortDirection(): SortDirection
    {
        $direction = $this->input('dir');

        return (is_string($direction) ? SortDirection::tryFrom($direction) : null)
            ?? $this->sortOrder()->defaultDirection();
    }
}
