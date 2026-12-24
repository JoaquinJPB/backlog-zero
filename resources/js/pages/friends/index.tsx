import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/components/app-layout';
import Avatar from '@/components/avatar';
import { JournalIcon, LibraryIcon, UsersIcon } from '@/components/icons';
import { useTranslation } from '@/lib/i18n';
import { buttonClass, emptyClass, pageTitleClass, rowClass } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { show as journalOf } from '@/routes/journal';
import { show as libraryOf } from '@/routes/library';
import { show as profileOf } from '@/routes/profile';

interface Friend {
    name: string;
    username: string;
    avatar_url: string | null;
}

export default function FriendsPage({ friends }: { friends: Friend[] }) {
    const { t, tc } = useTranslation();

    return (
        <AppLayout
            band={
                <>
                    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                        <h1 className={pageTitleClass}>{t('friends.title')}</h1>
                        {friends.length > 0 && (
                            <p className="type-headline text-2xl">
                                {tc('friends.count', friends.length)}
                            </p>
                        )}
                    </div>
                    <p className="mt-3 max-w-[65ch] text-ink-muted">
                        {t('friends.subtitle')}
                    </p>
                </>
            }
        >
            <Head title={t('friends.title')} />

            {friends.length === 0 ? (
                <div className={emptyClass}>
                    <UsersIcon className="size-9 text-ink" />
                    <p className="mt-4 max-w-sm">{t('friends.empty')}</p>
                </div>
            ) : (
                <ul
                    className="grid gap-3.5 xl:grid-cols-2"
                    aria-label={t('friends.title')}
                >
                    {friends.map((friend) => (
                        <FriendRow key={friend.username} friend={friend} />
                    ))}
                </ul>
            )}
        </AppLayout>
    );
}

/**
 * A person, a line: the name goes to the profile and the two buttons jump
 * straight to the sections, so no menu has to be opened.
 */
function FriendRow({ friend }: { friend: Friend }) {
    const { t } = useTranslation();

    return (
        <li
            className={cn(
                rowClass,
                'items-center justify-between gap-x-4 gap-y-3 p-3 max-sm:flex-wrap sm:pr-5',
            )}
        >
            <Link
                href={profileOf(friend.username)}
                aria-label={t('friends.go_to_profile', { name: friend.name })}
                className="group flex min-w-0 flex-1 items-center gap-4 max-sm:basis-full"
            >
                <Avatar
                    url={friend.avatar_url}
                    name={friend.name}
                    className="size-14 rounded-sm text-2xl sm:size-18"
                />
                <span className="min-w-0">
                    <span className="block type-headline text-2xl wrap-anywhere group-hover:underline">
                        {friend.name}
                    </span>
                    <span className="mt-1 block truncate text-ink-muted">
                        @{friend.username}
                    </span>
                </span>
            </Link>
            <div className="flex gap-2 max-sm:flex-1">
                <SectionLink
                    href={journalOf(friend.username).url}
                    label={t('friends.go_to_journal', { name: friend.name })}
                    icon={JournalIcon}
                >
                    {t('journal.nav')}
                </SectionLink>
                <SectionLink
                    href={libraryOf(friend.username).url}
                    label={t('friends.go_to_library', { name: friend.name })}
                    icon={LibraryIcon}
                >
                    {t('nav.library_short')}
                </SectionLink>
            </div>
        </li>
    );
}

function SectionLink({
    href,
    label,
    icon: Icon,
    children,
}: {
    href: string;
    label: string;
    icon: typeof JournalIcon;
    children: string;
}) {
    return (
        <Link
            href={href}
            title={label}
            className={buttonClass('secondary', 'sm', 'max-sm:flex-1')}
        >
            <Icon className="size-5" />
            <span aria-hidden="true">{children}</span>
            <span className="sr-only">{label}</span>
        </Link>
    );
}
