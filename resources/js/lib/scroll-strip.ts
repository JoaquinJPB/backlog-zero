import { useCallback, useEffect, useRef, useState } from 'react';

/** Share of the visible width one button press scrolls. */
const PAGE_FRACTION = 0.85;
/** Sub-pixel slack so a fully scrolled row counts as the end. */
const EDGE_SLACK = 2;

function prefersReducedMotion(): boolean {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * State for a native horizontal scroll strip paged by previous/next
 * buttons: a ref for the scroller, whether each end is reached, and a
 * `page()` that scrolls most of a viewport (instantly under reduced
 * motion). `itemCount` re-measures when the content changes.
 */
export function useScrollStrip<T extends HTMLElement>(itemCount: number) {
    const ref = useRef<T>(null);
    const [canPrev, setCanPrev] = useState(false);
    const [canNext, setCanNext] = useState(false);

    const updateEdges = useCallback(() => {
        const el = ref.current;

        if (el === null) {
            return;
        }

        setCanPrev(el.scrollLeft > EDGE_SLACK);
        setCanNext(
            el.scrollLeft + el.clientWidth < el.scrollWidth - EDGE_SLACK,
        );
    }, []);

    useEffect(() => {
        const el = ref.current;

        if (el === null) {
            return;
        }

        updateEdges();
        el.addEventListener('scroll', updateEdges, { passive: true });
        const observer = new ResizeObserver(updateEdges);
        observer.observe(el);

        return () => {
            el.removeEventListener('scroll', updateEdges);
            observer.disconnect();
        };
    }, [updateEdges, itemCount]);

    const page = useCallback((direction: -1 | 1) => {
        const el = ref.current;

        if (el === null) {
            return;
        }

        el.scrollBy({
            left: direction * el.clientWidth * PAGE_FRACTION,
            behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        });
    }, []);

    return { ref, canPrev, canNext, page };
}
