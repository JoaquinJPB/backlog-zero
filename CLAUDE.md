# CLAUDE.md — Backlog Zero

**Backlog Zero** is the app's name (UI, `APP_NAME`, page titles, README). Repo/folder slug: `backlog-zero`.

Web app to log the video games we play: what we're playing, what we finished, ratings and dates, a yearly journal, and later a social layer between friends. Not monetized. Deployed for a small group of friends; the priority is that new features are easy to add without touching what already works.

The project owner started it; **friends now contribute through GitHub**. These rules apply to every contributor and every Claude session.

## How to work here

- Contributors are developers (the owner is a PHP/Laravel + TypeScript backend dev). Don't explain Laravel basics; do explain non-obvious decisions.
- Talk to the person in Spanish unless they write in another language. Code, identifiers, commits, docs and comments in the repo are in English. **User-facing strings are Spanish and live in `lang/es/*.php`, never hard-coded** (see i18n below).
- Propose a short plan before any change that touches more than one module or the database schema, and wait for the person's OK.
- Small, focused commits with Conventional Commits (`feat:`, `fix:`, `refactor:`, `test:`, `chore:`, `ci:`, `docs:`). **No `Co-Authored-By` / Claude attribution trailer.**
- **Never push or force-push unless the person asks.** With several contributors, work on a **feature branch and open a PR** to `main`; don't push straight to `main`. CI must be green before merging.
- Before saying a task is done: `sail composer test`, `sail npm run check` and `sail npm run types:check` pass, and new behavior has tests.
- **Claude sessions: every request that changes code goes through the project subagents** (see "Claude Code setup"). This is a standing request from the owner: delegate without asking first, whatever the size of the change. The main session plans, routes, passes each agent the context it needs and checks the results; it doesn't write the code itself.
    1. **Implement** with the agent that owns the area: `backend` for PHP, migrations, routes, jobs and commands; `frontend` for pages, components, styles and `lang/es` strings. A change touching both runs `backend` first, then `frontend` with the resulting API (routes, props, types).
    2. **Tests**: `test-writer` adds or fixes the Pest tests for the new behavior if the implementing agent didn't.
    3. **Checks**: `sail composer test`, `sail npm run check` and `sail npm run types:check` pass.
    4. **Docs**: the main session itself (no subagent: it already knows what changed and why) updates the Markdown the change made stale, without asking: this file ("What exists" + its status date, header links, roadmap, gotchas, commands), `README.md` (setup, env var table), `DESIGN.md` / `PRODUCT.md` for visual or product changes. Then `sail npm run check:fix`. Skip it when nothing documented changed.
    5. **Review, always last**: `api-contract` if routes, controllers, Form Requests, Resources, enums or `resources/js/types` changed, then `code-reviewer` on the diff, before saying it's done or committing. Report the findings and send the CRITICAL/HIGH fixes back to the owning agent (ask before larger fixes).

    Docs-only changes (Markdown, comments) are exempt.

## Environment

- Everything runs inside **WSL2 (Ubuntu)** / Linux. Don't install PHP, Composer, Node or databases on the Windows host.
- Keep the repo in the Linux filesystem (e.g. `~/proyectos/backlog-zero`), **never under `/mnt/c/...`**.
- Local services run with **Laravel Sail (Docker Engine)**. Use `./vendor/bin/sail <cmd>` (alias `sail`) for `artisan`, `composer`, `npm` and tests so versions match the container (PHP 8.5, Node 24, Postgres 18, Mailpit).
- If something needs a host-level install, stop and ask first.
- Setup from a fresh clone, Google OAuth and IGDB credentials: see `README.md`. Secrets only in `.env` (gitignored): `GOOGLE_CLIENT_ID/SECRET`, `IGDB_CLIENT_ID/SECRET`. Never paste them in chats, commits or fixtures.

## Stack

