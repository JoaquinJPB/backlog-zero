<?php

namespace Tests;

use App\Domain\Games\Actions\QueueUpcomingGamesSyncAction;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // PHP tests shouldn't depend on a fresh frontend build. Page existence
        // is still enforced by inertia.testing.ensure_pages_exist.
        $this->withoutVite();

        // Any HTTP call a test didn't fake fails loudly (e.g. IGDB, Google).
        Http::preventStrayRequests();

        // The landing queues an IGDB sync when its list is stale, and the
        // sync queue would run it inline. Pretend it was just attempted so
        // visiting / never syncs; tests of that path forget this key.
        // forever() rather than the real TTL so travelling in time can't
        // expire it.
        Cache::forever(QueueUpcomingGamesSyncAction::ATTEMPT_CACHE_KEY, true);
    }
}
