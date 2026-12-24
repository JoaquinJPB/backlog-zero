import type { MouseEvent } from 'react';
import { prefersReducedMotion } from '@/lib/motion';

/** Must match `::view-transition-group(sticker)` in sticker.css. */
export const STICKER_TRANSITION = 'sticker';

/** The lower third, then its score: about 600ms in all. */
const THIRD_MS = 360;
const SCORE_MS = 320;
const SCORE_DELAY_MS = 260;
/** `--ease-out-quint` in app.css. */
const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
/** How much of the sticker must be on screen before it plays. */
const GLUE_VISIBLE = 0.7;
/** After this the moment has passed: someone stopped the scroll. */
const GLUE_WAIT_MS = 1500;

/**
 * Names the clicked link's sticker (or its cover, in a row) so the view
 * transition carries it to the game page, where the big one has the same name.
 * A link that doesn't wrap its cover marks the row with `data-carry`. Only one
 * element may hold the name, so any earlier click that never left the page
 * gives it up.
 */
export function carrySticker(event: MouseEvent<Element>): void {
    document
        .querySelectorAll<HTMLElement>('[data-carried]')
        .forEach((element) => {
            element.style.viewTransitionName = '';
            delete element.dataset.carried;
        });

    const piece =
        event.currentTarget.closest('[data-carry]') ?? event.currentTarget;
    const sticker =
        piece.querySelector<HTMLElement>('.sticker') ??
        piece.querySelector('img');

    if (sticker !== null) {
        sticker.style.viewTransitionName = STICKER_TRANSITION;
        sticker.dataset.carried = '';
    }
}

/**
 * Like the graphic of a scorer: the lower third slides in from the left, then
 * its score lands, and its foil with it if it earned one (css/foil.css). Comes
 * back held on its first frame.
 */
function holdUnglued(sticker: HTMLElement): Animation[] {
    const third = sticker.querySelector('.sticker-third')?.animate(
        [
            { clipPath: 'inset(0 100% 0 0)', transform: 'translateX(-12px)' },
            { clipPath: 'inset(0 0 0 0)', transform: 'none' },
        ],
        { duration: THIRD_MS, easing: EASE_OUT },
    );
    const score = sticker
        .querySelector('.score')
        ?.animate(
            [
                { transform: 'translateY(100%)' },
                { transform: 'translateY(-6%)', offset: 0.7 },
                { transform: 'none' },
            ],
            {
                duration: SCORE_MS,
                delay: SCORE_DELAY_MS,
                easing: EASE_OUT,
                fill: 'backwards',
            },
        );
    const foil = ['::before', '::after'].map((pseudoElement) =>
        sticker.animate([{ opacity: 0 }, { opacity: 1 }], {
            pseudoElement,
            duration: SCORE_MS,
            delay: SCORE_DELAY_MS,
            easing: EASE_OUT,
            fill: 'backwards',
        }),
    );
    const parts = [third, score, ...foil].filter((part) => part !== undefined);

    parts.forEach((part) => part.pause());

    return parts;
}

/**
 * A game was just finished. The form sits well below the sticker, so the page
 * goes up to it first and the graphic plays once it can be seen; until then it
 * is held, or it would show finished for a moment. With reduced motion the
 * page stays put: the message by the button is enough.
 */
export function glueSticker(sticker: HTMLElement | null): void {
    if (sticker === null || prefersReducedMotion()) {
        return;
    }

    const parts = holdUnglued(sticker);
    // A short screen (a phone on its side) can't show that much of it.
    const showable =
        window.innerHeight / sticker.getBoundingClientRect().height;
    const observer = new IntersectionObserver(
        ([entry]) => {
            if (entry?.isIntersecting) {
                window.clearTimeout(giveUp);
                observer.disconnect();
                parts.forEach((part) => part.play());
            }
        },
        { threshold: Math.min(1, showable) * GLUE_VISIBLE },
    );
    const giveUp = window.setTimeout(() => {
        observer.disconnect();
        parts.forEach((part) => part.cancel());
    }, GLUE_WAIT_MS);

    observer.observe(sticker);
    sticker.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
