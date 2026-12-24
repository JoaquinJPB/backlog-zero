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

// Desktop reaches it from the account key.
const PHONE_ONLY = ['profile'];

/** Desktop: words in the header, the current one underlined. */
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
        <nav aria-label={t('nav.main')} className="flex gap-7 max-lg:hidden">
            {items.map((item) => {
                const current = isCurrent(item, url, false);

                return (
                    <Link
                        key={item.key}
                        href={item.href}
                        aria-current={current ? 'page' : undefined}
                        className={cn(
                            'flex min-h-18 items-center border-y-[5px] border-t-transparent font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:-outline-offset-3',
                            current
                                ? 'border-b-gold'
                                : 'border-b-transparent text-ink-muted hover:text-ink',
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
            className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-panel pb-[env(safe-area-inset-bottom)] lg:hidden"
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
                                    '-mt-px flex h-16 flex-col items-center justify-center gap-1 border-t-4 text-xs font-bold select-none focus-visible:-outline-offset-3',
                                    current
                                        ? 'border-accent text-accent'
                                        : 'border-transparent text-ink-muted',
                                )}
                            >
                                <item.icon className="size-6" />
                                {item.shortLabel}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}

/** End of the header: sign-in for guests, avatar
 * and logout otherwise. */
export function AccountControls() {
    const { url, props } = usePage();
    const { auth, authProviders } = props;
    const { t } = useTranslation();

    if (auth.user === null) {
        return (
            <div className="flex items-center gap-2">
                {authProviders.map((provider) => (
                    // Plain <a>: OAuth needs a full-page redirect, not an Inertia visit.
                    <a
                        key={provider}
                        href={providerRedirect(provider).url}
                        className={buttonClass(
                            'primary',
                            'sm',
                            'max-[22.5rem]:px-2.5 max-[22.5rem]:text-sm',
                        )}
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
    const path = url.split('?')[0];
    const isCurrentProfile =
        user.username !== null && path === profileShow(user.username).url;
    const isCurrentSection = isCurrentProfile || path === settingsProfile().url;
    const handle = user.username !== null ? `@${user.username}` : user.name;

    return (
        <div className="flex min-w-0 items-center justify-between gap-1">
            <Link
                href={
                    user.username !== null
                        ? profileShow(user.username)
                        : settingsProfile()
                }
                aria-current={
                    isCurrentProfile ? 'page' : isCurrentSection || undefined
                }
                className={cn(
                    'relative flex min-h-11 min-w-0 items-center gap-2 rounded-md bg-accent p-1.5 pr-3.5 font-bold text-on-accent transition-colors duration-150 hover:bg-accent-strong max-lg:pr-1.5',
                    // Level with the underline of the sections beside it.
                    isCurrentSection &&
                        'after:absolute after:inset-x-0 after:-bottom-3.5 after:h-[5px] after:bg-gold max-lg:after:hidden',
                )}
            >
                <Avatar
                    url={user.avatar_url}
                    name={user.name}
                    className="rounded-[3px]"
                />
                <span className="min-w-0 truncate max-lg:sr-only">
                    {handle}
                </span>
            </Link>
            <Link
                href={logout()}
                as="button"
                className={cn(
                    iconButtonClass,
                    // Below lg it lives on your profile, once you have one.
                    user.username !== null && 'max-lg:hidden',
                )}
                title={t('auth.logout')}
            >
                <LogOutIcon className="size-[18px]" />
                <span className="sr-only">{t('auth.logout')}</span>
            </Link>
        </div>
    );
}
