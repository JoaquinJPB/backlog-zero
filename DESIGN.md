---
name: Backlog Zero
description: A friends-only game logbook set as a sticker album on a single graphite ground.
colors:
    ground: '#2b2d32'
    line: '#8d929c'
    ink: '#f6f7f9'
    ink-muted: '#bfc3cb'
    accent: '#ffcf4a'
    paper: '#ffffff'
    print: '#191a1d'
    blank: '#3d4047'
    stamp: '#c4212a'
    alert: '#ff9c9c'
typography:
    display:
        fontFamily: 'Sofia Sans Extra Condensed, Sofia Sans, ui-sans-serif, sans-serif'
        fontSize: '6rem'
        fontWeight: 900
        lineHeight: 0.84
    figure:
        fontFamily: 'Sofia Sans Extra Condensed, Sofia Sans, ui-sans-serif, sans-serif'
        fontSize: '5rem'
        fontWeight: 900
        lineHeight: 0.85
    headline:
        fontFamily: 'Sofia Sans Extra Condensed, Sofia Sans, ui-sans-serif, sans-serif'
        fontSize: '3.3rem'
        fontWeight: 900
        lineHeight: 0.95
    title:
        fontFamily: 'Sofia Sans, ui-sans-serif, system-ui, sans-serif'
        fontSize: '1.02rem'
        fontWeight: 700
        lineHeight: 1.25
    body:
        fontFamily: 'Sofia Sans, ui-sans-serif, system-ui, sans-serif'
        fontSize: '1rem'
        fontWeight: 400
        lineHeight: 1.5
    small:
        fontFamily: 'Sofia Sans, ui-sans-serif, system-ui, sans-serif'
        fontSize: '0.9375rem'
        fontWeight: 400
        lineHeight: 1.375
rounded:
    cover: '2px'
    sticker-sm: '5px'
    md: '6px'
    sticker: '7px'
    lg: '10px'
    full: '9999px'
spacing:
    section: 'clamp(36px, 5vw, 64px)'
    gutter: '30px'
components:
    button-primary:
        backgroundColor: '{colors.accent}'
        textColor: '{colors.print}'
        rounded: '{rounded.md}'
        height: '46px'
        padding: '0 20px'
    button-primary-hover:
        backgroundColor: '{colors.ink}'
        textColor: '{colors.print}'
    button-secondary:
        backgroundColor: '{colors.ground}'
        textColor: '{colors.ink}'
        rounded: '{rounded.md}'
        height: '46px'
    button-destructive:
        backgroundColor: '{colors.stamp}'
        textColor: '{colors.paper}'
        rounded: '{rounded.md}'
        height: '46px'
    field:
        backgroundColor: '{colors.ground}'
        textColor: '{colors.ink}'
        rounded: '{rounded.md}'
        height: '46px'
    sticker:
        backgroundColor: '{colors.paper}'
        rounded: '{rounded.sticker}'
        padding: '7px'
    sticker-score:
        backgroundColor: '{colors.accent}'
        textColor: '{colors.print}'
        rounded: '{rounded.full}'
        size: '50px'
    notice:
        backgroundColor: '{colors.paper}'
        textColor: '{colors.print}'
        rounded: '{rounded.md}'
---

# Design System: Backlog Zero

## Overview

**Creative North Star: "The Sticker Album"**

Every game is a sticker. The ones you played are glued onto the page, slightly crooked, with your score on a round label. The ones you want are still empty spaces. The page itself is one plain sheet of graphite, so the covers bring the colour.

Two decisions carry the system, and both came from the owner:

- **One ground, no containers.** Nothing sits on a coloured or raised panel. Sections are told apart by air and a dashed line.
- **The journal is a reading list.** Big month, sticker, big title, enormous score.

Code: tokens in `resources/css/app.css`, the sticker in `resources/css/sticker.css`, shared class recipes in `resources/js/lib/ui.ts`.

## Colors

### Neutral

- **Graphite** (`ground`): the whole app, dialogs and the phone tab bar included.
- **Line** (`line`): dashed dividers, and the solid edge of buttons, fields and dialogs. 4.4:1 on the ground.
- **Ink** (`ink`) and **Muted Ink** (`ink-muted`): text, and secondary text (7.8:1).
- **Blank** (`blank`): only a cover that is missing or loading, and skeletons.

### Primary

- **Album Yellow** (`accent`): scores, figures, chart bars, the current choice and the main action. Text on it is always `print`.

### Secondary

