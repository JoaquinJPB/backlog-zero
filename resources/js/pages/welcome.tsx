import { Head } from '@inertiajs/react';
import AppLayout from '@/components/app-layout';
import UpcomingCarousel from '@/components/upcoming-carousel';
import { useTranslation } from '@/lib/i18n';
import type { UpcomingGame } from '@/types/games';

interface WelcomeProps {
    upcoming: UpcomingGame[];
}

// The landing is the upcoming releases strip; the carousel's heading is the page's h1.
export default function Welcome({ upcoming }: WelcomeProps) {
    const { t } = useTranslation();

    return (
        <AppLayout>
            <Head title={t('welcome.title')} />
            <UpcomingCarousel games={upcoming} />
        </AppLayout>
    );
}
