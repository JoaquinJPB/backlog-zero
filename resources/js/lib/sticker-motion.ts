import type { MouseEvent, PointerEvent } from 'react';
import { prefersReducedMotion } from '@/lib/motion';

/** Must match `::view-transition-group(sticker)` in sticker.css. */
export const STICKER_TRANSITION = 'sticker';

const PRESS_MS = 620;
/** How much of the sticker must be on screen before it is pressed. */
const PRESS_VISIBLE = 0.7;
/** After this the moment has passed: someone stopped the scroll. */
const PRESS_WAIT_MS = 1500;

/**
 * Names the clicked link's sticker so the view transition carries it to the
 * game page, where the big one has the same name. Only one element may hold
 * the name, so any earlier click that never left the page gives it up.
 */
export function carrySticker(event: MouseEvent<Element>): void {
    document
        .querySelectorAll<HTMLElement>('[data-carried]')
        .forEach((element) => {
            element.style.viewTransitionName = '';
            delete element.dataset.carried;
        });

    const sticker =
        event.currentTarget.querySelector<HTMLElement>('.sticker, .pack');

    if (sticker !== null) {
        sticker.style.viewTransitionName = STICKER_TRANSITION;
        sticker.dataset.carried = '';
    }
}

/** Moves a foil sticker's shine with the pointer. */
export function shineFoil(event: PointerEvent<HTMLElement>): void {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 100;
    const y = ((event.clientY - box.top) / box.height) * 100;

    event.currentTarget.style.setProperty('--fx', `${x}%`);
    event.currentTarget.style.setProperty('--fy', `${y}%`);
}

/** Saving a game: its sticker comes down and is pressed onto the page. */
export function pressSticker(sticker: HTMLElement | null): void {
    if (sticker === null || prefersReducedMotion()) {
        return;
    }

    const rest = 'rotate(var(--tilt))';

    sticker.animate(
        [
            {
                transform: 'translate(30px, -60px) rotate(9deg) scale(1.16)',
            },
            { transform: `${rest} scale(0.985)`, offset: 0.7 },
            { transform: rest },
        ],
        { duration: PRESS_MS, easing: 'cubic-bezier(0.5, 0, 0.2, 1)' },
    );
}

/**
 * A game joining the library. The form sits well below the sticker, so the
 * page goes up to it first and the press waits until it can be seen. With
 * reduced motion the page stays put: the message by the button is enough.
 */
export function glueSticker(sticker: HTMLElement | null): void {
    if (sticker === null || prefersReducedMotion()) {
        return;
    }

    // A short screen (a phone on its side) can't show that much of it.
    const showable =
        window.innerHeight / sticker.getBoundingClientRect().height;
    const observer = new IntersectionObserver(
        ([entry]) => {
            if (entry?.isIntersecting) {
                observer.disconnect();
                pressSticker(sticker);
            }
        },
        { threshold: Math.min(1, showable) * PRESS_VISIBLE },
    );

    observer.observe(sticker);
    window.setTimeout(() => observer.disconnect(), PRESS_WAIT_MS);
    sticker.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
