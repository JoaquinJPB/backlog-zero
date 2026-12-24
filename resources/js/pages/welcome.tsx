import { Head, usePage } from '@inertiajs/react';
import AppLayout from '@/components/app-layout';
import FlashMessages from '@/components/flash-messages';
import PlayingNowStrip from '@/components/playing-now-strip';
import RecentlyFinishedStrip from '@/components/recently-finished-strip';
import UpcomingCarousel, { UpcomingGrid } from '@/components/upcoming-carousel';
import UpcomingWishlistStrip from '@/components/upcoming-wishlist-strip';
import SectionHeading from '@/components/section-heading';
import { useTranslation } from '@/lib/i18n';
import { pageTitleClass } from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { UpcomingGame } from '@/types/games';
import type {
    PlayingNowCard,
    RecentlyFinishedEntry,
    UpcomingWishlistGame,
} from '@/types/library';

interface WelcomeProps {
    upcoming: UpcomingGame[];
    /** Null for guests: they never see library data. */
    playingNow: PlayingNowCard[] | null;
    /** Null for guests; the viewer's wishlist games out in the next 90
     * days, soonest first. */
    upcomingWishlist: UpcomingWishlistGame[] | null;
    /** Null for guests; what everyone finished or abandoned lately,
     * latest first, max 20. */
    recentlyFinished: RecentlyFinishedEntry[] | null;
}

const RELEASES_ID = 'releases';

// Guests get what the app is on the band, and the releases on a full grid that
// starts on it.
// Signed-in users go straight to the group: who plays what on the band, who
// finished what, then the releases beside their own upcoming wishlist games.
// Their h1 is visually hidden.
export default function Welcome({
    upcoming,
    playingNow,
    upcomingWishlist,
    recentlyFinished,
}: WelcomeProps) {
    const { t } = useTranslation();
    const guest = usePage().props.auth.user === null;
    // Nothing of theirs coming soon: no section at all, not an empty one.
    const wished = upcomingWishlist !== null && upcomingWishlist.length > 0;

    return (
        <AppLayout
            // The guest's grid is pulled up over the band: a message above it
            // would end up under the stickers.
            inlineFlash={guest}
            bandClassName={
                guest ? 'pt-8 pb-36 md:pt-12 md:pb-44' : 'lg:pt-2 lg:pb-5'
            }
            band={
                guest ? (
                    <>
                        <FlashMessages />
                        <h1
                            className={cn(
                                pageTitleClass,
                                'text-balance lg:text-6xl',
                            )}
                        >
                            {t('app.tagline')}
                        </h1>
                        <SectionHeading
                            id={RELEASES_ID}
                            subtitle={t('welcome.upcoming.subtitle')}
                            className="mt-7 md:mt-10"
                        >
                            {t('welcome.upcoming.title')}
                        </SectionHeading>
                    </>
                ) : (
                    <>
                        <h1 className="sr-only">{t('welcome.title')}</h1>
                        {playingNow !== null && (
                            <PlayingNowStrip cards={playingNow} />
                        )}
                    </>
                )
            }
        >
            <Head title={t('welcome.title')} />
            {guest ? (
                <UpcomingGrid
                    games={upcoming}
                    labelledBy={RELEASES_ID}
                    className="-mt-38 md:-mt-46"
                />
            ) : (
                <div className="space-y-7 lg:space-y-4">
                    {recentlyFinished !== null && (
                        <RecentlyFinishedStrip entries={recentlyFinished} />
                    )}
                    <div
                        className={cn(
                            'grid gap-x-10 gap-y-7',
                            wished && 'lg:grid-cols-[minmax(0,1fr)_26rem]',
                        )}
                    >
                        <div className="min-w-0">
                            <UpcomingCarousel games={upcoming} />
                        </div>
                        {wished && (
                            <div className="min-w-0">
                                <UpcomingWishlistStrip
                                    games={upcomingWishlist}
                                />
                            </div>
                        )}
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
