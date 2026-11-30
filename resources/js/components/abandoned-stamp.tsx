import { useTranslation } from '@/lib/i18n';
import { cn } from '@/lib/utils';

type StampSize = 'md' | 'sm';

// `sm` keeps the stamp's size and ink but condenses the face, for slots
// where every pixel goes to the title (the landing's 72px strip cards).
const SIZES: Record<StampSize, string> = {
    md: 'px-1.5',
    sm: 'px-1 tracking-[0.04em] [font-stretch:75%]',
};

/** Abandoning never erases a game: it is struck and stamped. */
export default function AbandonedStamp({
    size = 'md',
    className,
}: {
    size?: StampSize;
    className?: string;
}) {
    const { t } = useTranslation();

    return (
        <span
            className={cn(
                'inline-block shrink-0 -rotate-3 rounded-[3px] border-2 border-red/80 py-px font-label text-[10px] leading-tight text-red',
                SIZES[size],
                className,
            )}
        >
            {t('library.statuses.abandoned')}
        </span>
    );
}

/** Title treatment that goes with the stamp. */
export const abandonedTitleClass =
    'text-ink-muted line-through decoration-red decoration-2';
