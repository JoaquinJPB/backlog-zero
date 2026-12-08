import type { GameSummary } from '@/types/games';

// Mirrors App\Domain\Library\Enums\GameStatus, in case order.
export const GAME_STATUSES = [
    'playing',
    'finished',
    'abandoned',
    'backlog',
    'wishlist',
] as const;

export type GameStatus = (typeof GAME_STATUSES)[number];

// Mirrors App\Domain\Library\Enums\LibrarySort, in menu order.
export const LIBRARY_SORTS = [
    'recent',
    'added',
    'started',
    'finished',
    'rating',
    'title',
    'release',
] as const;

export type LibrarySort = (typeof LIBRARY_SORTS)[number];

export const DEFAULT_LIBRARY_SORT: LibrarySort = 'recent';

// Mirrors App\Domain\Library\Enums\SortDirection.
export type SortDirection = 'asc' | 'desc';

// Mirrors App\Domain\Library\Enums\LibrarySort::defaultDirections(): the
// direction each criterion takes when the URL has no ?dir=.
export type SortDefaults = Record<LibrarySort, SortDirection>;

// Mirrors App\Http\Resources\Library\LibraryEntryResource.
export interface LibraryEntry {
    id: number;
    status: GameStatus;
    /** 1-10: half stars. */
    rating: number | null;
    /** 100%: every achievement. */
    completed: boolean;
    platform_id: number | null;
    platform?: string | null;
    started_on: string | null;
    finished_on: string | null;
    game?: GameSummary;
}

export interface PlatformOption {
    id: number;
    name: string;
}

// Mirrors App\Domain\Library\Enums\GameStatus::allowsFinishDate().
export function allowsFinishDate(status: GameStatus): boolean {
    return status === 'finished' || status === 'abandoned';
}

// Mirrors App\Domain\Library\Enums\GameStatus::played(): games you actually
// played (not the backlog, not the wishlist).
export const PLAYED_STATUSES: readonly GameStatus[] = [
    'playing',
    'finished',
    'abandoned',
];

export function isPlayed(status: GameStatus): boolean {
    return PLAYED_STATUSES.includes(status);
}

// Mirrors App\Domain\Library\Enums\GameStatus::allowsCompletion(),
// ::allowsRating() and ::allowsStartDate(): a game you haven't touched has no
// 100%, no rating and no start date.
export const allowsCompletion = isPlayed;
export const allowsRating = isPlayed;
export const allowsStartDate = isPlayed;

// Mirrors App\Http\Resources\Library\PlayingNowResource.
export interface PlayingNowCard {
    user: {
        id: number;
        username: string;
        name: string;
        avatar_url: string | null;
    };
    /** 1 to 5, most recently started first; never empty (users playing
     * nothing get no card). */
    games: Array<{
        slug: string;
        name: string;
        cover_image_id: string | null;
    }>;
}

// Mirrors App\Http\Resources\Library\UpcomingWishlistGameResource.
export interface UpcomingWishlistGame {
    slug: string;
    name: string;
    cover_image_id: string | null;
    /** YYYY-MM-DD: IGDB's UTC day, a plain calendar date. */
    release_date: string;
    /** Whole days from today in the users' timezone, 0 (out today) to 90.
     * Computed by the server; don't recompute it in the browser. */
    days_until: number;
}

// Mirrors App\Http\Resources\Library\RecentlyFinishedResource.
export interface RecentlyFinishedEntry {
    /** Same public profile fields as PlayingNowResource. */
    user: PlayingNowCard['user'];
    game: PlayingNowCard['games'][number];
    /** Only games with a finish date reach this list. */
    status: Extract<GameStatus, 'finished' | 'abandoned'>;
    /** 1-10: half stars; null when unrated. */
    rating: number | null;
    /** 100%: every achievement. */
    completed: boolean;
    platform: string | null;
    /** YYYY-MM-DD, never in the future. */
    finished_on: string;
    /** Whole days since the finish date in the users' timezone, 0 = today.
     * Computed by the server; don't recompute it in the browser. */
    days_ago: number;
}

// Mirrors App\Http\Resources\Library\GamePlayerResource.
export interface GamePlayer {
    /** Same public profile fields as PlayingNowResource. */
    user: PlayingNowCard['user'];
    /** Only played entries are listed (backlog and wishlist are counted). */
    status: Extract<GameStatus, 'playing' | 'finished' | 'abandoned'>;
    /** 1-10: half stars; null when unrated. */
    rating: number | null;
    /** 100%: every achievement. */
    completed: boolean;
    platform: string | null;
    /** YYYY-MM-DD. */
    started_on: string | null;
    /** YYYY-MM-DD; only finished and abandoned entries have one. */
    finished_on: string | null;
}

// Mirrors App\Http\Resources\Library\GamePlayersResource.
export interface GamePlayers {
    summary: {
        /** Mean of the ratings, abandoned games left out; null when nobody
         * rated it. A JSON number, so 9.0 arrives as 9. */
        average_rating: number | null;
        rated_count: number;
        backlog_count: number;
        wishlist_count: number;
    };
    /** Viewer first, then finished, playing, abandoned; rating desc. Sorted
     * by the server; don't re-sort it. */
    entries: GamePlayer[];
}

// Mirrors App\Domain\Library\Data\LibraryImportResult::toArray(): the
// `libraryImport` flash after a CSV import.
export interface LibraryImportResult {
    imported: number;
    skipped: number;
    /** The first 50 row errors; line 1 is the header. */
    errors: Array<{ line: number; message: string }>;
    /** Total row errors; may exceed errors.length. */
    error_count: number;
    /** Rows without igdb_id, imported by exact IGDB name; the first 50. */
    matches: Array<{
        line: number;
        title: string;
        game: string;
        year: number | null;
    }>;
}