| Layer         | Choice                                                                                                                    |
| ------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Backend       | Laravel 13 (PHP 8.3+; Sail runtime PHP 8.5)                                                                               |
| Frontend      | Inertia 3 + React 19 + TypeScript + Tailwind 4 (official React starter kit, no auth scaffolding), Wayfinder route helpers |
| Database      | PostgreSQL 18 (CHECK constraints are used; Postgres-only is fine)                                                         |
| Queue / cache | `database` driver. Add Redis + Horizon only when there's a measured need                                                  |
| Auth          | Socialite, Google only. **No passwords.** Providers listed in `AUTH_SOCIAL_PROVIDERS`                                     |
| Game data     | IGDB API v4 (Twitch client credentials)                                                                                   |
| Tests         | Pest 5 (feature tests per endpoint, unit tests for pure domain logic)                                                     |
| Quality       | Pint, Larastan level 7, vite-plus `vp check` (oxlint + oxfmt; replaces ESLint/Prettier), `tsc`                            |
| CI            | `.github/workflows/tests.yml` on every push/PR, with a Postgres 18 service                                                |
| Deploy        | Render free web service (Docker: `Dockerfile`, `render.yaml`) + Neon free Postgres. Setup in README "Deploy"              |

## Architecture rules

- **Organize by domain.** Each module lives in `app/Domain/<Module>` (models, actions, events, policies, DTOs, queries). HTTP controllers in `app/Http` stay thin: Form Request → Action → Resource → `Inertia::render`.
- **Business logic in single-purpose Action classes**, reusable from controllers, jobs and commands. DTOs enforce domain invariants for every caller; Form Requests only turn them into friendly Spanish messages first; Postgres CHECK constraints are the last line of defence.
- **Between modules:** react to changes through **domain events** (dispatched after commit); read another module's data only through its **public query classes** (e.g. `Library\Queries\FinishedGamesQuery`), never its tables directly.
- **External providers sit behind interfaces.** `Games\Contracts\GameCatalog` → `IgdbGameCatalog`. Nothing outside `Games` talks to IGDB.
- Authorization with Policies (`#[UsePolicy]`), validation with Form Requests, no business logic in React components.
- Shared Inertia props (`HandleInertiaRequests`): `auth.user` (id, name, username, avatar_url only), `locale`, and once-props `translations` and `authProviders`. Flash messages via `Inertia::flash('success'|'error', …)`.
- Ratings are integers 1–10, entered as five half-stars and always shown as the whole number (5 stars = 10, 4½ = 9, 1 = 2). No fractions or decimals on a single rating; averages keep one decimal.

### Frontend

- Pages in `resources/js/pages/<area>/<name>.tsx`, rendered by name from `Inertia::render('<area>/<name>')`. Shared components in `resources/js/components` (kebab-case files), helpers in `resources/js/lib`.
- Props types live in `resources/js/types/*.ts` and **mirror the PHP side by hand**: a `// Mirrors App\Http\Resources\…` (or `…\Enums\…`) comment marks each one, and both sides change in the same PR.
- URLs and forms use the Wayfinder helpers (`@/routes/…`, `@/actions/…`), never hard-coded paths. They are generated (gitignored) by the Vite plugin or `sail artisan wayfinder:generate`.
- Styling: Tailwind 4 with the theme tokens from `DESIGN.md` (`cabinet`, `ink`, `gold`, …) and the shared class recipes in `@/lib/ui` (`buttonClass`, …); merge classes with `cn()` from `@/lib/utils`. No component library: plain elements plus those recipes.
- **Never `window.alert/confirm/prompt`.** Confirmations use `ConfirmDialog` (`@/components/confirm-dialog`): a native `<dialog>` with `showModal()`, controlled by an `open` prop. Destructive actions pass `tone="danger"` (focus starts on Cancelar, `destructive` button), `processing` + `processingLabel` while the request runs, and a title that names the thing affected. Usage: `library-entry-form.tsx`.
- Design source of truth: `DESIGN.md` (visual system) and `PRODUCT.md` (users, purpose, tone). Design work goes through the `impeccable` skill, whose state lives in `.impeccable/`.

