---
id: T10
title: "Replace the App placeholder with <FocusTimer lengthMs={FOCUS_LENGTH_MS} /> and update the App and smoke tests"
layer: "wiring"
deps: ["T8"]
blocks: ["T11"]
acs: ["AC-13"]
files_hint: ["src/ui/App.tsx", "src/ui/App.module.css", "src/ui/App.test.tsx", "e2e/smoke.spec.ts"]
owner: "Богдан Желіба"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

<!-- The governing rule of this file: **inline the slice the task actually needs, name where it came
from, and keep the link as the fallback for when the slice turns out not to be enough.**
Every inlined chunk ends with a provenance signature `<file> §<section>, <identifier>, verbatim|abridged`.
An inline is a snapshot taken at breakdown time (2026-12-12); the source always wins.

**To the executing agent:** work from what is inlined here. If a slice is insufficient, ambiguous,
or contradicts the code in front of you, open the named file for the full text and follow that.
Do not invent the missing part. -->

# T10 — Replace the App placeholder with <FocusTimer lengthMs={FOCUS_LENGTH_MS} /> and update the App and smoke tests

## Place in the sequence

- **Blocked by:** T8 — FocusTimer screen · **Blocks:** T11 — e2e run/pause/finish flows · **Wave:** 4, in parallel with T9 (no shared files).
- **Lane:** its own lane.

## Why (user story)

> **As the** Owner
> **I want** to start a 25-minute focus period and watch its remaining time count down
> **So that** I always know how much focus time is left
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

This task makes the timer the app's page, with each tab holding its own focus period.

## Inlined context

> │   ├── App.tsx                 renders <FocusTimer lengthMs={FOCUS_LENGTH_MS} />, replacing the placeholder
>
> — `sad.md §5, internal decomposition (src/ui), verbatim` · full text: [sad.md](../sad.md)

> - **No storage in this slice.** Timer state lives only in the open tab and is lost on reload (spec §3). The focus length is a fixed 25 minutes (1 500 000 ms), defined as a constant in `src/ui/`. `src/storage/settings.ts` is not read or written.
>
> — `sad.md §2, technical constraints, abridged` · full text: [sad.md](../sad.md)

> | Cross-tab isolation | No `BroadcastChannel`, `storage` events or shared workers. Each tab runs its own independent focus period, which is what makes AC-13 hold | spec §6.1; SAD §3 |
>
> — `sad.md §8, Cross-tab isolation row, verbatim` · full text: [sad.md](../sad.md)

**Current code (breakdown-time read):** `src/ui/App.tsx` renders `<main>` with an `<h1>Pomodoro Timer</h1>` placeholder. `src/ui/App.test.tsx` and `e2e/smoke.spec.ts` assert that heading; update both to the real screen. The document `<title>` stays "Pomodoro Timer" (spec §3: this slice does not change the tab title).

**Fallback:** insufficient or contradicted by the code → read the named file in full
([spec.md](../spec.md) · [sad.md](../sad.md) · [screens.md](../screens.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-13 — authorization

> **Given** the Owner has a focus period running in one browser tab
> **When** the app is opened in a second tab or on another device
> **Then** the second tab shows its own idle focus period at 25:00 and cannot see, pause or reset the running one, because a focus period belongs only to the tab where it was started
>
> — `spec.md §5, AC-13, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Export `FOCUS_LENGTH_MS = 25 * 60 * 1000` and render `<FocusTimer lengthMs={FOCUS_LENGTH_MS} />` inside `<main>` — `src/ui/App.tsx`, `src/ui/App.module.css`
- [ ] App test: renders 25:00 and Start — `src/ui/App.test.tsx`
- [ ] Smoke e2e: title unchanged, 25:00 visible; a second `context.newPage()` shows its own idle 25:00 while the first runs (AC-13) — `e2e/smoke.spec.ts`

## Edge cases

| Case | Behaviour |
|---|---|
| Reload while running | idle at 25:00 (spec §3, accepted debt), with no "leave this page?" warning |
| Second tab opened while the first runs | its own idle 25:00; no channel between tabs (AC-13) |
| Tab title | unchanged, "Pomodoro Timer" |

## Definition of Done

- [ ] `src/ui/App.test.tsx` and `e2e/smoke.spec.ts` pass, the latter including the AC-13 two-page check
- [ ] `src/storage/` is not imported by any new code; `npm run build` succeeds
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` and `npm run build` (`tsc -b`) clean; `npm test` green
