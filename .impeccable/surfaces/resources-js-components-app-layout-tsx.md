---
version: 1
slug: 'resources-js-components-app-layout-tsx'
primary_target: 'resources/js/components/app-layout.tsx'
related_targets: ['resources/js/pages']
---

# App shell and every page

Scope: every Inertia page and the shared layout. Same routes, props and data as before; only the look, the components and the motion changed. Mode: Operate. Equal use on phone and desktop. Code-led, from mockups the owner chose ("Grafito" with dashed dividers).

## Direction contract

THESIS: Your games as an album of stickers on one plain sheet. Refuses the dark dashboard of raised cards: no section has its own background.

OWN-WORLD: Graphite ground (#2b2d32), dashed lines, white-edged stickers with a small fixed tilt, one yellow accent (#ffcf4a), red only for abandoned and errors. Sofia Sans Extra Condensed black italic for headlines and scores, Sofia Sans for the rest.

STORY: You see what your friends play, what you finished and how you rated it; adding a game glues its sticker.

FIRST VIEWPORT: Landing: what each person is playing, as stickers under their name. Library: tabs, filters and the album. Journal: "Journal 2026", three figures, then months as a reading list with enormous scores.

FORM: Sticker album. seed: none (pinned by the owner after three rounds of mockups). Signature move: saving a game presses its sticker onto the page, and a sticker you press travels to its game page.

FINISH: reviewed on phone (320, 390) and desktop (768, 1024, 1440) with invented data; DESIGN.md and its sidecar rewritten from the shipped code.
