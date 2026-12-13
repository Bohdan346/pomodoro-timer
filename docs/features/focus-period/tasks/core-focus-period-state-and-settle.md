---
id: T1
title: "Define the focus-period state, actions and settle-first reducer with start, tick and the view selector"
layer: "domain"
deps: []
blocks: ["T2", "T3", "T4", "T7"]
acs: ["AC-01", "AC-06", "AC-09"]
files_hint: ["src/core/focusPeriod.ts", "src/core/focusPeriod.test.ts", "src/core/index.ts"]
owner: "Богдан Желіба"
estimate: "M"
context_budget: "M"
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

# T1 — Define the focus-period state, actions and settle-first reducer with start, tick and the view selector

## Place in the sequence

- **Blocked by:** — · **Blocks:** T2 — pause, resume and the Start guard; T3 — clock-jump re-anchoring; T4 — the reset question; T7 — the `useFocusPeriod` hook · **Wave:** 1. It fixes the core contract (state union, full action union, view) that every later task builds on, and it can start alongside T5.
- **Lane:** shares `src/core/focusPeriod.ts` (+ its test and `src/core/index.ts`) with T1–T4, so they run one after another, not in parallel.

## Why (user story)

> **As the** Owner
> **I want** to start a 25-minute focus period and watch its remaining time count down
> **So that** I always know how much focus time is left
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

> **As the** Owner
> **I want** a clear finished state at 00:00 in which only reset is possible
> **So that** I know focus time is over and what to do next
>
> — `spec.md §4, US-05, verbatim` · full text: [spec.md](../spec.md)

This task gives core the running → finished life of a focus period and the rounded-up displayed seconds. Pause/resume (T2), clock jumps (T3) and reset (T4) plug into the same reducer.

## Inlined context

> **Committed approach:** a focus period is one countdown whose state is always worked out from its end time and the current real time. Before every screen refresh and every Owner action (start, pause, reset), the app first checks whether the end time has already passed. This means the period can never be shown as running, or be paused, after its time is up.
> …
> - The displayed seconds are rounded up, so 00:00 appears only when the period is finished (owner decision, this session).
>
> — `spec.md §1, committed approach + traceability, abridged` · full text: [spec.md](../spec.md)

> 1. **A settle-first reducer.** One pure `focusPeriodReducer(state, action)`. Every action carries `now`, and the reducer settles (running and `now >= endsAt` → finished) before it applies the action.
> …
> - The focus length comes in as a parameter (`lengthMs`), so `custom-durations` can supply it from settings without changing the reducer (SAD §2).
>
> — `adr/0001, chosen option 1 + Consequences/Neutral, abridged` · full text: [ADR-0001](../adr/0001-model-the-focus-period-as-a-settle-first-reducer.md)

> │   ├── focusPeriod.ts          FocusPeriod state union (idle | running | paused | finished),
> │   │                           actions (each carries `now`), focusPeriodReducer (settle-first,
> │   │                           backward-jump re-anchoring, 500 ms Pause guard, reset question),
> │   │                           view selector: displayed seconds (rounded up) + available controls
> │   ├── focusPeriod.test.ts     table tests with fixed `now` values
> │   └── index.ts                re-exports the public core API
>
> — `sad.md §5, internal decomposition (src/core), verbatim` · full text: [sad.md](../sad.md)

> | Error handling | Expected situations are values: an action that does not apply to the current state (for example Pause while idle, or Resume while running) returns the state unchanged. Only programmer errors throw, such as the exhaustive `never` branch of the action switch | `CLAUDE.md` §Errors |
>
> — `sad.md §8, Error handling row, verbatim` · full text: [sad.md](../sad.md)

> | End time (`endsAt`) | The wall-clock moment (ms since epoch) at which a running focus period finishes. Remaining time = `endsAt - now`, clamped to `[0, lengthMs]` |
>
> — `sad.md §12, End time, abridged` · full text: [sad.md](../sad.md)

> | State | Controls shown |
> |---|---|
> | idle | Start |
> | running | Pause, Reset |
> | paused | Resume, Reset |
> | finished | Start (unavailable), Reset — Pause is not shown |
>
> “Unavailable” means the control stays visible but greyed out, is announced as unavailable, and is skipped by Tab.
>
> — `spec.md §5, controls per state, verbatim` · full text: [spec.md](../spec.md)

