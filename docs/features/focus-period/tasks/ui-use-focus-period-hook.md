---
id: T7
title: "Build the useFocusPeriod hook: useReducer, Date.now, the next-second-boundary timeout and visibility/focus resync"
layer: "ui"
deps: ["T1"]
blocks: ["T8"]
acs: ["AC-01", "AC-11", "AC-12"]
files_hint: ["src/ui/useFocusPeriod.ts", "src/ui/useFocusPeriod.test.tsx"]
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

# T7 — Build the useFocusPeriod hook: useReducer, Date.now, the next-second-boundary timeout and visibility/focus resync

## Place in the sequence

- **Blocked by:** T1 — state, actions and settle-first reducer · **Blocks:** T8 — the FocusTimer screen · **Wave:** 2, in parallel with T2–T4 and T6.
- **Lane:** its own lane.

## Why (user story)

> **As the** Owner
> **I want** to start a 25-minute focus period and watch its remaining time count down
> **So that** I always know how much focus time is left
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

> **As the** Owner
> **I want** the remaining time to be correct when I come back from another window or wake my computer
> **So that** I can rely on the timer while I work elsewhere
>
> — `spec.md §4, US-04, verbatim` · full text: [spec.md](../spec.md)

This task owns the clock: it feeds `tick` actions to core at the right moments, so the countdown is exact while visible and catches up on return.

## Inlined context

> 1. **A timeout to the next displayed-second boundary.** After each update, set one `setTimeout` for the moment the rounded-up remaining seconds will change (`remainingMs % 1000`, plus a few ms of margin), re-reading `Date.now()` each time.
> …
> - In both options, the hook also dispatches an immediate tick on `visibilitychange` (when the tab becomes visible) and on window `focus`. This is what makes the timer catch up within 1 s of the Owner returning (AC-11, AC-12). The scheduled timeout alone would wait up to a minute after a hidden period.
> - No timeout is scheduled while the period is idle, paused or finished, because nothing on screen changes until the Owner acts.
> - Under React `StrictMode` the effect runs twice in development. Its cleanup must clear the pending timeout, or two timers run.
>
> — `adr/0002, chosen option 1 + Consequences, abridged` · full text: [ADR-0002](../adr/0002-schedule-each-update-for-the-next-second-boundary.md)

> 5. **State hosted in a `useReducer` inside one `useFocusPeriod` hook.** `src/ui/useFocusPeriod.ts` holds `useReducer(focusPeriodReducer)`, owns `Date.now()`, the boundary timeout and the visibility/focus listeners, and returns a ready-to-render view plus action callbacks.
>
> — `sad.md §4, choice 5, abridged` · full text: [sad.md](../sad.md)

> - **ADR-0002 refinement (candidate, not written):** the flows cancel the pending boundary timeout whenever the period leaves running (paused, idle after reset, finished), and reschedule it on resume and on return to the tab.
>
> — `sad.md §6, flagged for later stages, abridged` · full text: [sad.md](../sad.md)

> | Accuracy of the remaining time shown, tab visible | within ±1 s of the true remaining time | component tests with fixed clock values |
> | Finished state recognised, tab visible | ≤ 1 s after the end time | component test |
> | Finished state recognised, tab hidden | while the tab is hidden, the focus period's state becomes finished at the first update after the end time, ≤ 60 s late (the documented Chrome limit for hidden tabs); checked as state, since nothing is shown while hidden in this slice | component test that simulates the hidden-tab update rate (one update per 60 s) and checks the state, not the screen; the return to the tab is covered by the end-to-end test above |
>
> — `spec.md §6, NFR rows (visible accuracy, finished visible/hidden), verbatim` · full text: [spec.md](../spec.md)

> A running period stores `endsAt`, and remaining time is `endsAt - now`. Never count ticks, because browsers
> slow down timers in background tabs.
>
> — `CLAUDE.md §Time, verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

> - Component tests use React Testing Library and `vi.useFakeTimers()`.
>
> — `CLAUDE.md §Tests, verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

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

### AC-11 — cross-context

> **Given** the focus period is running with 20:00 left
> **When** the Owner works in another window or tab for 7 minutes and comes back
> **Then** within 1 second of the tab becoming visible, the timer shows 13:00 (give or take 1 second)
>
> — `spec.md §5, AC-11, verbatim` · full text: [spec.md](../spec.md)

### AC-12 — cross-context

> **Given** the focus period is running with 15:00 left
> **When** the computer sleeps for 30 minutes and the Owner returns to it
> **Then** the focus period is shown as finished within 1 second of the Owner returning — whichever comes first of the tab becoming visible, the window regaining focus, or the next screen update — because time asleep counts as elapsed. The automated test simulates sleep as a clock jump with no updates in between; real sleep is checked by hand at ship (§8)
>
> — `spec.md §5, AC-12, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] `useFocusPeriod(lengthMs)`: `useReducer(focusPeriodReducer, lengthMs, initialFocusPeriod)`. Each callback (`start`, `pause`, `resume`, `resetPressed`, `resetConfirmed`, `resetDeclined`) dispatches with `now: Date.now()`. Return `{ view: selectFocusView(state), ...callbacks }` — `src/ui/useFocusPeriod.ts`
- [ ] Effect: while running, `setTimeout(tick, remainingMs % 1000 || 1000, plus a few ms of margin)`; the cleanup clears it; no timeout unless running — `src/ui/useFocusPeriod.ts`
- [ ] Effect: on `visibilitychange` (when visible) and window `focus`, dispatch `tick` with `Date.now()`; the cleanup removes the listeners — `src/ui/useFocusPeriod.ts`
- [ ] Fake-timer tests (`vi.useFakeTimers()` + `vi.setSystemTime()`, `renderHook`): sequence of every displayed value, finish ≤ 1 s, hidden rate (advance the system time in 60 s steps), resync on events, `vi.getTimerCount()` is 1 — `src/ui/useFocusPeriod.test.tsx`

## Edge cases

| Case | Behaviour |
|---|---|
| `remainingMs % 1000 === 0` | schedule a full 1000 ms (plus margin), never 0 ms in a busy loop |
| Timer fires a few ms early | the margin plus the rounded-up view means no value repeats or is skipped (AC-01) |
| Tab hidden, timer throttled to 60 s, end passes | state finished at the first throttled tick (≤ 60 s, spec §6) |
| `visibilitychange` to hidden | no tick needed; only becoming visible resyncs |
| StrictMode mounts the effect twice | exactly one pending timeout (§11 risk) |
| Paused, idle or finished | no pending timeout |

## Definition of Done

- [ ] `src/ui/useFocusPeriod.test.tsx` passes the AC-01 sequence test, the AC-11 return test (20:00, 7 min with no ticks, visible → 13:00 ± 1 s), the AC-12 sleep test (15:00, 30 min jump, focus → finished) and the hidden-tab rate test
- [ ] `Date.now()` is read only in `src/ui/useFocusPeriod.ts` (SAD §8 Time)
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` and `npm run build` (`tsc -b`) clean; `npm test` green
