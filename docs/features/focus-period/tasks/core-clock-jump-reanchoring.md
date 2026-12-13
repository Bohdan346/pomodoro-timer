---
id: T3
title: "Re-anchor the running state on a backward clock jump and clamp remaining time to [0, lengthMs]"
layer: "domain"
deps: ["T1"]
blocks: ["T12"]
acs: ["AC-10", "AC-12"]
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

# T3 — Re-anchor the running state on a backward clock jump and clamp remaining time to [0, lengthMs]

## Place in the sequence

- **Blocked by:** T1 — state, actions and settle-first reducer · **Blocks:** T12 — e2e reset and return-to-tab flows · **Wave:** 2.
- **Lane:** shares `src/core/focusPeriod.ts` (+ its test and `src/core/index.ts`) with T1–T4, so they run one after another, not in parallel.

## Why (user story)

> **As the** Owner
> **I want** the remaining time to be correct when I come back from another window or wake my computer
> **So that** I can rely on the timer while I work elsewhere
>
> — `spec.md §4, US-04, verbatim` · full text: [spec.md](../spec.md)

This task makes core keep the remaining time faithful to the wall clock through clock jumps and sleep, never going up while running.

## Inlined context

> - Time while the computer sleeps counts as elapsed. The remaining time shown is always kept between 00:00 and the focus length, even if the system clock jumps, and while running it never goes up: a backward clock jump does not add time (owner decision, this session; tightened in clarify).
>
> — `spec.md §1, traceability, verbatim` · full text: [spec.md](../spec.md)

> - **Backward clock jumps (AC-10):** the running state also keeps `lastNow`, the latest `now` it has seen. When `now < lastNow`, the reducer shifts every time field of the running state (`endsAt`, and `startedAt` for the 500 ms Pause guard of AC-14) by `now - lastNow`, so the remaining time stays at the value last shown and then counts on. Forward jumps and sleep need no special case. A monotonic clock (`performance.now()`) was rejected for this, because it ignores forward jumps past the end time, which AC-10 requires to finish the period (SAD §4, choice 3).
>
> — `adr/0001 §Consequences/Neutral, backward clock jumps, verbatim` · full text: [ADR-0001](../adr/0001-model-the-focus-period-as-a-settle-first-reducer.md)

> Remaining time is always clamped to `[0, lengthMs]`.
>
> — `sad.md §4, choice 3, verbatim` · full text: [sad.md](../sad.md)

**Breakdown note:** re-anchoring runs inside the settle step, before the action, on every action that reaches a running state, so `pause`, `resetPressed` and `tick` all see the re-anchored times. Update `lastNow = now` after each action on a running state.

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

### AC-10 — domain invariant

> **Given** the focus period is running
> **When** the computer's clock jumps backwards or forwards
> **Then** the remaining time shown never goes above 25:00 or below 00:00, because remaining time always stays between zero and the focus length; a backward jump never adds time: the countdown carries on from the value last shown (for example, 12:00 left and a 10-second or 2-hour backward jump → still 12:00, then 11:59 a second later); a forward jump past the end time makes the focus period finished
>
> — `spec.md §5, AC-10, verbatim` · full text: [spec.md](../spec.md)

### AC-12 — cross-context

> **Given** the focus period is running with 15:00 left
> **When** the computer sleeps for 30 minutes and the Owner returns to it
> **Then** the focus period is shown as finished within 1 second of the Owner returning — whichever comes first of the tab becoming visible, the window regaining focus, or the next screen update — because time asleep counts as elapsed. The automated test simulates sleep as a clock jump with no updates in between; real sleep is checked by hand at ship (§8)
>
> — `spec.md §5, AC-12, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] In the settle step for running: if `now < lastNow`, shift `endsAt` and `startedAt` by `now - lastNow`; then finish if `now >= endsAt`; then set `lastNow = now` — `src/core/focusPeriod.ts`
- [ ] Clamp `remainingMs` to `[0, lengthMs]` in `selectFocusView` — `src/core/focusPeriod.ts`
- [ ] Add the clock-jump and sleep table tests — `src/core/focusPeriod.test.ts`

## Edge cases

| Case | Behaviour |
|---|---|
| 12:00 left, clock back 10 s | still 12:00; 11:59 one second later (AC-10) |
| 12:00 left, clock back 2 h | still 12:00, never above 25:00 (AC-10) |
| Backward jump, then Pause within 500 ms of the shifted `startedAt` | the guard covers exactly 500 ms of real time and never blocks Pause after a jump |
| Clock forward 5 min, end not reached | running with 5 min less |
| Clock forward past `endsAt` | finished, 00:00, never below 00:00 (AC-10) |
| 15:00 left, 30 min with no ticks (sleep), then a `tick` | finished (AC-12) |
| Backward jump while paused or idle | no change (no time fields run) |

## Definition of Done

- [ ] `src/core/focusPeriod.test.ts` passes the AC-10 examples (10 s and 2 h back → 12:00 then 11:59; forward past end → finished) and the AC-12 sleep case as a jump with no ticks
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` and `npm run build` (`tsc -b`) clean; `npm test` green