**Core contract decided by this breakdown (not upstream text, so implementers may adjust the names):** fix the **whole** action union now (`start`, `pause`, `resume`, `tick`, `resetPressed`, `resetConfirmed`, `resetDeclined`, each with `now: number`), so T2–T4 and T7 compile against a stable type. Actions whose rules land in T2/T4 return the state unchanged here, which SAD §8 allows. The running state carries `endsAt`, `startedAt` and `lastNow` (ADR-0001), and every state carries `lengthMs` and `resetQuestionOpen: boolean` (the flag is read by T4). A pure `selectFocusView(state)` returns the status, `remainingMs` (clamped), the displayed seconds (`Math.ceil(remainingMs / 1000)`) and the controls from the table above. T7 needs `remainingMs` to schedule the next boundary.

> `src/core/` holds the timer rules as pure TypeScript. It has **no React, no DOM, no `localStorage`, and no clock
> access**: never call `Date.now()` or `new Date()` there. Functions take `now` (ms since epoch) as an argument.
>
> — `CLAUDE.md §Module boundaries, verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

> A running period stores `endsAt`, and remaining time is `endsAt - now`. Never count ticks, because browsers
> slow down timers in background tabs.
>
> — `CLAUDE.md §Time, verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

> Expected situations are values, not exceptions. Core returns states, and storage falls back to defaults on
> missing, unparseable or invalid data. Throw only for programmer errors.
>
> — `CLAUDE.md §Errors, verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full
([spec.md](../spec.md) · [sad.md](../sad.md) · [screens.md](../screens.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-01 — happy

> **Given** the focus period is idle at 25:00
> **When** the Owner starts it
> **Then** the focus period is running, its remaining time counts down from 25:00 — while the tab is visible every value from 25:00 down to 00:01 appears exactly once, in order, none skipped or repeated — and the controls offer Pause and Reset instead of Start
>
> — `spec.md §5, AC-01, verbatim` · full text: [spec.md](../spec.md)

### AC-06 — happy

> **Given** the focus period is running
> **When** its remaining time reaches zero
> **Then** the focus period is finished: it shows 00:00 and the message “Focus finished — press Reset to start a new focus period.”, Start is unavailable and Pause is not shown, Reset makes it idle at 25:00 straight away without a confirmation, and keyboard focus is on Reset
>
> — `spec.md §5, AC-06, verbatim` · full text: [spec.md](../spec.md)

### AC-09 — domain invariant

> **Given** the Owner has just started a focus period
> **When** the remaining time is shown
> **Then** the seconds round up: 25:00 right after starting, 00:01 during the final second, and 00:00 only once the focus period is finished, because 00:00 is shown only for a finished focus period
>
> — `spec.md §5, AC-09, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Define the `FocusPeriodState` union (idle | running | paused | finished), with `lengthMs` and `resetQuestionOpen` on every state and `endsAt`, `startedAt` and `lastNow` on running, plus `initialFocusPeriod(lengthMs)` — `src/core/focusPeriod.ts`
- [ ] Define the full `FocusPeriodAction` union, each action carrying `now` — `src/core/focusPeriod.ts`
- [ ] Implement `focusPeriodReducer`: settle first (running and `now >= endsAt` → finished), then `start` (idle → running, `endsAt = now + lengthMs`) and `tick` (settle only, update `lastNow`). Other actions return the state unchanged for now, and an exhaustive `never` branch throws — `src/core/focusPeriod.ts`
- [ ] Implement `selectFocusView(state)`: status, clamped `remainingMs`, rounded-up displayed seconds and the controls per state (finished: Start disabled, Reset, no Pause) — `src/core/focusPeriod.ts`
- [ ] Re-export the public API and drop the `CORE_VERSION` placeholder only if nothing imports it — `src/core/index.ts`
- [ ] Write the table tests (state, action, `now`) → state/view with fixed `now` values — `src/core/focusPeriod.test.ts`

## Edge cases

| Case | Behaviour |
|---|---|
| `tick` with `now === endsAt` | finished, 00:00 (settle uses `now >= endsAt`) |
| `tick` 1 ms after start | running, displayed 25:00 (rounded up; AC-09) |
| `tick` 1 ms before `endsAt` | running, displayed 00:01, never 00:00 (AC-09) |
| `start` while running, paused or finished | state unchanged (SAD §8, a value, not an exception) |
| `tick` while idle, paused or finished | state unchanged |
| unknown action type at runtime | the exhaustive `never` branch throws (a programmer error) |

## Definition of Done

- [ ] `src/core/focusPeriod.test.ts` passes: start → running 25:00 with Pause and Reset; tick sequence → 24:59 … 00:01 rounded up; tick at or after `endsAt` → finished 00:00, Start disabled, no Pause
- [ ] the core files import nothing from React, `src/ui` or `src/storage`, and never call `Date.now()` / `new Date()`
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` and `npm run build` (`tsc -b`) clean; `npm test` green