### i18n

- PHP: `__('ui.group.key')`, validation messages in `lang/es/validation.php`.
- React: `const { t, tc } = useTranslation()` from `@/lib/i18n`; `t('group.key', {name})` reads `lang/es/ui.php`; `tc()` handles Laravel plural strings (`{0} …|{1} …|[2,*] :count …`).

## IGDB rules (non-negotiable)

- **Server-side only.** Credentials in `.env`. The token request sends the secret in the form body (not the query string), so connection errors can't leak it to logs.
- App token cached until 5 min before expiry; refreshed on 401.
- **4 requests/second** via a shared rate limiter; 429s retried with backoff. Background refresh jobs have their own 2/s limiter (`igdb-jobs`).
- **Store games locally.** Search results are upserted into `games` (+ platforms, genres); pages read only our DB. `games:refresh-stale` (daily 04:00) queues `RefreshGameJob` for games not synced in 7 days; viewing a stale page also queues one.
- Covers are hot-linked from IGDB's CDN by `image_id` (`@/lib/igdb`), never downloaded.
- Footer shows "Game data provided by IGDB.com" with a link.
- Tests never hit real APIs: `Http::preventStrayRequests()` is on for the whole suite. Use `Http::fake()` with fixtures in `tests/Fixtures/igdb` (recorded from the real API; the token fixture is fake).
- Search = IGDB full-text search **plus** a `name ~ *"…"*` match (full-text drops common words: "We Were Here" found nothing), merged and ordered by `IgdbSearchRanker`: main/remake/remaster first, then ports/expansions, then bundles/DLC/packs/mods/updates; exact name and dated games first within a tier. Nothing is filtered except `version_parent != null` (editions). One uncached search = 2 IGDB requests.
- Upcoming releases: one sync = 1 IGDB request (top 50 by `hypes`, game types main/standalone expansion/remake/remaster); window games missing from it get a `RefreshGameJob` (max 25). IGDB jobs use `retryUntil` + `maxExceptions`, not `$tries`, so `RateLimited` releases don't burn attempts.

## What exists (status 2026-12-01)

