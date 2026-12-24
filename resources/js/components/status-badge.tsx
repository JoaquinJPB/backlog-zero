import { useTranslation } from '@/lib/i18n';
import type { GameStatus } from '@/types/library';

/** The status label of the game page. */
export default function StatusBadge({ status }: { status: GameStatus }) {
    const { t } = useTranslation();

    return (
        <span className="inline-flex h-[34px] items-center rounded-md bg-print px-3 font-bold text-white">
            {t(`library.statuses.${status}`)}
        </span>
    );
}
