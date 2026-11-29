import { Head } from '@inertiajs/react';
import AppLayout from '@/components/app-layout';
import PlayingNowStrip from '@/components/playing-now-strip';
import UpcomingCarousel from '@/components/upcoming-carousel';
import UpcomingWishlistStrip from '@/components/upcoming-wishlist-strip';
import { useTranslation } from '@/lib/i18n';
import type { UpcomingGame } from '@/types/games';
import type { PlayingNowCard, UpcomingWishlistGame } from '@/types/library';

interface WelcomeProps {
    upcoming: UpcomingGame[];
    /** Null for guests: they never see library data. */
    playingNow: PlayingNowCard[] | null;
    /** Null for guests; the viewer's wishlist games out in the next 90
     * days, soonest first. */
    upcomingWishlist: UpcomingWishlistGame[] | null;
}

// The landing is the upcoming releases strip. Signed-in users get a smaller
// "who plays what" strip above it and their own upcoming wishlist games
// below it. Every section uses an h2 heading, so the page's h1 is visually
// hidden and comes before them.
export default function Welcome({
    upcoming,
    playingNow,
    upcomingWishlist,
}: WelcomeProps) {
    const { t } = useTranslation();

    return (
        <AppLayout>
            <Head title={t('welcome.title')} />
            <h1 className="sr-only">{t('welcome.title')}</h1>
            {playingNow !== null && <PlayingNowStrip cards={playingNow} />}
            <UpcomingCarousel games={upcoming} />
            {upcomingWishlist !== null && (
                <UpcomingWishlistStrip games={upcomingWishlist} />
            )}
        </AppLayout>
    );
}
