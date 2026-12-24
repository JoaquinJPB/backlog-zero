---
version: 1
slug: 'resources-js-components-app-layout-tsx'
primary_target: 'resources/js/components/app-layout.tsx'
related_targets: ['resources/js/pages']
---

# App shell and every page

Scope: every Inertia page and the shared layout. Same routes, props and data; only look, components and motion change. Mode: Operate. Equal use on phone and desktop. Code-led.

## Direction contract

THESIS: Every game gets the graphic a TV broadcast gives a player: a white card with its name in the lower third and one block that says the score. The owner rejected two earlier directions as dull, unserious and generic ("Vitrina" and the crooked sticker album).

OWN-WORLD: Broadcast blue (#1b34e0) band at the top of every page, pale blue ground (#eef1fd), white cards with small corners, score blocks flush with the card's edge, yellow (#ffd400) only for a 10 and the current section. Saira 800 for headings and numbers, Hanken Grotesk for the rest.

STORY: You open it and see what the group plays, what they thought of what they finished, what comes out and how long until your wished games.

FIRST VIEWPORT: Home: blue band with the navigation and "A qué juega la gente"; under it a row of finished games with their score blocks; then "Próximos estrenos" beside "Deseados en camino", both with the days as the biggest thing.

FORM: Matchday player card ("Cromo de jornada"). seed: seed:6f37575bab90e6e3, candidate 3 of the grounded list, chosen by the owner on impeccable's decision page. Signature move: saving a finished game slides its lower third in and lands the score block.

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Raises to keep

- Hierarchy by size contrast: the score, or the days left, is the biggest thing in each piece.
- The state is always in the same cell of the card: its bottom right corner.
- Cards in a row share scale and baseline; none is tilted.

## Reference

Chosen sketch: .impeccable/mocks/decision/assigned.html (local, not versioned).
