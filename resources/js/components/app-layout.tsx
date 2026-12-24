import { Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import {
    AccountControls,
    DesktopNav,
    MobileTabBar,
} from '@/components/app-nav';
import FlashMessages from '@/components/flash-messages';
import { useTranslation } from '@/lib/i18n';
import { containerClass } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { home } from '@/routes';

interface AppLayoutProps {
    /** What the page opens with, on the blue band under the header: its title
     * and whatever says the most about it. */
    band: ReactNode;
    children: ReactNode;
    /** Content width: `default` for pages, `narrow` for forms. */
    width?: 'default' | 'narrow';
    /** The page places `<FlashMessages />` itself, next to its form. */
    inlineFlash?: boolean;
    bandClassName?: string;
}

const IGDB_URL = 'https://www.igdb.com';

export default function AppLayout({
    band,
    children,
    width = 'default',
    inlineFlash = false,
    bandClassName,
}: AppLayoutProps) {
    const { props } = usePage();
    const signedIn = props.auth.user !== null;
    const widthClass = width === 'narrow' ? 'max-w-4xl' : 'max-w-[1440px]';

    return (
        <div className="flex min-h-dvh flex-col overflow-x-clip bg-ground text-ink">
            <Header name={props.name} />
            <main className="flex-1 pb-section">
                <div className="band">
                    <div
                        className={cn(
                            containerClass,
                            widthClass,
                            'pt-4 pb-8',
                            bandClassName,
                        )}
                    >
                        {band}
                    </div>
                </div>
                <div className={cn(containerClass, widthClass, 'pt-7')}>
                    {!inlineFlash && <FlashMessages />}
                    {children}
                </div>
            </main>
            <Footer padded={signedIn} />
            <MobileTabBar />
        </div>
    );
}

/** Name, sections and account in one row; below lg the sections move to the
 * tab bar. */
function Header({ name }: { name: string }) {
    return (
        <header className="band pt-[env(safe-area-inset-top)]">
            <div
                className={cn(
                    containerClass,
                    'flex min-h-16 max-w-[1440px] items-center gap-3 sm:gap-7 lg:min-h-18',
                )}
            >
                <Link
                    href={home()}
                    className="mr-auto shrink-0 type-headline text-2xl whitespace-nowrap max-[22.5rem]:text-xl"
                >
                    {name}
                </Link>
                <DesktopNav />
                <div className="min-w-0">
                    <AccountControls />
                </div>
            </div>
        </header>
    );
}

function Footer({ padded }: { padded: boolean }) {
    const { t } = useTranslation();
    const [before, after] = t('footer.igdb_attribution').split(':link');

    return (
        <footer
            className={cn(
                containerClass,
                'max-w-[1440px]',
                padded &&
                    'mb-[calc(4.25rem+env(safe-area-inset-bottom))] lg:mb-0',
            )}
        >
            <div className="py-6 text-sm text-ink-muted rule-t">
                {before}
                <a
                    href={IGDB_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline transition-colors hover:text-ink"
                >
                    IGDB.com
                </a>
                {after}
            </div>
        </footer>
    );
}
