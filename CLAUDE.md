# pomodoro-timer

A personal Pomodoro timer that runs fully in the browser: React + TypeScript (strict) + Vite, no backend.
The source of truth for architecture is `docs/architecture-map.md`; decisions live in `docs/adr/`.

## Commands

| Task                                                 | Command            |
| ---------------------------------------------------- | ------------------ |
| Dev server                                           | `npm run dev`      |
| Build (`tsc -b && vite build` → `dist/`)             | `npm run build`    |
| Unit + component tests (Vitest, jsdom)               | `npm test`         |
| End-to-end tests (Playwright against `vite preview`) | `npm run test:e2e` |
| Lint (ESLint flat config)                            | `npm run lint`     |
| Format (Prettier)                                    | `npm run format`   |

First-time e2e setup: `npx playwright install chromium`.

## Module boundaries (ADR-0002)

- `src/core/` holds the timer rules as pure TypeScript. It has **no React, no DOM, no `localStorage`, and no clock
  access**: never call `Date.now()` or `new Date()` there. Functions take `now` (ms since epoch) as an argument.
- `src/ui/` holds the React components and hooks. It owns the `Date.now()` tick, renders state and forwards actions to core.
- `src/storage/` is the only module that touches `localStorage`.
- `src/main.tsx` mounts `<App />` from `src/ui/App.tsx`.
- Dependencies point one way: `ui → core`, `ui → storage → core` (types only). ESLint's
  `no-restricted-imports` fails any import of React, `src/ui` or `src/storage` from `src/core`.

## Time

A running period stores `endsAt`, and remaining time is `endsAt - now`. Never count ticks, because browsers
slow down timers in background tabs.

## Errors

Expected situations are values, not exceptions. Core returns states, and storage falls back to defaults on
missing, unparseable or invalid data. Throw only for programmer errors.

## Storage (ADR-0003)

There's one versioned JSON object under one key (`pomodoro.settings.v1`) in `src/storage/settings.ts`, validated on read.
A shape change means a new version plus a read-time upgrade, which stands in for migrations. There's no database.

## Tests

- Unit and component tests sit next to their source as `*.test.ts` / `*.test.tsx`.
- Core tests are pure and pass fixed `now` values.
- Component tests use React Testing Library and `vi.useFakeTimers()`.
- E2E tests live in `e2e/*.spec.ts`, one Playwright check per user-visible flow.

## Styling

- Styles use CSS Modules (`*.module.css`), with design tokens as CSS custom properties in `src/ui/tokens.css`.
- There's no component library. Shared components go in `src/ui/components/`.

## Deploy (ADR-0004)

- GitHub Actions (`.github/workflows/ci.yml`) runs lint, test, test:e2e and build on push and PR, and deploys `dist/` to GitHub Pages from `main`.
- Vite `base` is `/pomodoro-timer/` for build and preview, and must match the GitHub repo name.
