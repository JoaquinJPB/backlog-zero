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
                    'sheet grid size-8 shrink-0 place-items-center rounded-full bg-pale font-bold text-accent',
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
                'size-8 shrink-0 rounded-full bg-pale object-cover',
                className,
            )}
        />
    );
}
