import { Link, usePage } from '@inertiajs/react';
import Avatar from '@/components/avatar';
import { PlusIcon } from '@/components/icons';
import Rail from '@/components/rail';
import StickerLink from '@/components/sticker-link';
import { useTranslation } from '@/lib/i18n';
import { search } from '@/routes/games';
import { show as profileShow } from '@/routes/profile';
import type { User } from '@/types/auth';
import type { PlayingNowCard } from '@/types/library';

/**
 * The landing's "who is playing what": one group of stickers per person.
 * The viewer comes first, with their own games or, when they play nothing,
 * with an empty space that sends them to find one.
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
            // What sets the strip's width: stickers, not people.
            count={cards.reduce(
                (sum, card) => sum + card.games.length,
                showPrompt ? 1 : 0,
            )}
            className="gap-9"
        >
            {showPrompt && viewer !== null && <Prompt viewer={viewer} />}
            {cards.map((card) => (
                <Player key={card.user.id} card={card} />
            ))}
        </Rail>
    );
}

function Player({ card: { user, games } }: { card: PlayingNowCard }) {
    return (
        <li className="shrink-0 snap-start">
            <Link
                href={profileShow(user.username)}
                className="mb-2 flex min-h-11 w-fit items-center gap-2.5 font-bold decoration-2 underline-offset-4 hover:underline"
            >
                <Avatar url={user.avatar_url} name={user.name} />@
                {user.username}
            </Link>
            <ul className="flex gap-4">
                {games.map((game) => (
                    <li key={game.slug} className="w-37 sm:w-41">
                        <StickerLink game={game} />
                    </li>
                ))}
            </ul>
        </li>
    );
}

/** The viewer's group when they play nothing. */
function Prompt({ viewer }: { viewer: User }) {
    const { t } = useTranslation();

    return (
        <li className="shrink-0 snap-start">
            <p className="mb-2 flex min-h-11 items-center gap-2.5 font-bold">
                <Avatar url={viewer.avatar_url} name={viewer.name} />
                {viewer.username !== null ? `@${viewer.username}` : viewer.name}
            </p>
            <Link
                href={search()}
                className="group flex w-37 flex-col focus-visible:outline-offset-8 sm:w-41"
            >
                <span className="grid aspect-[278/388] place-items-center rounded-[7px] border-2 border-dashed border-line text-accent transition-colors duration-150 group-hover:border-accent">
                    <PlusIcon className="size-9" />
                </span>
                <span className="mt-3.5 text-[1.02rem] leading-tight font-bold decoration-2 underline-offset-4 group-hover:underline">
                    {t('welcome.playing.cta_title')}
                </span>
            </Link>
        </li>
    );
}