| Module / area | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Users`       | Google login (`/auth/{provider}/…`), identities in `social_accounts` matched by provider id (**never auto-linked by email**), `UserRegistered` event. Sign-up limited to `ALLOWED_EMAILS` when set. Mandatory username onboarding (`/onboarding/username`, 3–20 `[a-z0-9_]`, lowercase, reserved words). Profile settings (`/settings/profile`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `Games`       | `GameCatalog` + IGDB client, `/games/search` (signed-in, 30/min, cached 6 h), public game page `/games/{slug}`, background refresh of stale games. Public landing `/` lists the 15 most hyped releases of the next 30 days from our DB (`UpcomingGamesQuery`, `games.hypes`), each with a `days_until` countdown computed server-side by `UpcomingGamesQuery::daysUntil()` (users' day, never negative; the wishlist strip uses it too); `games:sync-upcoming` (daily 04:30) pulls them from IGDB, and a stale list (>24 h) queues `SyncUpcomingGamesJob` at most once per hour. Above it, signed-in users get a compact "A qué juega la gente" strip (`playingNow` prop, `null` for guests): one card per visible user with their `playing` games (viewer first, then by latest activity; max 30 users × 5 games), from `PlayingGamesQuery::forEveryone()`, filtered by `UserPolicy::viewProfile`. Right after it, a "Terminados recientemente" strip (`recentlyFinished` prop, `null` for guests, hidden when empty): games finished or abandoned by visible users in the last 30 days (users' day), newest first, max 20, with rating, 100% trophy, platform and a server-side `days_ago` (`Library\Queries\RecentlyFinishedQuery`; abandoned cards show the stamp, never the rating). Below the upcoming carousel, signed-in users get a compact "Deseados en camino" strip (`upcomingWishlist` prop, `null` for guests, hidden when empty): their wishlist games releasing in the next 90 days, soonest first, max 20, with a server-side `days_until` countdown (`Library\Queries\UpcomingWishlistQuery`). |
| `Library`     | `library_entries` (one per user+game): status playing/finished/abandoned/backlog/wishlist, rating, 100% flag (gold trophy in the UI), platform (only the game's IGDB platforms), start/finish dates. Rating, start date and 100% only for played statuses (`GameStatus::played()`; backlog and wishlist keep just the platform), finish date only for finished/abandoned. Form on the game page, `/library` with status tabs ("Todos" is what you played: it leaves out the backlog and the wishlist) plus a "Completista" tab (`?completed=1`, games at 100%), and a sort select (`?sort=`, `Library\Enums\LibrarySort`: activity, added, start/finish date, rating, title, release; missing values last), and a "Nota" select filtering by exact rating (`?rating=1..10`; combines with tabs, Completista and sort, and the tab counts follow it). Events: `GameAddedToLibrary`, `GameFinished`, `GameRated`, `GameRemovedFromLibrary` (no listeners yet). Public queries: `FinishedGamesQuery`, `PlayingGamesQuery` (`forUser`, `forEveryone`), `UpcomingWishlistQuery`, `RecentlyFinishedQuery`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `Journal`     | `/journal`: games finished in a year grouped by month, summary (count, average rating), filters: year, platform, include abandoned. No own tables.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `Friends`     | `/friends`: everyone else with an account and a username (no follow model: having an account is the membership), linking to their profile, journal and library. Controller-only, no own tables.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `Stats`       | `/u/{username}` profile, plus `/u/{username}/journal` and `/u/{username}/library` (same controllers as `/journal` and `/library`). Any signed-in user may view anyone's (`UserPolicy::viewProfile` returns true; guests are kept out by `auth`). Counts per status (the library total leaves out wishlist games), finished all-time/this year, average rating + histogram (each bar with games links to that person's library filtered by `?rating=N`; the histogram counts exactly what that "Todos" view shows), finished per year (links to journal), top 5 platforms and genres, paginated grid of played games (not backlog). No own tables: reads `Library\Queries\LibraryStatsQuery` + `FinishedGamesQuery`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `Favorites`   | Up to 5 favourite games per user (any game in our catalog, not only the library), in `favorite_games` (position 1–5, CHECK + unique per user). Edited only in `/settings/profile` (`PUT settings/favorites` with ordered slugs; picker searches through `GET settings/favorites/search`, JSON, `throttle:game-search`); both act on the signed-in user only. The profile shows them read-only and identical for every viewer, owner included; hidden when empty. Public query: `FavoriteGamesQuery`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

Header links (signed-in): Buscar juegos · Mi biblioteca · Journal · Amigos · @username (profile; "Editar perfil" there goes to settings) · Cerrar sesión.

## Roadmap

Done: 1) Google login + username · 2) IGDB search + game page · 3) Library · 4) Journal (redefined: yearly "finished games" view instead of a session diary) · 5) Profile + Stats · 6a) Profiles, journals and libraries visible to every signed-in user + `/friends`.

Next, in order:

6. **Profile privacy**: a per-user privacy setting and guest access, both decided in `UserPolicy::viewProfile` (the single place to change; the landing's "A qué juega la gente" strip already filters through it).
7. **Custom lists** (`Lists` module). Yearly lists are covered by the Journal — _owner still to confirm this scope change._
8. **Import** from Backloggd-style CSV/XLSX (owner's 2024–2026 history). Must go through `LibraryEntryData` + library actions so all invariants apply.

Out of scope for now: reviews, likes, follows, feed, notifications, mobile app, Steam import, auto-switching a game to "playing".

## Commands

```bash
sail up -d                 # start containers
sail artisan migrate       # run migrations
sail npm run dev           # Vite dev server (or: sail npm run build)
sail artisan queue:listen  # queue worker (background IGDB refreshes)
sail artisan schedule:work # scheduler (games:refresh-stale daily)
sail artisan pail          # tail the app log
sail composer test         # Pint (check) + Larastan + Pest, same as CI
sail composer lint         # format PHP with Pint
sail npm run check         # frontend lint + format check (vite-plus; also formats Markdown/JSON)
sail npm run check:fix     # frontend autofix
sail npm run types:check   # tsc --noEmit (run a build or `sail artisan wayfinder:generate` first so route helpers exist)
```

## Claude Code setup

- `.claude/` is gitignored except our own subagents. Third-party skills and agents are listed in `scripts/claude-setup.json` and installed with `sail npm run claude:setup` (re-run after a fresh clone or when the manifest changes).
- Project subagents (versioned, `.claude/agents/`; each one is whitelisted by name in `.gitignore`):
    - `backend`: endpoints, domain logic, migrations. Flags API changes for `api-contract`.
    - `frontend`: pages and components; always preloads the design skills `impeccable`, `emil-design-eng` and `taste-skill` (sources: impeccable.style, emilkowalski/skills, leonxlnx/taste-skill); the other Emil skills load on demand. Before its checks it always runs `impeccable polish` on what it touched, plus `harden`, `audit` or `adapt` when the change calls for them.
    - `test-writer`: writes and runs Pest tests until they pass.
    - `api-contract` (read-only): checks frontend calls and TS types against routes, Form Requests and Resources.
    - `code-reviewer` (read-only): reviews the diff before a commit or PR.
- A new versioned agent needs its own `!/.claude/agents/<name>.md` line in `.gitignore`.

## Gotchas

- The kit's `.gitignore` used to ignore `/CLAUDE.md`; it's versioned now on purpose.
- PHP tests run without Vite (`withoutVite()` in `TestCase`); Inertia's `ensure_pages_exist` still fails if a page file is missing.
- In Pest, the first matching `Http::fake()` wins: fake per test, not in `beforeEach` plus overrides.
- Faker's `words()` is typed `array|string`; use `sentence()` in factories to keep Larastan happy.
- `TestCase::setUp()` marks the upcoming sync as attempted (`QueueUpcomingGamesSyncAction::ATTEMPT_CACHE_KEY`), so visiting `/` never syncs in tests (`QUEUE_CONNECTION=sync` would run it inline); tests of that path `Cache::forget()` it.
- `app.user_timezone` (`Europe/Madrid`, no env var) decides which calendar day is "today" for user-facing windows (`UpcomingGamesQuery::today()`); the app clock and stored dates stay UTC (release dates are IGDB's UTC day).
- Routes: `games/search` is declared before `games/{game}`; the slug `search` is reserved by `UpsertGameAction`.
- `vp check` formats `*.md` and fixtures too: run `sail npm run check:fix` before committing docs.
- Production = one container (`Dockerfile`): FrankenPHP + `queue:work` + `schedule:work` under supervisord. `docker/start.sh` runs `migrate --force` on every boot, so **migrations must be backward compatible** (the old version keeps serving during a deploy). Free plan sleeps after ~15 min idle (worker/scheduler sleep too); an external ping to `/up` keeps it awake.
- `trustProxies(at: '*')` in `bootstrap/app.php` is needed behind Render's proxy (https URLs, OAuth callback).
- Sign-up is limited by `ALLOWED_EMAILS` (`auth.allowed_emails`, checked in `AuthenticateWithProviderAction` only for new accounts). Empty = open (local, tests). Google's OAuth _Testing_ mode is **not** our access control.
- Any new env var used in production must be added to `render.yaml` (`sync: false` for secrets) and the README table.
