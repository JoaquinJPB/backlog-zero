interface FigureProps {
    label: string;
    value: string | number;
}

/** A number and what it counts, on one line, inside a `<dl>`. */
export default function Figure({ label, value }: FigureProps) {
    return (
        <div className="flex items-baseline gap-2">
            <dt className="order-2 text-ink-muted">{label}</dt>
            <dd className="order-1 type-headline text-4xl">{value}</dd>
        </div>
    );
}
