---
id: T2
title: "Add pause and resume to the reducer, with the stale-screen Pause rule and the 500 ms Start guard"
layer: "domain"
deps: ["T1"]
blocks: ["T8"]
acs: ["AC-02", "AC-08", "AC-14"]
files_hint: ["src/core/focusPeriod.ts", "src/core/focusPeriod.test.ts", "src/core/index.ts"]
owner: "Богдан Желіба"
estimate: "S"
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

# T2 — Add pause and resume to the reducer, with the stale-screen Pause rule and the 500 ms Start guard

## Place in the sequence

- **Blocked by:** T1 — state, actions and settle-first reducer · **Blocks:** T8 — the FocusTimer screen · **Wave:** 2, as soon as the T1 contract exists.
- **Lane:** shares `src/core/focusPeriod.ts` (+ its test and `src/core/index.ts`) with T1–T4, so they run one after another, not in parallel.

## Why (user story)

> **As the** Owner
> **I want** to pause the running focus period and resume it later from the same remaining time
> **So that** an interruption doesn't eat into my focus time
>
> — `spec.md §4, US-02, verbatim` · full text: [spec.md](../spec.md)

This task makes core keep the exact remaining time across a pause and refuse to pause a period whose time is already up.

## Inlined context

> - **Stale-screen rule:** an Owner action whose own settle step just turned a running period into finished is not applied (Pause and the Reset press). The Owner first sees "Focus finished", and the next Reset makes it idle (AC-08, AC-15).
>
> — `adr/0001 §Consequences/Neutral, stale-screen rule, abridged` · full text: [ADR-0001](../adr/0001-model-the-focus-period-as-a-settle-first-reducer.md)

> - **The double-click guard is a core rule.** A running state remembers `startedAt`, and a `pause` with `now - startedAt < 500` is ignored (AC-14). Re-anchoring after a backward clock jump shifts `startedAt` together with `endsAt` (SAD §4, choice 3), so the guard always covers exactly 500 ms of real time after Start and never blocks Pause after a jump. The guard applies only after Start, not after Resume, because AC-14 names Start.
>
> — `sad.md §5, building-block decisions, double-click guard, verbatim` · full text: [sad.md](../sad.md)

> S->>S: settle, has the end time passed?
> alt end time not passed
>     S->>S: keep the exact remaining time, end time minus now, not the rounded value
>     S-->>U: paused at 12:34, controls Resume and Reset
>     …
>     S->>S: set the end time to now plus the exact remaining time kept
>     S-->>U: running from the exact remaining time
> else end time already passed, the screen had not refreshed yet (AC-08)
>     S-->>U: finished at 00:00, the pause is not applied
>
> — `sad.md §6, Flow US-02 (service steps), abridged` · full text: [sad.md](../sad.md)

**Breakdown note:** "the guard applies only after Start, not after Resume" means `resume` must not refresh `startedAt` in a way that re-arms the guard. Either keep `startedAt` from the original Start or set it so that `now - startedAt >= 500` holds.

> `src/core/` holds the timer rules as pure TypeScript. It has **no React, no DOM, no `localStorage`, and no clock
> access**: never call `Date.now()` or `new Date()` there. Functions take `now` (ms since epoch) as an argument.
>
> — `CLAUDE.md §Module boundaries, verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

> A running period stores `endsAt`, and remaining time is `endsAt - now`. Never count ticks, because browsers
> slow down timers in background tabs.
>
> — `CLAUDE.md §Time, verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full
([spec.md](../spec.md) · [sad.md](../sad.md) · [screens.md](../screens.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-02 — happy

> **Given** the focus period is running with 12:34 left
> **When** the Owner pauses it, waits any length of time, and resumes it with Resume
> **Then** the remaining time stays at 12:34 for the whole pause and continues counting down from 12:34 after resuming; time spent paused does not count, and pausing keeps the exact remaining time rather than the rounded value shown, so the next change after resuming can come in under a second
>
> — `spec.md §5, AC-02, verbatim` · full text: [spec.md](../spec.md)

### AC-08 — domain invariant

> **Given** the focus period is running, its end time has just passed, and the screen has not refreshed yet (for example, the tab was hidden)
> **When** the Owner presses Pause
> **Then** the focus period is shown as finished, never as paused at 00:00, because a focus period whose end time has passed is always finished
>
> — `spec.md §5, AC-08, verbatim` · full text: [spec.md](../spec.md)

### AC-14 — error

> **Given** the focus period is idle
> **When** the Owner double-clicks Start, so a press lands on Pause within half a second (500 ms) of Start
> **Then** the focus period starts once and is running, not paused: a Pause press within 500 ms of Start is ignored
>
> — `spec.md §5, AC-14, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] `pause` on running: settle first; if the settle step just finished the period, return finished unchanged (stale rule); if `now - startedAt < 500`, return running unchanged; otherwise return paused with `remainingMs = endsAt - now` (exact, not rounded) — `src/core/focusPeriod.ts`
- [ ] `resume` on paused: running with `endsAt = now + remainingMs` and `lastNow = now`, without re-arming the 500 ms guard — `src/core/focusPeriod.ts`
- [ ] `pause`/`resume` in any other state → unchanged — `src/core/focusPeriod.ts`
- [ ] Add the table tests — `src/core/focusPeriod.test.ts`

## Edge cases

| Case | Behaviour |
|---|---|
| Pause at `now - startedAt === 499` | ignored, still running (AC-14) |
| Pause at `now - startedAt === 500` | paused |
| Pause with `now >= endsAt` (stale screen) | finished at 00:00, never paused at 00:00 (AC-08) |
| Pause at 12:34.400 left, resume, tick 400 ms later | displayed value changes to 12:33 in under a second (AC-02) |
| Pause within 500 ms of Resume | applied: the guard covers Start only |
| Paused for hours, then any `tick` | still paused, `remainingMs` unchanged |

## Definition of Done

- [ ] `src/core/focusPeriod.test.ts` passes for AC-02 (exact remainingMs kept, resume from it), AC-08 (stale Pause → finished) and AC-14 (Pause < 500 ms after Start ignored)
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` and `npm run build` (`tsc -b`) clean; `npm test` green
