---
name: Backlog Zero
description: A friends-only game logbook drawn like the graphics of a football broadcast, with every game as a player card and its score in a block.
colors:
    ground: '#eef1fd'
    panel: '#ffffff'
    line: '#c5cdf0'
    edge: '#6f7ab3'
    ink: '#0b1238'
    ink-muted: '#4a5488'
    accent: '#1b34e0'
    accent-strong: '#1226a8'
    on-accent: '#ffffff'
    gold: '#ffd400'
    pale: '#dde2f7'
    alert: '#b3122f'
typography:
    display:
        fontFamily: "Saira, 'Hanken Grotesk', ui-sans-serif, sans-serif"
        fontSize: '3rem'
        fontWeight: 800
        lineHeight: 1
        letterSpacing: '-0.015em'
    figure:
        fontFamily: "Saira, 'Hanken Grotesk', ui-sans-serif, sans-serif"
        fontSize: '6rem'
        fontWeight: 800
        lineHeight: 0.8
        letterSpacing: '-0.015em'
    headline:
        fontFamily: "Saira, 'Hanken Grotesk', ui-sans-serif, sans-serif"
        fontSize: '1.875rem'
        fontWeight: 800
        lineHeight: 1
        letterSpacing: '-0.015em'
    score:
        fontFamily: "Saira, 'Hanken Grotesk', ui-sans-serif, sans-serif"
        fontSize: '2rem'
        fontWeight: 800
        lineHeight: 1
        letterSpacing: '-0.03em'
    title:
        fontFamily: "'Hanken Grotesk', ui-sans-serif, system-ui, sans-serif"
        fontSize: '1rem'
        fontWeight: 700
        lineHeight: 1.2
    body:
        fontFamily: "'Hanken Grotesk', ui-sans-serif, system-ui, sans-serif"
        fontSize: '1rem'
        fontWeight: 400
        lineHeight: 1.5
    small:
        fontFamily: "'Hanken Grotesk', ui-sans-serif, system-ui, sans-serif"
        fontSize: '0.875rem'
        fontWeight: 400
        lineHeight: 1.375
rounded:
    cover: '3px'
    focus: '4px'
    md: '6px'
    lg: '8px'
    full: '9999px'
spacing:
    section: 'clamp(36px, 4vw, 56px)'
components:
    button-primary:
        backgroundColor: '{colors.accent}'
        textColor: '{colors.on-accent}'
        rounded: '{rounded.md}'
        height: '48px'
        padding: '0 20px'
    button-primary-hover:
        backgroundColor: '{colors.accent-strong}'
        textColor: '{colors.on-accent}'
    button-secondary:
        backgroundColor: 'transparent'
        textColor: '{colors.ink}'
        rounded: '{rounded.md}'
        height: '48px'
    button-destructive:
        backgroundColor: '{colors.alert}'
        textColor: '{colors.on-accent}'
        rounded: '{rounded.md}'
        height: '48px'
    field:
        backgroundColor: '{colors.panel}'
        textColor: '{colors.ink}'
        rounded: '{rounded.md}'
        height: '48px'
    sticker:
        backgroundColor: '{colors.panel}'
        rounded: '{rounded.md}'
    score:
        backgroundColor: '{colors.accent}'
        textColor: '{colors.on-accent}'
    score-ten:
        backgroundColor: '{colors.gold}'
        textColor: '{colors.ink}'
    score-abandoned:
        backgroundColor: '{colors.pale}'
        textColor: '{colors.ink-muted}'
    panel:
        backgroundColor: '{colors.panel}'
        textColor: '{colors.ink}'
        rounded: '{rounded.md}'
---

# Design System: Backlog Zero

## Overview

**Creative North Star: "The Matchday Card"**

A football broadcast introduces a player with a card: the picture, the name in the lower third and one block with the number. Here every game gets that card, and the number is its score.

The owner chose this direction ("Cromo de jornada") on impeccable's decision page, after rejecting a display-case design and a crooked sticker album as dull, unserious and generic. Three decisions carry it:

- **The number is the biggest thing.** In every card and row, the score, or the days left for a release, wins by size.
- **The state is always in the same place**: the block at the end, bottom right of a card, right edge of a row.
- **Blue opens, white works.** Each page opens with a blue band that says the most about it. Under it, white cards on a pale ground. Nothing else gets large areas of blue.

Code: tokens in `resources/css/app.css`, the sticker in `resources/css/sticker.css`, shared class recipes in `resources/js/lib/ui.ts`.

## Colors

### Neutral

