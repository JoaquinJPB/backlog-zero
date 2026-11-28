<?php

namespace App\Domain\Games\Console;

use App\Domain\Games\Actions\SyncUpcomingGamesAction;
use App\Domain\Games\Exceptions\CatalogUnavailable;
use Illuminate\Console\Command;

/**
 * Pulls the most hyped releases of the next 30 days from the catalog.
 * Runs inline (one catalog request), not through the queue.
 */
class SyncUpcomingGamesCommand extends Command
{
    protected $signature = 'games:sync-upcoming';

    protected $description = 'Store the most hyped games releasing in the next 30 days';

    public function handle(SyncUpcomingGamesAction $sync): int
    {
        try {
            $count = $sync->execute();
        } catch (CatalogUnavailable $e) {
            report($e);
            $this->error($e->getMessage());

            return self::FAILURE;
        }

        $this->info("Stored {$count} upcoming game(s).");

        return self::SUCCESS;
    }
}
