import { Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import {
    AccountControls,
    DesktopNav,
    MobileTabBar,
} from '@/components/app-nav';
import FlashMessages from '@/components/flash-messages';
import { useTranslation } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { home } from '@/routes';

interface AppLayoutProps {
    children: ReactNode;
    /** Content width: `default` for pages, `narrow` for forms. */
    width?: 'default' | 'narrow';
    /** The page places `<FlashMessages />` itself, next to its form. */
    inlineFlash?: boolean;
}

const IGDB_URL = 'https://www.igdb.com';

export default function AppLayout({
    children,
    width = 'default',
    inlineFlash = false,
}: AppLayoutProps) {
    const { props } = usePage();
    const signedIn = props.auth.user !== null;

    return (
        <div className="flex min-h-dvh flex-col overflow-x-clip bg-ground text-ink">
            <Header name={props.name} />

            <main
                className={cn(
                    'mx-auto w-full flex-1 px-4 py-section md:px-8',
                    width === 'narrow' ? 'max-w-2xl' : 'max-w-[1200px]',
                )}
            >
                {!inlineFlash && <FlashMessages />}
                {children}
            </main>

            <Footer padded={signedIn} />
            <MobileTabBar />
        </div>
    );
}

function Header({ name }: { name: string }) {
    return (
        <header className="pt-[env(safe-area-inset-top)]">
            <div className="mx-auto max-w-[1200px] px-4 md:px-8">
                <div className="flex h-[70px] items-center justify-between gap-5 rule-b">
                    <Link
                        href={home()}
                        className="shrink-0 type-headline text-[2.2rem] leading-none whitespace-nowrap"
                    >
                        {name}
                    </Link>
                    <div className="flex h-full items-center gap-[clamp(12px,2vw,28px)]">
                        <DesktopNav />
                        <AccountControls />
                    </div>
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
                'mx-auto w-full max-w-[1200px] px-4 md:px-8',
                padded &&
                    'mb-[calc(4.25rem+env(safe-area-inset-bottom))] md:mb-0',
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
