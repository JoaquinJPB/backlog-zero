import { useId } from 'react';
import { formatScore, scoreClass } from '@/components/score';
import { useTranslation } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const RATINGS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

interface RatingInputProps {
    value: number | null;
    onChange: (value: number | null) => void;
}

/**
 * Ten numbered keys, one per point: radio buttons, so arrow keys work. The
 * chosen one looks like the block it will put on the sticker.
 */
export default function RatingInput({ value, onChange }: RatingInputProps) {
    const { t } = useTranslation();
    const name = useId();

    return (
        <div>
            <div
                role="radiogroup"
                aria-label={t('library.rating_label')}
                className="grid w-full max-w-xl grid-cols-5 gap-1.5 sm:grid-cols-10"
            >
                {RATINGS.map((rating) => (
                    <label
                        key={rating}
                        className={cn(
                            'grid h-12 cursor-pointer place-items-center rounded-md border-[1.5px] type-headline text-2xl transition-[background-color,border-color,color,transform] duration-150 ease-out select-none active:scale-[0.95] has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus',
                            value === rating
                                ? cn(
                                      // Yellow alone fades on white.
                                      rating === 10
                                          ? 'border-ink'
                                          : 'border-transparent',
                                      scoreClass(rating),
                                  )
                                : 'border-edge hover:border-ink hover:bg-ink/6',
                        )}
                    >
                        <input
                            type="radio"
                            name={name}
                            value={rating}
                            checked={value === rating}
                            onChange={() => onChange(rating)}
                            aria-label={t('library.rating_value', {
                                score: formatScore(rating),
                            })}
                            className="sr-only"
                        />
                        <span aria-hidden="true">{formatScore(rating)}</span>
                    </label>
                ))}
            </div>
            <div className="mt-1 flex min-h-11 items-center">
                {value === null ? (
                    <span className="text-[15px] text-ink-muted">
                        {t('library.rating_none')}
                    </span>
                ) : (
                    <button
                        type="button"
                        onClick={() => onChange(null)}
                        className="min-h-11 text-[15px] font-bold text-ink-muted underline decoration-1 transition-colors hover:text-ink"
                    >
                        {t('library.rating_clear')}
                    </button>
                )}
            </div>
        </div>
    );
}
