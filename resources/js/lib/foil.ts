import type { PointerEvent } from 'react';

/** Tells the card where the pointer is, from -0.5 to 0.5 on each axis:
 * css/foil.css tilts it and moves its shine. Goes on the card's `.foil-stage`,
 * which stays still: a card that tilts would run away from the pointer.
 * Fingers scroll instead. */
export function tiltFoil(event: PointerEvent<HTMLElement>): void {
    if (event.pointerType === 'touch') {
        return;
    }

    const stage = event.currentTarget;
    const box = stage.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;

    stage.style.setProperty('--foil-x', x.toFixed(3));
    stage.style.setProperty('--foil-y', y.toFixed(3));
}

export function restFoil(event: PointerEvent<HTMLElement>): void {
    event.currentTarget.style.removeProperty('--foil-x');
    event.currentTarget.style.removeProperty('--foil-y');
}
