<?php

namespace App\Http\Controllers\Settings;

use App\Domain\Favorites\Data\FavoriteGamesData;
use App\Domain\Favorites\Queries\FavoriteGamesQuery;
use App\Domain\Games\Actions\SearchGamesAction;
use App\Domain\Library\Actions\ImportLibraryAction;
use App\Domain\Library\Support\LibraryCsv;
use App\Domain\Users\Actions\UpdateProfileAction;
use App\Domain\Users\Models\User;
use App\Domain\Users\Support\Username;
use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\ImportLibraryRequest;
use App\Http\Requests\Settings\UpdateProfileRequest;
use App\Http\Resources\Games\GameSummaryResource;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    public function edit(Request $request, FavoriteGamesQuery $favorites): Response
    {
        /** @var User $user */
        $user = $request->user();

        return Inertia::render('settings/profile', [
            'profile' => $user->only(['name', 'username', 'email']),
            'favorites' => GameSummaryResource::collection($favorites->for($user))->resolve($request),
            'rules' => [
                'name_max' => UpdateProfileRequest::NAME_MAX_LENGTH,
                'username' => [
                    'min' => Username::MIN_LENGTH,
                    'max' => Username::MAX_LENGTH,
                ],
                'favorites_max' => FavoriteGamesData::MAX,
                'search_min' => SearchGamesAction::MIN_QUERY_LENGTH,
                'search_max' => SearchGamesAction::MAX_QUERY_LENGTH,
                'import_max_kb' => ImportLibraryRequest::MAX_KILOBYTES,
                'import_max_rows' => ImportLibraryAction::MAX_ROWS,
                'import_columns' => LibraryCsv::COLUMNS,
            ],
        ]);
    }

    public function update(UpdateProfileRequest $request, UpdateProfileAction $updateProfile): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        $updateProfile->execute(
            $user,
            $request->string('name')->toString(),
            $request->string('username')->toString(),
        );

        Inertia::flash('success', __('ui.settings.saved'));

        return redirect()->route('settings.profile');
    }
}