- **Pale Sky** (`ground`): every page.
- **White** (`panel`): cards, rows, fields, forms and dialogs.
- **Night Ink** (`ink`): text. 16.1:1 on the ground.
- **Muted Ink** (`ink-muted`): secondary text. 6.4:1 on the ground, 5.6:1 on `pale`.
- **Line** (`line`): hairlines between rows. Decorative: never the only edge of a control.
- **Edge** (`edge`): borders of buttons and fields, and dashed empty places. 3.6:1 on the ground.
- **Pale** (`pale`): a block without a score, a missing or loading cover, an avatar without a picture, notices.

### Primary

- **Broadcast Blue** (`accent`): the band, the scores, the days left, the main action, the chosen key and chart bars. White on it is 8.0:1. `accent-strong` is its hover.

### Secondary

- **Top Yellow** (`gold`): a 10, and the underline of where you are (header and tabs, on the band). Text on it is `ink` (12.7:1).
- **Red** (`alert`): error messages and destructive actions.

### Named Rules

**The Band Rule.** `.band` redefines the tokens (ink turns white, the accent turns white with blue text), so the same recipes work on blue. `.sheet` puts them back: every white surface carries it, because it may sit on the band. A new white component needs `sheet`.

**The Yellow Rule.** Yellow is a 10 or the current section. `scoreClass()` decides it for scores; the gold foil frame is part of a 10.

**The Two Signals Rule.** Statuses have no colours of their own. Each one has a shape and a word: see Sticker.

## Typography

**Display:** Saira 800 (`type-headline`), square and wide like a scoreboard, for headings, names in the journal and every big number. **Text:** Hanken Grotesk 400–700, for everything you read or press. Both are variable and self-hosted in `resources/fonts` (latin and latin-ext).

### Hierarchy

- **Page title** (`pageTitleClass`, 36px, 48px from `md`): the h1, on the band. A game's name goes up to 60px, and steps down over 28 characters. The guests' tagline is 60px on two lines.
- **Average** (96px): the profile's average rating.
- **Section** (`sectionTitleClass`, 24px, 30px from `md`): h2, through `SectionHeading`.
- **Score**: 32px in cards and rows, 60px in the journal and on the game page.
- **Name** (16px bold; 15px in compact rows), **Body** (16px), **Small** (14–15px). Only the tab bar's labels are smaller (12px).

Sizes are fixed steps, not fluid.

### Named Rules

**The Sentence Case Rule.** No uppercase labels, no letter-spaced eyebrows.

**The Plain Join Rule.** Join small print with commas and full stops, not with middle dots.

## Layout

- `AppLayout` takes a `band` (what the page opens with) and its content. Everything shares `containerClass`: 1440px at most, 56px at the sides (32px on tablets, 16px on phones). Forms use `width="narrow"`.
- What goes on the band: home, who plays what; library, its title and tabs; journal, the year, its figures and the years; profile, the person and their favourites; game, its name, with the sticker hanging over the edge; search, the field; the guests' landing, the tagline and the releases' heading, whose grid starts on the band.
- **Home** keeps its order: playing now, recently finished, upcoming releases beside your wished games.
- **Grid** (`gridClass`): cards of one size in rows. Cards in a row share height, scale and baseline.
- **Rail** (`Rail`): the landing strips; scroll-snap, arrows from `sm`, bleeding to the screen edge on phones.
- **Journal**: the month at the side, sticky from `lg`, and its rows beside it.
- Below `lg` the sections move to a bottom tab bar. Nothing may overflow sideways from 320px.

## Elevation & Depth

Stickers have a short shadow and rise 4px on hover. Pending ones are flat. Rows, panels, buttons and fields are flat. Dialogs get one large shadow over a 70% ink backdrop.

## Shapes

Small corners: 6px on cards, rows, buttons, fields and panels, 8px on dialogs, 3px on covers. In a card, the score block sits inside the white margin with the cover's 3px corners; in a row it is flush with the row's end. Only small avatars are round. Dashed outlines always mean something that isn't there yet.

## Components

### Sticker (signature)

`Sticker` draws the card, `StickerLink` fills its lower third (name, status, platform and year) and links to the game page, `LibrarySticker` adds the dates of a library entry.

