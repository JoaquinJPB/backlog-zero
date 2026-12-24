import { cn } from '@/lib/utils';

// Shared class recipes. Components stay plain elements (buttons, links,
// inputs); these keep their look identical across every screen.

export type ButtonVariant =
    | 'primary'
    | 'secondary'
    | 'ghost'
    | 'danger'
    | 'destructive';
export type ButtonSize = 'md' | 'sm';

const BUTTON_BASE =
    'inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-bold whitespace-nowrap transition-[background-color,color,border-color,transform] duration-150 ease-out select-none active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45';

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
    primary:
        'bg-accent text-on-accent hover:bg-accent-strong active:bg-accent-strong',
    secondary:
        'border-[1.5px] border-edge text-ink hover:border-ink hover:bg-ink/6',
    ghost: 'text-ink-muted hover:text-ink',
    danger: 'text-alert hover:underline hover:decoration-2',
    // The confirming key of a destructive dialog.
    destructive: 'bg-alert text-white hover:bg-[#8d0c24]',
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
    md: 'min-h-12 px-5 text-base',
    sm: 'min-h-11 px-4 text-[15px]',
};

export function buttonClass(
    variant: ButtonVariant = 'primary',
    size: ButtonSize = 'md',
    className?: string,
): string {
    return cn(
        BUTTON_BASE,
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size],
        className,
    );
}

/** A bare 44px icon button; it lights up instead of getting a fill. */
export const iconButtonClass =
    'grid size-11 shrink-0 place-items-center rounded-md text-ink-muted transition-[color,transform] duration-150 ease-out hover:text-ink active:scale-[0.94] disabled:pointer-events-none disabled:opacity-35';

/** White on the band too, where its focus ring turns white. */
export const fieldClass =
    'sheet mt-2 h-12 w-full rounded-md border-[1.5px] border-edge bg-panel px-3 text-base text-ink transition-colors duration-150 outline-focus hover:border-ink focus:border-accent focus:outline-3 focus:outline-offset-2 aria-invalid:border-2 aria-invalid:border-alert';

export const labelClass = 'block font-bold text-ink';

export const hintClass = 'mt-1.5 text-[15px] text-ink-muted';

export const errorClass = 'mt-1.5 text-[15px] font-bold text-alert';

/** Every <dialog>. */
export const dialogClass =
    'sheet m-auto w-[calc(100%-2rem)] rounded-lg bg-panel p-0 shadow-[0_30px_60px_-24px_rgb(11_18_56/0.7)] backdrop:bg-[#0b1238]/70 open:animate-rise';

/** A list or a page with nothing in it. */
export const emptyClass =
    'flex flex-col items-center rounded-md border-2 border-dashed border-edge px-6 py-12 text-center text-ink-muted';

/** The width and side margins of everything, header included. */
export const containerClass = 'mx-auto w-full px-4 md:px-8 lg:px-14';

/** The page's h1, on the band. */
export const pageTitleClass =
    'type-headline text-4xl wrap-anywhere md:text-5xl';

/** A section's h2. */
export const sectionTitleClass = 'type-headline text-2xl md:text-[1.875rem]';

/** Choices in a row (tabs, years), on the band: the current one underlined. */
export function tabClass(active: boolean, className?: string): string {
    return cn(
        'inline-flex h-12 shrink-0 items-center gap-2 border-b-[5px] font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:-outline-offset-2',
        active
            ? 'border-gold text-ink'
            : 'border-transparent text-ink-muted hover:text-ink',
        className,
    );
}

/** A form or a record on a white sheet. */
export const panelClass = 'sheet rounded-md bg-panel px-4 py-6 sm:px-8 sm:py-8';

/** A white row: a small cover, some text and a block at the end. */
export const rowClass =
    'sheet relative flex min-w-0 items-stretch overflow-hidden rounded-md bg-panel';

/** The cover inside a `rowClass`. */
export const rowCoverClass = 'my-[5px] ml-[5px] shrink-0 rounded-[3px]';

/** Stickers of the same size in rows. */
export const gridClass =
    'grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(178px,1fr))] sm:gap-5';

/** The small print under a sticker's name. */
export const captionClass = 'block text-sm leading-snug text-ink-muted';

/** A horizontal strip; its padding leaves room for lifted stickers and focus
 * rings. It is `relative` so the sr-only text inside is clipped with it. */
export const railClass =
    'relative -mx-4 mt-2.5 flex snap-x snap-proximity scroll-px-4 [scrollbar-width:none] gap-3 overflow-x-auto overscroll-x-contain px-4 pt-2 pb-5 sm:gap-4 md:-mx-3 md:scroll-px-3 md:px-3 [&::-webkit-scrollbar]:hidden';

/** "27 oct–4 dic 2026"; one date when both are the same day. */
export function formatDateRange(start: string, end: string): string {
    const range = new Intl.DateTimeFormat('es-ES', {
        dateStyle: 'medium',
        timeZone: 'UTC',
    }).formatRange(
        new Date(`${start}T00:00:00Z`),
        new Date(`${end}T00:00:00Z`),
    );

    // Node (SSR) and the browser put different thin spaces around the dash,
    // which breaks hydration.
    return range.replace(/\s+/g, ' ');
}

export function formatDate(
    date: string,
    options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' },
): string {
    return new Date(`${date}T00:00:00Z`).toLocaleDateString('es-ES', {
        ...options,
        timeZone: 'UTC',
    });
}
