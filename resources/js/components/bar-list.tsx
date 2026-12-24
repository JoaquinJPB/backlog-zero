import { Link } from '@inertiajs/react';
import type { RouteDefinition } from '@/wayfinder';

export interface BarItem {
    key: string | number;
    label: string;
    count: number;
    /** The count with its unit ("12 juegos"), for screen readers. */
    countLabel: string;
    /** Makes the row a link; `linkLabel` is its accessible name. */
    href?: RouteDefinition<'get'>;
    linkLabel?: string;
}

/** Counts as horizontal bars, all measured against the largest one. */
export default function BarList({ items }: { items: BarItem[] }) {
    const max = Math.max(...items.map((item) => item.count), 1);

    return (
        <ol className="mt-5 grid gap-3.5">
            {items.map((item) => (
                <li key={item.key}>
                    {item.href === undefined ? (
                        <Bar item={item} max={max} />
                    ) : (
                        <Link
                            href={item.href}
                            aria-label={item.linkLabel}
                            className="group block"
                        >
                            <Bar item={item} max={max} />
                        </Link>
                    )}
                </li>
            ))}
        </ol>
    );
}

function Bar({ item, max }: { item: BarItem; max: number }) {
    return (
        <>
            <span className="relative flex justify-between gap-4 font-bold">
                <span className="min-w-0 truncate decoration-2 underline-offset-4 group-hover:underline">
                    {item.label}
                </span>
                <span aria-hidden="true" className="tabular-nums">
                    {item.count}
                </span>
                <span className="sr-only">{item.countLabel}</span>
            </span>
            <span
                aria-hidden="true"
                className="mt-1.5 block h-3 origin-left rounded-[3px] bg-accent"
                style={{ width: `${(item.count / max) * 100}%` }}
            />
        </>
    );
}
