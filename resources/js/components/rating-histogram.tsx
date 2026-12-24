import { Link } from '@inertiajs/react';
import { formatScore } from '@/components/score';
import { useTranslation } from '@/lib/i18n';
import type { RouteDefinition } from '@/wayfinder';

const CHART_HEIGHT = 168;
/** One block per game while they fit at this height; smaller after that. */
const MAX_BLOCK = 28;
/** Below this a gap would eat the block: the column turns solid. */
const MIN_GAPPED_BLOCK = 5;
const GAP_SHARE = 1 / 7;

interface RatingHistogramProps {
    /** Ten counts: index 0 is rating 1, index 9 is rating 10. */
    histogram: number[];
    libraryHref: (rating: number) => RouteDefinition<'get'>;
}

/** Ratings as columns of stacked blocks, one per game. */
export default function RatingHistogram({
    histogram,
    libraryHref,
}: RatingHistogramProps) {
    const { t, tc } = useTranslation();
    const block = Math.min(MAX_BLOCK, CHART_HEIGHT / Math.max(...histogram, 1));

    return (
        <ol className="mt-6 grid grid-cols-10 gap-1.5 text-center font-bold tabular-nums">
            {histogram.map((count, index) => {
                const rating = index + 1;
                const score = formatScore(rating);

                return (
                    <li key={rating}>
                        {count > 0 ? (
                            // The whole column is the target, not just its
                            // blocks: a single game is a short stack.
                            <Link
                                href={libraryHref(rating)}
                                aria-label={tc(
                                    'profile.rating_bar_link',
                                    count,
                                    { score },
                                )}
                                title={t('profile.rating_bar', {
                                    score,
                                    count,
                                })}
                                className="group block"
                            >
                                <Column
                                    count={count}
                                    score={score}
                                    block={block}
                                />
                            </Link>
                        ) : (
                            <>
                                <span className="sr-only">
                                    {t('profile.rating_bar', { score, count })}
                                </span>
                                <Column
                                    count={count}
                                    score={score}
                                    block={block}
                                />
                            </>
                        )}
                    </li>
                );
            })}
        </ol>
    );
}

interface ColumnProps {
    count: number;
    score: string;
    /** Height of one game, its gap included, in px. */
    block: number;
}

function Column({ count, score, block }: ColumnProps) {
    const gap = block < MIN_GAPPED_BLOCK ? 0 : block * GAP_SHARE;

    return (
        <span aria-hidden="true" className="block">
            <span
                className="flex flex-col justify-end border-b-2 border-line"
                // Room for the count above the tallest column.
                style={{ height: CHART_HEIGHT + 28 }}
            >
                {count > 0 && (
                    <>
                        <span className="text-[15px] text-ink-muted group-hover:text-ink">
                            {count}
                        </span>
                        <span
                            className="block"
                            style={{
                                height: count * block,
                                backgroundImage: `repeating-linear-gradient(to top, var(--color-accent) 0 ${block - gap}px, transparent 0 ${block}px)`,
                            }}
                        />
                    </>
                )}
            </span>
            <span className="mt-1.5 block group-hover:text-accent">
                {score}
            </span>
        </span>
    );
}
