import { Link, usePage } from '@inertiajs/react';
import type { ComponentType, SVGProps } from 'react';
import Avatar from '@/components/avatar';
import {
    HomeIcon,
    JournalIcon,
    LibraryIcon,
    LogOutIcon,
    SearchIcon,
    UserIcon,
} from '@/components/icons';
import { useTranslation } from '@/lib/i18n';
import { buttonClass, iconButtonClass } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { home, logout } from '@/routes';
import { redirect as providerRedirect } from '@/routes/auth';
import { index as friendsIndex } from '@/routes/friends';
import { search } from '@/routes/games';
import { index as journalIndex } from '@/routes/journal';
import { index as libraryIndex } from '@/routes/library';
import { show as profileShow } from '@/routes/profile';
import { profile as settingsProfile } from '@/routes/settings';

interface NavItem {
    key: string;
    href: string;
    /** URL prefixes that mark this item as current. */
    match: string[];
    /** Extra prefixes for the phone, where Amigos hangs from the profile. */
    phoneMatch?: string[];
    label: string;
    shortLabel: string;
    /** Items without one are not in the phone's tab bar. */
    icon?: ComponentType<SVGProps<SVGSVGElement>>;
}

function useNavItems(): NavItem[] {
    const { auth } = usePage().props;
    const { t } = useTranslation();

    if (auth.user === null) {
        return [];
    }

    const profileHref =
        auth.user.username !== null
            ? profileShow(auth.user.username).url
            : settingsProfile().url;

    return [
        {
            key: 'home',
            href: home().url,
            match: [],
            label: t('nav.home'),
            shortLabel: t('nav.home'),
            icon: HomeIcon,
        },
        {
            key: 'search',
            href: search().url,
            match: ['/games'],
            label: t('games.search.nav'),
            shortLabel: t('nav.search_short'),
            icon: SearchIcon,
        },
        {
            key: 'library',
            href: libraryIndex().url,
            match: [libraryIndex().url],
            label: t('library.nav'),
            shortLabel: t('nav.library_short'),
            icon: LibraryIcon,
        },
        {
            key: 'journal',
            href: journalIndex().url,
            match: [journalIndex().url],
            label: t('journal.nav'),
            shortLabel: t('journal.nav'),
            icon: JournalIcon,
        },
        {
            key: 'friends',
            href: friendsIndex().url,
            match: [friendsIndex().url],
            label: t('friends.nav'),
            shortLabel: t('friends.nav'),
        },
        {
            key: 'profile',
            href: profileHref,
            // Only your own: another user's /u/ pages are reached from Amigos.
            match: [profileHref, settingsProfile().url],
            phoneMatch: [friendsIndex().url],
            label: t('nav.profile'),
            shortLabel: t('nav.profile'),
            icon: UserIcon,
        },
    ];
}

function isCurrent(item: NavItem, url: string, onPhone: boolean): boolean {
    const path = url.split('?')[0];

    if (item.key === 'home') {
        return path === item.href;
    }

    const prefixes = onPhone
        ? [...item.match, ...(item.phoneMatch ?? [])]
        : item.match;

    return prefixes.some((prefix) => path.startsWith(prefix));
}

// Desktop reaches these from the wordmark and the avatar.
const PHONE_ONLY = ['home', 'profile'];

/** Desktop: plain words on the header's line, the current one underlined. */
export function DesktopNav() {
    const { url } = usePage();
    const { t } = useTranslation();
    const items = useNavItems().filter(
        (item) => !PHONE_ONLY.includes(item.key),
    );

    if (items.length === 0) {
        return null;
    }

    return (
        <nav
            aria-label={t('nav.main')}
            className="hidden h-full items-stretch gap-[clamp(12px,2vw,28px)] md:flex"
        >
            {items.map((item) => {
                const current = isCurrent(item, url, false);

                return (
                    <Link
                        key={item.key}
                        href={item.href}
                        aria-current={current ? 'page' : undefined}
                        className={cn(
                            'flex items-center border-b-4 pt-1 font-bold whitespace-nowrap transition-colors duration-150',
                            current
                                ? 'border-accent'
                                : 'border-transparent hover:border-line',
                        )}
                    >
                        {item.label}
                    </Link>
                );
            })}
        </nav>
    );
}

/** Phone: a fixed tab bar, the way installed apps do it. */
export function MobileTabBar() {
    const { url } = usePage();
    const { t } = useTranslation();
    const items = useNavItems();

    if (items.length === 0) {
        return null;
    }

    return (
        <nav
            aria-label={t('nav.main')}
            className="fixed inset-x-0 bottom-0 z-40 bg-ground pb-[env(safe-area-inset-bottom)] rule-t md:hidden"
        >
            <ul className="mx-auto grid max-w-md grid-cols-5">
                {items.map((item) => {
                    if (item.icon === undefined) {
                        return null;
                    }

                    const current = isCurrent(item, url, true);

                    return (
                        <li key={item.key}>
                            <Link
                                href={item.href}
                                aria-current={current ? 'page' : undefined}
                                className={cn(
                                    'flex h-16 flex-col items-center justify-center gap-1 text-xs select-none focus-visible:-outline-offset-3',
                                    current
                                        ? 'font-extrabold text-ink'
                                        : 'font-bold text-ink-muted',
                                )}
                            >
                                <item.icon
                                    className={cn(
                                        'size-6',
                                        current && 'text-accent',
                                    )}
                                />
                                {item.shortLabel}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}

/** Right side of the header: sign-in for guests, avatar + logout otherwise. */
export function AccountControls() {
    const { auth, authProviders } = usePage().props;
    const { t } = useTranslation();

    if (auth.user === null) {
        return (
            <div className="flex items-center gap-2">
                {authProviders.map((provider) => (
                    // Plain <a>: OAuth needs a full-page redirect, not an Inertia visit.
                    <a
                        key={provider}
                        href={providerRedirect(provider).url}
                        className={buttonClass('primary', 'sm')}
                    >
                        {t('auth.login_with', {
                            provider: t(`providers.${provider}`),
                        })}
                    </a>
                ))}
            </div>
        );
    }

    const { user } = auth;
    const handle = user.username !== null ? `@${user.username}` : user.name;

    return (
        <div className="flex items-center gap-1">
            <Link
                href={
                    user.username !== null
                        ? profileShow(user.username)
                        : settingsProfile()
                }
                className="flex min-h-11 items-center gap-2.5 font-bold decoration-2 hover:underline"
            >
                <Avatar url={user.avatar_url} name={user.name} />
                <span className="hidden max-w-[16ch] truncate md:inline">
                    {handle}
                </span>
            </Link>
            <Link
                href={logout()}
                as="button"
                className={cn(iconButtonClass, 'max-md:hidden')}
                title={t('auth.logout')}
            >
                <LogOutIcon className="size-[18px]" />
                <span className="sr-only">{t('auth.logout')}</span>
            </Link>
        </div>
    );
}
