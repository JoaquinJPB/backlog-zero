import { cn } from '@/lib/utils';

interface AvatarProps {
    url: string | null;
    name: string;
    className?: string;
}

/** Decorative: the name is always written next to it. */
export default function Avatar({ url, name, className }: AvatarProps) {
    if (url === null) {
        return (
            <span
                aria-hidden="true"
                className={cn(
                    'grid size-8 shrink-0 place-items-center rounded-full bg-ink font-extrabold text-print',
                    className,
                )}
            >
                {name.charAt(0).toUpperCase()}
            </span>
        );
    }

    return (
        <img
            src={url}
            alt=""
            referrerPolicy="no-referrer"
            className={cn(
                'size-8 shrink-0 rounded-full bg-ink object-cover',
                className,
            )}
        />
    );
}
