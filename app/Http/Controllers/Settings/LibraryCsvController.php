<?php

namespace App\Http\Controllers\Settings;

use App\Domain\Games\Actions\EnsureGamesByIgdbIdAction;
use App\Domain\Games\Actions\EnsureGamesByNameAction;
use App\Domain\Games\Exceptions\CatalogUnavailable;
use App\Domain\Library\Actions\ImportLibraryAction;
use App\Domain\Library\Exceptions\InvalidLibraryImport;
use App\Domain\Library\Queries\LibraryExportQuery;
use App\Domain\Library\Support\LibraryCsv;
use App\Domain\Users\Models\User;
use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\ImportLibraryRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Library export and import as CSV, from /settings/profile. Both act on
 * the signed-in user only.
 */
class LibraryCsvController extends Controller
{
    public function export(Request $request, LibraryExportQuery $query): StreamedResponse
    {
        /** @var User $user */
        $user = $request->user();
        $entries = $query->for($user);
        $filename = sprintf('backlog-zero-%s-%s.csv', $user->username ?? 'library', now()->toDateString());

        return response()->streamDownload(function () use ($entries): void {
            $out = fopen('php://output', 'w');

            if ($out === false) {
                return;
            }

            fputcsv($out, LibraryCsv::COLUMNS, escape: '');

            foreach ($entries as $entry) {
                fputcsv($out, LibraryCsv::row($entry), escape: '');
            }

            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /**
     * Library parses the file, Games resolves the games it names by id or
     * by exact title (fetching from IGDB as needed), Library imports the rows: the controller
     * joins the two modules. The summary goes in the `success` flash; the
     * counts and row errors in the `libraryImport` flash.
     */
    public function import(
        ImportLibraryRequest $request,
        ImportLibraryAction $import,
        EnsureGamesByIgdbIdAction $ensureGamesById,
        EnsureGamesByNameAction $ensureGamesByName,
    ): RedirectResponse {
        /** @var User $user */
        $user = $request->user();

        try {
            $parsed = $import->parse($request->csvPath());
            $result = $import->execute(
                $user,
                $parsed,
                $ensureGamesById->execute($parsed->igdbIds()),
                $ensureGamesByName->execute($parsed->titles()),
            );
        } catch (InvalidLibraryImport $e) {
            Inertia::flash('error', $e->getMessage());

            return redirect()->route('settings.profile');
        } catch (CatalogUnavailable $e) {
            report($e);
            Inertia::flash('error', __('ui.library_import.catalog_unavailable'));

            return redirect()->route('settings.profile');
        }

        $summary = [trans_choice('ui.library_import.imported', $result->imported)];

        if ($result->skipped > 0) {
            $summary[] = trans_choice('ui.library_import.skipped', $result->skipped);
        }

        if ($result->errorCount > 0) {
            $summary[] = trans_choice('ui.library_import.failed', $result->errorCount);
        }

        Inertia::flash('success', implode(' ', $summary));
        Inertia::flash('libraryImport', $result->toArray());

        return redirect()->route('settings.profile');
    }
}
