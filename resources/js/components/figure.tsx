interface FigureProps {
    label: string;
    value: string | number;
}

/** A headline number over its label, inside a `<dl>`. */
export default function Figure({ label, value }: FigureProps) {
    return (
        <div className="flex flex-col">
            <dt className="order-2 mt-1.5 text-ink-muted">{label}</dt>
            <dd className="order-1 type-headline text-[clamp(3.2rem,7vw,5rem)] leading-[0.85] text-accent">
                {value}
            </dd>
        </div>
    );
}
