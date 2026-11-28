import type { GameSummary } from '@/types/games';

export const GAME_STATUSES = [
    'playing',
    'finished',
    'abandoned',
    'backlog',
] as const;

export type GameStatus = (typeof GAME_STATUSES)[number];

// Mirrors App\Domain\Library\Enums\LibrarySort, in menu order.
export const LIBRARY_SORTS = [
    'recent',
    'added',
    'started-desc',
    'started-asc',
    'finished-desc',
    'finished-asc',
    'rating-desc',
    'rating-asc',
    'title-asc',
    'title-desc',
    'release-desc',
    'release-asc',
] as const;

export type LibrarySort = (typeof LIBRARY_SORTS)[number];

export const DEFAULT_LIBRARY_SORT: LibrarySort = 'recent';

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

export function allowsFinishDate(status: GameStatus): boolean {
    return status === 'finished' || status === 'abandoned';
}
