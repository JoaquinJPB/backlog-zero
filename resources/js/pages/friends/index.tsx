import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/components/app-layout';
import Avatar from '@/components/avatar';
import { JournalIcon, LibraryIcon, UsersIcon } from '@/components/icons';
import { useTranslation } from '@/lib/i18n';
import { emptyClass, iconButtonClass, pageTitleClass } from '@/lib/ui';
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
        <AppLayout>
            <Head title={t('friends.title')} />
            <header className="flex items-end justify-between gap-4">
                <h1 className={pageTitleClass}>{t('friends.title')}</h1>
                <span className="type-headline text-[clamp(3.2rem,7vw,5rem)] leading-[0.85] text-accent">
                    {friends.length}
                </span>
            </header>
            <p className="mt-4 max-w-xl text-ink-muted">
                {t('friends.subtitle')}
            </p>

            {friends.length === 0 ? (
                <div className={cn(emptyClass, 'mt-8')}>
                    <UsersIcon className="size-9 text-ink" />
                    <p className="mt-4 max-w-sm">{t('friends.empty')}</p>
                </div>
            ) : (
                <ul
                    className="mt-section grid gap-x-14 gap-y-3 pt-9 rule-t md:grid-cols-2"
                    aria-label={tc('friends.count', friends.length)}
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
 * The row itself goes to the profile; the two buttons on the right jump
 * straight to the sections, so no menu has to be opened to pick one.
 */
function FriendRow({ friend }: { friend: Friend }) {
    const { t } = useTranslation();

    return (
        <li className="flex min-w-0 items-center gap-2">
            <Link
                href={profileOf(friend.username)}
                aria-label={t('friends.go_to_profile', { name: friend.name })}
                className="group flex min-w-0 flex-1 items-center gap-4 py-2"
            >
                <Avatar
                    url={friend.avatar_url}
                    name={friend.name}
                    className="size-14 border-4 border-paper text-xl"
                />
                <span className="min-w-0">
                    <span className="block truncate text-lg leading-snug font-bold decoration-2 underline-offset-4 group-hover:underline">
                        {friend.name}
                    </span>
                    <span className="block truncate text-[15px] text-ink-muted">
                        @{friend.username}
                    </span>
                </span>
            </Link>
            <span className="flex shrink-0 gap-1">
                <SectionButton
                    href={journalOf(friend.username).url}
                    label={t('friends.go_to_journal', { name: friend.name })}
                    icon={JournalIcon}
                />
                <SectionButton
                    href={libraryOf(friend.username).url}
                    label={t('friends.go_to_library', { name: friend.name })}
                    icon={LibraryIcon}
                />
            </span>
        </li>
    );
}

function SectionButton({
    href,
    label,
    icon: Icon,
}: {
    href: string;
    label: string;
    icon: typeof JournalIcon;
}) {
    return (
        <Link href={href} title={label} className={iconButtonClass}>
            <Icon className="size-6" />
            <span className="sr-only">{label}</span>
        </Link>
    );
}
