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
    'inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-extrabold whitespace-nowrap transition-[background-color,color,border-color,transform] duration-150 ease-out select-none active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45';

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
    primary:
        'border-2 border-accent bg-accent text-print hover:border-ink hover:bg-ink',
    secondary: 'border-2 border-line text-ink hover:border-ink',
    ghost: 'text-ink-muted hover:text-ink',
    danger: 'text-alert hover:underline hover:decoration-2',
    // The confirming key of a destructive dialog.
    destructive: 'border-2 border-stamp bg-stamp text-white hover:border-white',
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
    md: 'min-h-[46px] px-5 text-base',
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

export const fieldClass =
    'mt-2 h-[46px] w-full rounded-md border-2 border-line bg-transparent px-3 text-base text-ink transition-colors duration-150 outline-none hover:border-ink-muted focus:border-accent focus:ring-1 focus:ring-accent aria-invalid:border-alert';

export const labelClass = 'block font-bold text-ink';

export const hintClass = 'mt-1.5 text-[15px] text-ink-muted';

export const errorClass = 'mt-1.5 text-[15px] font-bold text-alert';

/** Every <dialog>: the app's ground behind a solid edge. */
export const dialogClass =
    'm-auto w-[calc(100%-2rem)] rounded-[10px] border-2 border-line bg-ground p-0 text-ink shadow-[0_30px_60px_-24px_rgb(0_0_0/0.8)] backdrop:bg-black/60 open:animate-rise';

/** A list or a page with nothing in it: an empty space in the album. */
export const emptyClass =
    'flex flex-col items-center rounded-[7px] border-2 border-dashed border-line px-6 py-12 text-center text-ink-muted';

/** The page's h1. */
export const pageTitleClass =
    'type-headline text-[clamp(3.4rem,9vw,6rem)] leading-[0.84] wrap-anywhere';

/** A section's h2; `SectionHeading` adds the line that leaves it. */
export const sectionTitleClass =
    'type-headline text-[clamp(2.2rem,4.5vw,3.3rem)]';

/** Choices in a row (tabs, years): plain text, the current one underlined. */
export function tabClass(active: boolean, className?: string): string {
    return cn(
        'inline-flex h-12 shrink-0 items-center gap-2 border-b-4 font-bold whitespace-nowrap transition-colors duration-150 focus-visible:-outline-offset-2',
        active
            ? 'border-accent text-ink'
            : 'border-transparent text-ink-muted hover:text-ink',
        className,
    );
}

/** The album: sticker grid of the library and the profile. */
export const albumClass =
    'grid grid-cols-2 gap-x-5.5 gap-y-8.5 sm:grid-cols-[repeat(auto-fill,minmax(168px,1fr))] sm:gap-x-7.5 sm:gap-y-10';

/** A horizontal strip; its padding leaves room for tilted stickers. It is
 * `relative` so the sr-only text inside is clipped with it. */
export const railClass =
    'relative -mx-4 mt-4 flex snap-x snap-proximity scroll-px-4 [scrollbar-width:none] gap-5.5 overflow-x-auto overscroll-x-contain px-4 pt-3.5 pb-3 md:-mx-2.5 md:scroll-px-2.5 md:px-2.5 [&::-webkit-scrollbar]:hidden';

export function formatDate(
    date: string,
    options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' },
): string {
    return new Date(`${date}T00:00:00Z`).toLocaleDateString('es-ES', {
        ...options,
        timeZone: 'UTC',
    });
}
