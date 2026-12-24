import { useTranslation } from '@/lib/i18n';
import { cn } from '@/lib/utils';

/** The red stamp, off the sticker: it takes the place of the score. */
export default function AbandonedStamp({ className }: { className?: string }) {
    const { t } = useTranslation();

    return (
        <span
            className={cn(
                'inline-block shrink-0 rounded bg-stamp px-2.5 py-1 text-[15px] leading-snug font-bold text-white',
                className,
            )}
        >
            {t('library.statuses.abandoned')}
        </span>
    );
}
