<?php

namespace App\Domain\Games\Igdb;

use App\Domain\Games\Contracts\GameCatalog;
use App\Domain\Games\Data\CatalogGame;
use App\Domain\Games\Models\Game;
use Carbon\CarbonImmutable;

final class IgdbGameCatalog implements GameCatalog
{
    private const GAME_FIELDS = 'name,slug,summary,cover.image_id,first_release_date,game_type,hypes,updated_at,'
        .'platforms.name,platforms.abbreviation,platforms.slug,genres.name,genres.slug';

    private const MAX_QUERY_LENGTH = 100;

    private const NAME_MATCH_LIMIT = 50;

    /** IGDB caps `limit` at 500; we never need that many. */
    private const MAX_UPCOMING_LIMIT = 100;

    /** IGDB's maximum `limit`: one request per this many ids. */
    private const FIND_MANY_CHUNK = 500;

    /** Names OR'd into one findByNames request. */
    private const FIND_BY_NAMES_CHUNK = 50;

    /** Longer than any real game name. */
    private const MAX_NAME_LENGTH = 255;

    public function __construct(
        private readonly IgdbClient $client,
        private readonly IgdbGameMapper $mapper,
        private readonly IgdbSearchRanker $ranker,
    ) {}

    public function search(string $query, int $limit = 20): array
    {
        $term = $this->sanitize($query);

        if ($term === '') {
            return [];
        }

        $limit = max(1, min($limit, 50));

        // version_parent = null drops editions of the same game (the filter
        // IGDB's own docs use for search).
        $searchBody = sprintf(
            'search "%s"; fields %s; where version_parent = null; limit %d;',
            $term,
            self::GAME_FIELDS,
            $limit,
        );

        // IGDB's full-text search drops very common words, so a title like
        // "We Were Here" finds nothing. A name match catches those.
        $nameBody = sprintf(
            'fields %s; where name ~ *"%s"* & version_parent = null; limit %d;',
            self::GAME_FIELDS,
            $term,
            self::NAME_MATCH_LIMIT,
        );

        $games = [
            ...$this->map($this->client->query('games', $searchBody)),
            ...$this->map($this->client->query('games', $nameBody)),
        ];

        return $this->ranker->rank($games, $term, $limit);
    }

    public function find(int $igdbId): ?CatalogGame
    {
        $body = sprintf('fields %s; where id = %d; limit 1;', self::GAME_FIELDS, $igdbId);

        return $this->map($this->client->query('games', $body))[0] ?? null;
    }

    public function findMany(array $igdbIds): array
    {
        $ids = array_values(array_unique(array_filter($igdbIds, fn (int $id): bool => $id > 0)));
        $games = [];

        foreach (array_chunk($ids, self::FIND_MANY_CHUNK) as $chunk) {
            $body = sprintf(
                'fields %s; where id = (%s); limit %d;',
                self::GAME_FIELDS,
                implode(',', $chunk),
                self::FIND_MANY_CHUNK,
            );

            array_push($games, ...$this->map($this->client->query('games', $body)));
        }

        return $games;
    }

    public function findByNames(array $names): array
    {
        $clauses = [];

        foreach ($names as $name) {
            // Control characters can't be part of a name; quotes and
            // backslashes are escaped inside the Apicalypse string.
            $clean = mb_substr(trim(preg_replace('/\p{C}+/u', ' ', $name) ?? ''), 0, self::MAX_NAME_LENGTH);

            if ($clean !== '') {
                // `~` without wildcards: exact match, ignoring case.
                $clauses[mb_strtolower($clean)] = sprintf('name ~ "%s"', addcslashes($clean, '"\\'));
            }
        }

        $games = [];

        foreach (array_chunk(array_values($clauses), self::FIND_BY_NAMES_CHUNK) as $chunk) {
            array_push($games, ...$this->queryNames($chunk));
        }

        return array_values($this->ranker->bestByName($games));
    }

    /**
     * A full page may be truncated (generic names like "Doom" have many
     * ports and fan games), so it's split in half and asked again; a single
     * name that still fills a page keeps what it got (lowest ids first).
     *
     * @param  list<string>  $clauses
     * @return list<CatalogGame>
     */
    private function queryNames(array $clauses): array
    {
        $body = sprintf(
            'fields %s,total_rating_count; where (%s) & version_parent = null; sort id asc; limit %d;',
            self::GAME_FIELDS,
            implode(' | ', $clauses),
            self::FIND_MANY_CHUNK,
        );

        $rows = $this->client->query('games', $body);

        if (count($rows) < self::FIND_MANY_CHUNK || count($clauses) === 1) {
            return $this->map($rows);
        }

        $half = intdiv(count($clauses), 2);

        return [
            ...$this->queryNames(array_slice($clauses, 0, $half)),
            ...$this->queryNames(array_slice($clauses, $half)),
        ];
    }

    public function upcoming(CarbonImmutable $from, CarbonImmutable $to, int $limit = 50): array
    {
        // We store first_release_date as the UTC calendar day of IGDB's
        // timestamp (IgdbGameMapper), so the window is built from UTC
        // midnights of the given days, whatever the app timezone is. The
        // upper bound is the midnight after $to, exclusive, so the whole
        // last day is included.
        $start = CarbonImmutable::parse($from->toDateString(), 'UTC')->getTimestamp();
        $end = CarbonImmutable::parse($to->toDateString(), 'UTC')->addDay()->getTimestamp();

        if ($end <= $start) {
            return [];
        }

        $body = sprintf(
            'fields %s; where first_release_date >= %d & first_release_date < %d'
            .' & version_parent = null & game_type = (%s); sort hypes desc; limit %d;',
            self::GAME_FIELDS,
            $start,
            $end,
            implode(',', Game::RELEASE_GAME_TYPES),
            max(1, min($limit, self::MAX_UPCOMING_LIMIT)),
        );

        return $this->map($this->client->query('games', $body));
    }

    /**
     * The search term is embedded in a quoted Apicalypse string, so quotes,
     * backslashes, semicolons and control characters are removed.
     */
    private function sanitize(string $query): string
    {
        $clean = preg_replace('/["\\\\;\p{C}]+/u', ' ', $query) ?? '';
        $clean = preg_replace('/\s+/u', ' ', $clean) ?? '';

        return mb_substr(trim($clean), 0, self::MAX_QUERY_LENGTH);
    }

    /**
     * @param  list<array<mixed>>  $rows
     * @return list<CatalogGame>
     */
    private function map(array $rows): array
    {
        $games = [];

        foreach ($rows as $row) {
            $game = $this->mapper->toCatalogGame($row);

            if ($game !== null) {
                $games[] = $game;
            }
        }

        return $games;
    }
}
