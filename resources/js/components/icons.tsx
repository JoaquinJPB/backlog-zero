import type { ReactNode, SVGProps } from 'react';
import { cn } from '@/lib/utils';

// One stroke icon set for the whole app: 24px grid, 1.75 stroke, round caps.
type IconProps = SVGProps<SVGSVGElement>;

function Icon({ children, ...props }: IconProps & { children: ReactNode }) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            {...props}
        >
            {children}
        </svg>
    );
}

export function SearchIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4.5 4.5" />
        </Icon>
    );
}

export function HomeIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <path d="M4 11 12 4l8 7" />
            <path d="M6 9.5V20h12V9.5" />
            <path d="M10 20v-5.5h4V20" />
        </Icon>
    );
}

/** Three spines on a shelf. */
export function LibraryIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <rect x="3.5" y="4" width="4.5" height="15" rx="1" />
            <rect x="9.75" y="4" width="4.5" height="15" rx="1" />
            <path d="m16.4 5.2 4.3 1.2-3.6 13.1-4.3-1.2" />
            <path d="M2.5 20.5h19" />
        </Icon>
    );
}

/** A ranked table: the journal's rows. */
export function JournalIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <path d="M4 6h2M4 12h2M4 18h2" />
            <path d="M9.5 6H20M9.5 12H20M9.5 18H16" />
        </Icon>
    );
}

export function UserIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <circle cx="12" cy="8.5" r="4" />
            <path d="M4.5 20.5c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5" />
        </Icon>
    );
}

export function UsersIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <circle cx="9" cy="8.5" r="3.5" />
            <path d="M2.5 20.5c1-3.2 3.4-5 6.5-5s5.5 1.8 6.5 5" />
            <path d="M16 5.2a3.5 3.5 0 0 1 0 6.6M18 15.8c2 .7 3.2 2.3 3.5 4.7" />
        </Icon>
    );
}

export function LogOutIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <path d="M14 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H14" />
            <path d="m17 8 4 4-4 4M21 12H10" />
        </Icon>
    );
}

export function SettingsIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
            <circle cx="16" cy="7" r="2" />
            <circle cx="10" cy="17" r="2" />
        </Icon>
    );
}

export function ChevronLeftIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <path d="m14.5 6-6 6 6 6" />
        </Icon>
    );
}

export function ChevronDownIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <path d="m6 9.5 6 6 6-6" />
        </Icon>
    );
}

export function ChevronRightIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <path d="m9.5 6 6 6-6 6" />
        </Icon>
    );
}

/**
 * An arrow beside three bars, longest on top: "descending". Flip it
 * vertically (`-scale-y-100`) for ascending.
 */
export function SortDescendingIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <path d="M7 5v14m-3.5-3.5L7 19l3.5-3.5" />
            <path d="M13.5 6.5h7M13.5 12h5M13.5 17.5h3" />
        </Icon>
    );
}

export function ExternalIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <path d="M13.5 4.5h6v6M19.5 4.5 11 13" />
            <path d="M17 14v4a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 5 18V8.5A1.5 1.5 0 0 1 6.5 7h4" />
        </Icon>
    );
}

export function CloseIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <path d="m6 6 12 12M18 6 6 18" />
        </Icon>
    );
}

export function PlusIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <path d="M12 5v14M5 12h14" />
        </Icon>
    );
}

/** An arrow down into a tray: download. */
export function DownloadIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5" />
            <path d="M4.5 15.5v3a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-3" />
        </Icon>
    );
}

/** An arrow up out of a tray: upload. */
export function UploadIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5" />
            <path d="M4.5 15.5v3a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-3" />
        </Icon>
    );
}

export function CheckIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <path d="m5 12.5 4.5 4.5L19 7.5" />
        </Icon>
    );
}

export function AlertIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <path d="M12 3.5 21.5 20h-19z" />
            <path d="M12 10v4M12 17.2v.1" />
        </Icon>
    );
}

/**
 * A trophy: the 100% mark. `filled` floods the cup and foot with the
 * current colour (transitionable), the outline stays the same.
 */
export function TrophyIcon({
    filled = false,
    ...props
}: IconProps & { filled?: boolean }) {
    const fill = cn(
        'transition-[fill] duration-200 ease-out',
        filled ? 'fill-current' : 'fill-transparent',
    );

    return (
        <Icon {...props}>
            <path d="M7.5 6H5.25a.75.75 0 0 0-.75.75v.5a3.5 3.5 0 0 0 3.4 3.5" />
            <path d="M16.5 6h2.25a.75.75 0 0 1 .75.75v.5a3.5 3.5 0 0 1-3.4 3.5" />
            <path className={fill} d="M7.5 4h9v5a4.5 4.5 0 0 1-9 0z" />
            <path d="M12 13.5V17" />
            <path
                className={fill}
                d="M9.25 20.5c0-1.95 1.2-3.5 2.75-3.5s2.75 1.55 2.75 3.5z"
            />
            <path d="M8 20.5h8" />
        </Icon>
    );
}

export function PlayIcon(props: IconProps) {
    return (
        <Icon {...props} fill="currentColor">
            <path d="M8 5.5v13l10.5-6.5z" />
        </Icon>
    );
}

export function ClockIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <circle cx="12" cy="12" r="8" />
            <path d="M12 7.5V12l3 2" />
        </Icon>
    );
}

export function HeartIcon(props: IconProps) {
    return (
        <Icon {...props}>
            <path d="M12 19.5S4.5 15 4.5 9.4A3.9 3.9 0 0 1 12 7.8a3.9 3.9 0 0 1 7.5 1.6C19.5 15 12 19.5 12 19.5z" />
        </Icon>
    );
}