- **Paper** (`paper`) and **Print** (`print`): the sticker, the avatar ring, flash messages and notices; dark tags (status, a pack's countdown) invert them.
- **Stamp Red** (`stamp`): the "Abandonado" stamp, error messages and the confirming button of a destructive dialog. **Alert** (`alert`) is the same red light enough to be text on the ground: field errors and destructive text buttons.

### Named Rules

**The One Ground Rule.** Never give a section, card or list its own background. If two things need separating, use space first and a dashed line second.

**The One Accent Rule.** Statuses have no colours of their own. A status is said with a word; the sticker's look (glued, empty space, stamped) backs it up. Don't add an accent.

## Typography

**Headline font:** Sofia Sans Extra Condensed, black italic (`type-headline`). **Text font:** Sofia Sans. Both self-hosted in `resources/fonts`, latin and latin-ext.

### Hierarchy

- **Display** (`pageTitleClass`, `clamp(3.4rem, 9vw, 6rem)`): the page's h1. Game names over 28 characters step down to 4.4rem.
- **Journal score** (`clamp(4rem, 9vw, 7.5rem)`): the only thing allowed above 6rem.
- **Figure** (`clamp(3.2rem, 7vw, 5rem)`, accent): a count or an average, over its label. Journal months share the size, in ink.
- **Headline** (`sectionTitleClass`, `clamp(2.2rem, 4.5vw, 3.3rem)`): section h2, through `SectionHeading`.
- **Row headline** (1.5–2.9rem): journal titles, dialog titles, countdowns, group scores.
- **Title** (1.02–1.125rem, 700), **Body** (1rem), **Small** (15px): the small print is never under 15px, except the tab bar labels, the footer credit, the CSV column list, and what is printed on a sticker.

### Named Rules

**The Sentence Case Rule.** No uppercase labels, no letter-spaced eyebrows. A heading is a word in the headline face, followed by its line.

**The Plain Join Rule.** Join small print with commas and full stops ("Terminado, PC"), not with middle dots.

## Layout

- Content is 1200px wide at most; forms and search 672px (`max-w-2xl`), left-aligned text inside.
- `py-section` / `mt-section` is the air on each side of a divider. Everything inside a section is tighter than that.
- Dividers: `rule-t`, `rule-b`, `rule-l` (2px dashed). A `SectionHeading` already draws its line; don't add a second one above it.
- **Album** (`albumClass`): the sticker grid, two columns on phones, as many 168px columns as fit from `sm`.
- **Rail** (`Rail`): the landing strips; scroll-snap, arrows from `sm`, and stickers bleeding to the screen edge on phones.
- Nothing may overflow sideways from 320px.

## Elevation & Depth

Only paper casts a shadow, because only paper lies on the page: stickers have a short contact shadow. Dialogs get one large shadow over a 60% black backdrop. Buttons, fields and sections are flat.

## Shapes

Buttons and fields 6px, stickers 7px (5px small, 10px large), dialogs 10px. Avatars and the score label are the only circles. Solid 2px edge = you can press it or type in it. Dashed 2px edge = an empty space or a divider.

## Components

### Sticker (signature)

`Sticker` draws it, `StickerLink` adds title, small print and the link to the game page; `LibrarySticker` is a library entry in an album.

- **Glued** (playing, finished): white edge, a fixed tilt per game (`tiltOf`), and the score label when rated.
- **Empty space** (backlog, wishlist, or not in the library on your own game page): dashed edge, faded cover, no tilt.
- **Abandoned**: grey cover and the red stamp. In lists the stamp replaces the score; the game page shows both.
- **100%**: foil. The shine follows the pointer, and `CompletedBadge` always says it in words too.
- **Pack** (`.pack`): a game that isn't out yet, with a countdown band. Only in "Próximos estrenos".
- Sizes: `sm` in rows (no score, the row prints it), `md` in strips and albums, `lg` on the game page.

In a link the sticker is `aria-hidden`; the text says the title, the status and the score.

### Buttons

`buttonClass(variant, size)`: `primary` (one per form or view), `secondary` (outlined), `ghost`, `danger` (red text), `destructive` (only inside a confirm dialog). 46px high, 44px small. `iconButtonClass` is a bare 44px icon.

### Fields

`fieldClass`: 46px, transparent, solid `line` edge, accent edge on focus, `alert` edge when invalid. `Select` wraps the native one. Label above in bold, hint or error below.

### Status picker and 100%

Outlined 48px keys that fill with the accent when chosen (real radios and a real checkbox).

### Rating

Five stars, ten radio halves, and the whole number beside them, which ticks when it changes. Scores are integers; averages keep one decimal.

### Tabs

`tabClass(active)`: plain bold text; the current one has a 4px accent underline. Used by the library, the journal years and the header.

### Figures and charts

`Figure` (number over label), `BarList` (horizontal bars against the largest) and `RatingHistogram` (one block per game while they fit). All of them accent on ground, with the number written beside the mark.

### Journal line

Sticker, title in the headline face with its small print, and the score (or the "Abandonado" tag) at the end. Months are separated by a dashed line; from `lg` the month sticks on the left while its games scroll.

### Navigation

Desktop: text links in the header, the current one underlined. Phone: a five-entry tab bar (Inicio, Buscar, Biblioteca, Journal, Perfil); Amigos and Cerrar sesión are buttons on your own profile.

### Flash, notices and dialogs

Flash messages and `Notice` are slips of white paper; errors are red. `ConfirmDialog` and the favourites picker are native `<dialog>`s on the ground colour with a solid edge.

### Empty states

`emptyClass`: a dashed box, one sentence and, when there is something to do, one button.

### Motion

- **Glue** (`glueSticker`, 620ms): adding a game brings its sticker into view and presses it onto the page. Later saves press it in place (`pressSticker`).
- **Travel** (420ms): the sticker you press moves to the game page with a view transition (`carrySticker`). Browsers without it just change page.
- **Hover** (220ms): stickers lift and lean the other way; empty spaces light up.
- **Feedback** (150–220ms): press scale, score tick, trophy pop, messages rising 6px.

With `prefers-reduced-motion` nothing travels, lifts, scrolls or presses. No entrance animations on page load.

## Do's and Don'ts

### Do:

- **Do** let covers be the only source of colour besides the accent.
- **Do** say every state in words as well as with the sticker's look.
- **Do** keep touch targets at 44px (a link inside a line of text and the 36px favourites arrows are the exceptions) and the focus outline visible (3px ink).
- **Do** use the tokens and `@/lib/ui` recipes; new hex values belong in `app.css`.

### Don't:

- **Don't** put content in panels or cards, raised or tinted.
- **Don't** use solid lines as dividers, or dashed lines on something pressable that isn't an empty space.
- **Don't** give statuses their own colours, or use red for anything but abandoned, errors and destructive actions.
- **Don't** tilt anything that isn't a sticker.
- **Don't** set body text in the headline face, or anything in uppercase.
