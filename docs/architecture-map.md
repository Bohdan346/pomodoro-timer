---
status: current
mode: greenfield-bootstrap # current (brownfield scan) | greenfield-bootstrap (target foundation)
updated_at: "2026-12-08"
reflects_commit: "4abe957"
# machine-readable keys — filled by survey from the explorer's findings; "" = unknown, NEVER guessed.
# implement's command-detection cascade reads test_cmd/lint_cmd right after the settings override.
language: "typescript"   # primary language/runtime, e.g. "go 1.22"
build_cmd: "npm run build"            # the command that builds the repo
test_cmd: "npm test"             # unit-test command the repo actually uses
lint_cmd: "npm run lint"             # lint command the repo actually uses
migration_tool: ""       # e.g. "golang-migrate", "alembic", "prisma migrate"
frontend: "react + vite + css modules"             # "" = no frontend; else the framework/kit, e.g. "react + tailwind"
---

# Architecture map — pomodoro-timer

> This is the **target foundation** (`mode: greenfield-bootstrap`). The repo has no code yet: the
> files named here are created by `/sdd:scaffold` from `docs/features/_scaffold/tasks.json`, which
> is noted on each line as "(created by S#)". Once scaffold has run, re-run `survey` to turn this
> into a map of what actually exists. Specify, design, data-model and implement read this file.
> The foundational decisions behind it are recorded in `docs/adr/`.

## Stack

- Language / runtime: TypeScript (strict), running in the browser. Node.js is only used for tooling. *(decided, ADR-0001)*
- Frameworks: React with Vite as the dev server and bundler. *(decided, ADR-0001)*
- Package manager: npm (the default that comes with Node.js; not separately chosen)
- Build: `npm run build`, which runs `tsc -b && vite build` and outputs static files to `dist/`
- Unit and component tests: `npm test`, which runs `vitest run`, with React Testing Library and the jsdom environment
- End-to-end tests: `npm run test:e2e`, which runs `playwright test` against the built app
- Lint and format: `npm run lint` (ESLint) and `npm run format` (Prettier)
- CI/CD: GitHub Actions, deploying to GitHub Pages. *(decided, ADR-0004)*

## C4 — target baseline

```mermaid
C4Container
    title Target containers - pomodoro-timer
    Person(owner, "Owner", "Single user running focus and break periods")
    Container(spa, "Pomodoro web app", "React + TypeScript, static files", "Timer UI and timer rules, runs fully in the browser")
    ContainerDb(store, "localStorage", "Browser storage", "Saved settings: durations, long-break interval")
    System_Ext(pages, "GitHub Pages", "Static file hosting")
    Rel(owner, spa, "Uses in a browser tab")
    Rel(spa, store, "Reads and writes settings")
    Rel(pages, spa, "Serves the built files")
```

There's no backend and no server-side datastore. The deployed app is the `dist/` folder of static files.

## Module inventory

This is the target layout, created by `/sdd:scaffold`. The style is a pure core with a thin UI. *(decided, ADR-0002)*

| Module | Path | Layers | Wired at | Responsibility |
|---|---|---|---|---|
| core | `src/core/` | domain (pure TypeScript: no React, DOM or clock access) | imported by `src/ui/` | Timer rules: state transitions, remaining time computed from timestamps, the focus/break/long-break cycle |
| ui | `src/ui/` | presentation (React components + hooks) | `src/main.tsx` → `src/ui/App.tsx` | Renders state, forwards user actions to core, owns the clock tick and visual cues |
| storage | `src/storage/` | infra (browser API adapter) | used by `src/ui/` | Loads/saves settings from `localStorage`; the only module that touches it |
| entry | `src/main.tsx` | bootstrap | `index.html` | Mounts the React root |

Dependencies only point one way: `ui → core` and `ui → storage → core` (types only). `core` imports nothing from `ui`, `storage`, React or the DOM. This rule is enforced by an ESLint `no-restricted-imports` rule in `eslint.config.js` (created by S4).

## Conventions (the rules a new feature must match)

Every file cited below is a target, created by the scaffold task named in brackets.

