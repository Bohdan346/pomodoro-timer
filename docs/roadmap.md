---
status: living
updated_at: "2026-12-13"
---

# Roadmap — pomodoro-timer

> **A decomposition, not a promise.** The overall idea broken into incremental steps: what each
> step is, where it comes from, how big it is — or that nobody has looked at it yet — and in which
> order, and parallel lanes, we walk them. **No dates** (except shipped history), **no scores** —
> order is the prioritization. The *solution* for any step lives in its `docs/features/<slug>/`
> spec, not here.

## Destination

The owner opens the Pomodoro timer in a browser at its GitHub Pages URL and runs a full working day of focus/short-break/long-break cycles at their own durations, with a visual cue at every period end — built end to end through the SDD lifecycle.

## Steps

| # | Slug | Step | Source | Size | Status |
|---|---|---|---|:---:|---|
| 1 | `_scaffold` | Project skeleton — the app builds, boots, tests and lints, and CI is ready | `architecture-map.md` §Module inventory | S | shipped |
| 2 | [`focus-period`](features/focus-period/spec.md) | Run a focus period — start, pause and reset one focus countdown at the default length, drift-free in a background tab | `idea-brief.md` §7. Recommendation | S | shipped |
| 3 | `focus-break-cycle` | Focus/break cycle with long break — focus → short break, with a long break after every 4th focus session and a visible session counter | `idea-brief.md` §7. Recommendation | S | idea |
| 4 | `period-end-cue` | End-of-period visual cue — the page and the tab title change when a period ends | `idea-brief.md` §7. Recommendation | XS | idea |
| 5 | `custom-durations` | Custom durations — set the focus, short-break and long-break lengths, saved across visits (the interval stays fixed at 4) | `idea-brief.md` §7. Recommendation | S | idea |
| 6 | `github-pages-deploy` | Live on GitHub Pages — the first real deploy, so the app is reachable at its public URL | `architecture-map.md` §Constraints & known tech-debt | XS | shipped |

## Not yet specified

None. Every step can already be stated precisely; nothing is fog.

## Out of scope

- Browser/system notifications and sound. The owner chose a visual-only cue (`idea-brief.md` §5).
- History and statistics of completed sessions. Not in v1, so whether breaks were actually taken isn't recorded (`idea-brief.md` §5).
- Task labels on focus sessions. Not in v1 (`idea-brief.md` §5).
- A customizable long-break interval. "Every 4 sessions" is fixed; this was the owner's decision during the roadmap pass.
- A backend or settings sync across devices. Settings stay in `localStorage` (ADR-0003).

## Open decisions

None. D1, D2 and D3 are closed (see Decisions so far).

## Decisions so far

- Build a browser web app: a personal, learning-first project taken through the full SDD lifecycle → [`docs/idea-brief.md` §7](idea-brief.md)
- End-of-period cue is visual-only (page plus tab title) → [`docs/idea-brief.md` §5](idea-brief.md)
- React + TypeScript + Vite → [`ADR-0001`](adr/0001-build-with-react-typescript-and-vite.md)
- Timer rules live in a pure core that takes `now` as an argument, so a background tab can't make it drift → [`ADR-0002`](adr/0002-keep-timer-rules-in-a-pure-core.md)
- Settings live in versioned `localStorage`, with no backend → [`ADR-0003`](adr/0003-store-settings-in-localstorage-without-a-backend.md)
- CI runs on GitHub Actions and deploys to GitHub Pages → [`ADR-0004`](adr/0004-ci-with-github-actions-deploy-to-github-pages.md)
- The default lengths are the classic 25 / 5 / 15 minutes: focus 25, short break 5, long break 15. The Owner decided this on 2026-12-13, and `custom-durations` will make all three adjustable. Roadmap D1 is closed → this file
- The design canon was set up with `/sdd:design-system` (Figma) before the first UI step, `focus-period`, on 2026-12-12. Roadmap D2 is closed → [`docs/design-system.md`](design-system.md)
- The GitHub repo `Bohdan346/pomodoro-timer` is public, `main` is the default branch, and Pages → Source is "GitHub Actions". Public, because Pages on a private repo needs a paid plan and the site would be public anyway. Roadmap D3 is closed, 2026-12-13 → this file
- Long-break length is customizable, the interval stays fixed at 4, and the waves run as drafted. The owner decided this in the roadmap pass → this file

## Dependency graph

```mermaid
flowchart LR
  s1["1 · Skeleton"] -->|needs build, test harness, core/ui modules| s2["2 · Focus period"]
  s1 -->|needs the CI workflow and Vite base| s6["6 · GitHub Pages"]
  s2 -->|extends the period state machine| s3["3 · Cycle + long break"]
  s2 -->|needs a period that ends| s4["4 · Visual cue"]
  s3 -->|settings include the long-break length| s5["5 · Custom durations"]
```

## Execution path

| Wave | Steps | Zone per step (why parallel-safe) | Unlocks |
|:---:|---|---|---|
| 1 | 1 | repo root + `src/` skeleton (new) | 2, 6 |
| 2 | 2 ∥ 6 | 2: `src/core/` + `src/ui/` (new) · 6: `.github/workflows/` (new) + GitHub repo settings (disjoint) | 3, 4 |
| 3 | 3 ∥ 4 | 3: `src/core/` cycle rules (new) · 4: a new title/cue hook in `src/ui/` (new). They only share one line of wiring in `src/ui/App.tsx`, so expect a small merge | 5 |
| 4 | 5 | 5: `src/storage/` + settings UI in `src/ui/` (new) | — |

## Shipped

| Step | Shipped | Link |
|---|---|---|
| 1 · `_scaffold` | 2026-12-08 | commit `8f3e4df` (the CI workflow first ran on GitHub with step 6, 2026-12-13) |
| 2 · `focus-period` | 2026-12-12 | [changelog](features/focus-period/_ship/changelog.md) · [PR #1](https://github.com/Bohdan346/pomodoro-timer/pull/1) |
| 6 · `github-pages-deploy` | 2026-12-13 | https://bohdan346.github.io/pomodoro-timer/ · first deploy from merge `5323cd1` ([CI run](https://github.com/Bohdan346/pomodoro-timer/actions/runs/49044954343)) |
