import { TrophyIcon } from '@/components/icons';
import { useTranslation } from '@/lib/i18n';
import { cn } from '@/lib/utils';

interface CompletedBadgeProps {
    /** `inline` sits in a line of small print; `label` is the game page's. */
    variant?: 'inline' | 'label';
    className?: string;
}

/** The 100% mark in words: the foil alone doesn't say what it means. */
export default function CompletedBadge({
    variant = 'inline',
    className,
}: CompletedBadgeProps) {
    const { t } = useTranslation();
    const label = t('library.completed_badge');

    if (variant === 'label') {
        return (
            <span
                className={cn(
                    'inline-flex h-[34px] items-center gap-2 rounded-md bg-print px-3 font-bold text-white',
                    className,
                )}
            >
                <TrophyIcon filled className="size-4.5 text-accent" />
                {label}
            </span>
        );
    }

    return (
        <span
            title={label}
            className={cn(
                'inline-flex items-center gap-1 font-bold whitespace-nowrap text-accent',
                className,
            )}
        >
            <TrophyIcon filled className="size-4" />
            <span aria-hidden="true">{t('library.completed_label')}</span>
            <span className="sr-only">{label}</span>
        </span>
    );
}
