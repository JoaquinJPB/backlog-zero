import { Head } from '@inertiajs/react';
import AppLayout from '@/components/app-layout';
import PlayingNowStrip from '@/components/playing-now-strip';
import UpcomingCarousel from '@/components/upcoming-carousel';
import { useTranslation } from '@/lib/i18n';
import type { UpcomingGame } from '@/types/games';
import type { PlayingNowCard } from '@/types/library';

interface WelcomeProps {
    upcoming: UpcomingGame[];
    /** Null for guests: they never see library data. */
    playingNow: PlayingNowCard[] | null;
}

// The landing is the upcoming releases strip. Signed-in users get a smaller
// "who plays what" strip above it. Both sections use h2 headings, so the
// page's h1 is visually hidden and comes before them.
export default function Welcome({ upcoming, playingNow }: WelcomeProps) {
    const { t } = useTranslation();

    return (
        <AppLayout>
            <Head title={t('welcome.title')} />
            <h1 className="sr-only">{t('welcome.title')}</h1>
            {playingNow !== null && <PlayingNowStrip cards={playingNow} />}
            <UpcomingCarousel games={upcoming} />
        </AppLayout>
    );
}