- **Module wiring:** plain ES module imports, with no dependency-injection container. `src/main.tsx` mounts `<App />` (S1).
- **Time:** `core` never reads the clock. Functions take `now` (milliseconds since the epoch) as an argument. A running period stores `endsAt`, and remaining time is `endsAt - now`, so a slowed background tab can't make the timer drift. The `ui` layer owns the `Date.now()` tick, for example in `src/ui/useNow.ts` (added by the first feature that needs it).
- **Error handling:** expected situations are values, not exceptions. `core` returns states, and `storage` falls back to default settings when stored data is missing, unparseable or fails validation. Exceptions are reserved for programmer errors. The pattern lives in `src/storage/settings.ts` (S3).
- **IDs:** not needed in v1, since there are no persisted entities beyond a single settings object.
- **Persistence:** only `src/storage/` touches `localStorage`. It stores one versioned JSON object under one key, for example `pomodoro.settings.v1`. A shape change means a new version plus a read-time upgrade, which takes the place of migrations (S3, ADR-0003).
- **Migrations:** none. There's no database. See Persistence.
- **Tests:**
  - Each test file sits next to its source as `*.test.ts` / `*.test.tsx`, run by Vitest with jsdom. Core tests are pure and pass fixed `now` values. Component tests use React Testing Library and `vi.useFakeTimers()` (S2: `src/core/smoke.test.ts`, `src/ui/App.test.tsx`).
  - End-to-end tests live in `e2e/*.spec.ts` and run with Playwright against `vite preview` (S2: `e2e/smoke.spec.ts`).
- **Inter-module communication:** direct function calls. Core state is held in React state or a reducer in `ui`.
- **UI / styling:** CSS Modules (`*.module.css`), with design tokens as CSS custom properties in `src/ui/tokens.css` (S1). No component library. Details are in the next section.
- **Formatting / lint:** Prettier formats the code, and ESLint (flat config, `typescript-eslint` + `eslint-plugin-react-hooks`) lints it. CI fails on any lint error (S4 config, S5 CI).

## Datastores

| Store | Engine | Accessed via | Notes |
|---|---|---|---|
| Settings (durations, long-break interval) | Browser `localStorage` | one small module, `src/storage/settings.ts`: read/write versioned JSON under a single key and validate on read | No backend, no SQL, no migration tool. Bump the key's version field when the stored shape changes. *(decided, ADR-0003)* |

## Frontend / UI foundation

- **Component library / design system:** none from a third party. Shared components go in `src/ui/components/` (S1, initially empty). Run `/sdd:design-system` before the first UI feature to set up the design system properly.
- **Design tokens:** CSS custom properties for colours, spacing and type scale, in `src/ui/tokens.css` (S1).
- **Styling approach:** CSS Modules, which Vite supports with no extra dependency. This is a default, not separately chosen in the survey, and is cheap to change before the first feature.
- **Shared primitives:** none yet. The first feature adds them to `src/ui/components/`.
- **State / data-fetching:** React state or `useReducer` around pure `core` transitions. There's no server data, so no data-fetching library.
- **Closest UI precedent:** `src/ui/App.tsx`, a placeholder shell (S1).

## Where things live / closest precedents

- New timer rules go in `src/core/` as pure functions with a co-located `*.test.ts`.
- A new screen or UI component goes in `src/ui/`, built from `src/ui/components/` and `tokens.css`, with a co-located `*.test.tsx`.
- New persisted settings go in `src/storage/settings.ts`, bumping the stored version.
- A new user-visible flow gets one Playwright check in `e2e/`.

## Constraints & known tech-debt

- **Background tabs:** browsers slow down timers in background tabs, so the remaining time must be computed from timestamps (see the Time convention) and never by counting ticks.
- **Visual-only cue:** the end of a period is shown only on the page and in the tab title. Notifications and sound are out of scope for v1 (`docs/idea-brief.md` §5).
- **GitHub Pages subpath:** the site is served from `/<repo>/`, so Vite's `base` must match the GitHub repo name, `/pomodoro-timer/` (S5).
- **No GitHub remote yet:** deployment needs the owner to create the GitHub repo, push to it, and set Pages → Source to "GitHub Actions". CI files can be written before this, but the first deploy can't run until then.
- **Single-device settings:** `localStorage` doesn't sync across browsers or devices (ADR-0003).

## Reconciliation with the authored architecture doc

There's no authored architecture doc, so this map is the reference. The input intent came from `docs/idea-brief.md`: a personal browser web app, a learning project taken through the full SDD lifecycle, outcome ready-for-specify.
