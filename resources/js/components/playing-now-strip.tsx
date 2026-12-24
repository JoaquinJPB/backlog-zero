import { Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import Avatar from '@/components/avatar';
import { PlusIcon } from '@/components/icons';
import Rail from '@/components/rail';
import StickerLink from '@/components/sticker-link';
import { useTranslation } from '@/lib/i18n';
import { search } from '@/routes/games';
import { show as profileShow } from '@/routes/profile';
import type { User } from '@/types/auth';
import type { PlayingNowCard } from '@/types/library';

// Eight to a row on a wide desktop; on a phone the third one peeks in.
const ITEM_CLASS =
    'flex w-36 shrink-0 snap-start flex-col xl:w-[max(9rem,calc((100%-8.75rem)/8))]';
const PERSON_CLASS = 'mb-1 flex min-h-11 items-center gap-2 font-bold';

/**
 * The landing's "who is playing what": a sticker per game, its player over
 * it. The viewer comes first, with their own games or, when they play
 * nothing, with an empty place that sends them to find one.
 */
export default function PlayingNowStrip({
    cards,
}: {
    cards: PlayingNowCard[];
}) {
    const { t } = useTranslation();
    const { auth } = usePage().props;
    const viewer = auth.user;
    const showPrompt = viewer !== null && cards[0]?.user.id !== viewer.id;

    if (cards.length === 0 && !showPrompt) {
        return null;
    }

    return (
        <Rail
            title={t('welcome.playing.title')}
            previousLabel={t('welcome.playing.previous')}
            nextLabel={t('welcome.playing.next')}
            count={cards.reduce(
                (sum, card) => sum + card.games.length,
                showPrompt ? 1 : 0,
            )}
            className="mt-0 pt-0 pb-1.5 sm:gap-5"
        >
            {showPrompt && viewer !== null && <Prompt viewer={viewer} />}
            {cards.flatMap(({ user, games }) =>
                games.map((game) => (
                    <li key={`${user.id}-${game.slug}`} className={ITEM_CLASS}>
                        <Link
                            href={profileShow(user.username)}
                            className={`${PERSON_CLASS} hover:underline`}
                        >
                            <Person user={user}>@{user.username}</Person>
                        </Link>
                        <StickerLink game={game} className="h-auto flex-1" />
                    </li>
                )),
            )}
        </Rail>
    );
}

function Person({
    user,
    children,
}: {
    user: Pick<User, 'name' | 'avatar_url'>;
    children: ReactNode;
}) {
    return (
        <>
            <Avatar
                url={user.avatar_url}
                name={user.name}
                className="size-7 text-sm"
            />
            <span className="min-w-0 truncate">{children}</span>
        </>
    );
}

/** The viewer's place when they play nothing. */
function Prompt({ viewer }: { viewer: User }) {
    const { t } = useTranslation();

    return (
        <li className={ITEM_CLASS}>
            <p className={PERSON_CLASS}>
                <Person user={viewer}>
                    {viewer.username !== null
                        ? `@${viewer.username}`
                        : viewer.name}
                </Person>
            </p>
            <Link
                href={search()}
                className="grid flex-1 place-content-center justify-items-center gap-3 rounded-md border-2 border-dashed border-edge px-3 py-10 text-center font-bold transition-colors duration-150 hover:border-ink hover:bg-ink/10"
            >
                <PlusIcon className="size-9" />
                {t('welcome.playing.cta_title')}
            </Link>
        </li>
    );
}