- **Played** (playing, finished): a white card with the cover in full colour.
- **Abandoned**: the same card with a grey cover, a pale block with a dash, and its word. It never shows its score in lists or on its card.
- **Pending** (backlog, wishlist, or not logged on the game page): no white card, only a dashed outline and a faint cover. A clock or a heart takes the block's place, with its word.
- `corner` replaces the block (a `Countdown`).
- **One white margin** (`--sticker-margin`, 8px, 6px on phones; 12px and 8px on the game page) goes round the card and between the cover and the lower third, so the score never touches the cover or the edge.
- **Foil frames** (`data-finish`, `resources/css/foil.css`): a played game earns its frame. A 10 is **gold**, brushed metal; the 100% is **rainbow**, holographic bands; both together are **diamond**, cut ice with two glints. The foil only fills the margin: the cover stays whole (only the diamond's glints overlap its edge, by 14px at most) and the text sits on its own white plate. Abandoned and pending games never get one, nor do rows or cards that show no entry (favourites, playing now, upcoming). It says nothing new, since the score and the trophy already do, so it needs no label.
- **Covers are always shown whole**, everywhere: the frame is 3:4, like nearly every IGDB cover, and an odd one sits inside it on `pale`. Never crop them to save height; make the card narrower.

### Score

`Score` is the block that closes every card and row of a library entry. A score on blue, a 10 on yellow, a tick for finished without a score, a play sign, a dash, a clock or a heart for the rest; a small trophy under it means 100%. It reads out the status, the score and the 100%, so the text beside it doesn't repeat them. The parent sets the height: it always fills it.

### Row

`rowClass` with a `GameCover` (`rowCoverClass`), the text and what closes it: a `Score` (recently finished, the journal, who played a game), the year in search results, two buttons in friends.

### Countdown

The days left, in blue, with "días" beside or under it; "Hoy" on the day.

### Panel

`panelClass`: the forms, the profile's record and the 100% section. Don't nest panels.

### Buttons

`buttonClass(variant, size)`: `primary` (one per form or view), `secondary` (outlined), `ghost`, `danger`, `destructive` (only inside a confirm dialog). 48px high, 44px small. `iconButtonClass` is a bare 44px icon.

### Fields

`fieldClass`: white, 48px, an `edge` border, a 3px focus ring that turns white on the band, a red border when invalid. `Select` wraps the native one. Label above in bold, hint or error below.

### Status, rating and 100%

Outlined keys that fill with blue when chosen. `RatingInput` is ten numbered keys that take the colour of their block. Real radios and a real checkbox. Scores are integers; averages keep one decimal.

### Tabs

`tabClass(active)`, on the band: the current one has a 5px yellow underline. Library statuses and journal years.

### Figures and charts

`Figure` (number and label on one line), `BarList` (blue bars against the largest) and `RatingHistogram` (columns, the 10 in yellow). The number is always written beside the mark.

### Navigation

Words in the header with the yellow underline, and your account as a white key. Below `lg`, five entries in a white tab bar with a blue line over the current one; Amigos and Cerrar sesión are buttons on your own profile.

### Flash, notices and dialogs

Success is a blue strip, errors a red one, `Notice` a pale one. `ConfirmDialog` and the favourites picker are native `<dialog>`s.

### Empty states

`emptyClass`: a dashed place, one sentence and, when there is something to do, one button.

### Motion

- **Lower third** (`glueSticker`, about 600ms): the one special moment. When a game becomes finished, the lower third of its sticker slides in and its score block lands, with its foil frame if it earned one. Other saves don't animate.
- **Travel** (380ms): the sticker or cover you press moves to the game page with a view transition (`carrySticker`). Browsers without it just change page.
- **Hover** (180ms): cards rise; pending ones show their cover in colour. Foil cards also tilt towards the pointer (7° at most) and their shine follows it (250ms), and shifts as the page scrolls. The handlers go on `.foil-stage`, which stays still, never on the card that tilts.
- **Feedback** (150–220ms): press scale, trophy pop, messages rising 6px.

Filters, searches, sorting and tabs change at once. With `prefers-reduced-motion` nothing travels, lifts or slides. No entrance animations on page load.

## Do's and Don'ts

### Do:

- **Do** make the score, or the days left, the biggest thing in its piece, and keep it at the end.
- **Do** say every state with a shape and a word, not only a colour.
- **Do** open a page with a band that says something about it, not only its title, when there is something to say.
- **Do** keep touch targets at 44px (a name inside a row and the 36px favourites arrows are the exceptions) and the focus outline visible.
- **Do** use the tokens and `@/lib/ui` recipes; new hex values belong in `app.css` (the foils' own are in `foil.css`).

### Don't:

- **Don't** use yellow for anything but a 10 or the current section.
- **Don't** paint more blue areas under the band: only blocks, keys and bars.
- **Don't** tilt, resize or decorate stickers one by one: only the three foil frames do, and only when they are earned.
- **Don't** give statuses their own colours.
- **Don't** add glows, gradients (the foil frames are the one exception) or blur, or set anything in uppercase.
