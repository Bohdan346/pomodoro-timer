---
status: Accepted
owner: "Богдан Желіба"
reviewers: []
updated_at: "2026-12-12"
feature_size: "S"
ticket: "focus-period (roadmap step 2)"
---

# 0001 — Model the focus period as a settle-first reducer

- **Status:** Accepted
- **Date:** 2026-12-12
- **Deciders:** Богдан Желіба (owner), with Claude during `/sdd:design focus-period`

## Context

A focus period is idle, running, paused or finished, and the invariant "a focus period whose end time has passed is always finished" must hold at every moment (CONTEXT.md §Invariants). The hard case is a stale screen. In a hidden tab the end time passes, the screen still shows 00:03, and the Owner presses Pause (AC-08) or Reset (AC-15). The result must be finished, never "paused at 00:00". The spec commits to checking the end time before every screen refresh and every Owner action (spec §1, committed approach). This decision fixes how `src/core/` exposes the rules so that the check cannot be skipped. `focus-break-cycle`, `period-end-cue` and `custom-durations` build on the same API (SAD §4, choice 2).

## Decision drivers

- Quality goal 1, wall-clock correctness: the remaining time and state never contradict the real time left (SAD §1; spec §6 accuracy and finished-state rows).
- The domain invariants in CONTEXT.md: a period past its end is always finished, the remaining time stays between 00:00 and the focus length, and it never goes up while running.
- Repo ADR-0002 and `CLAUDE.md` §Time: core is pure, takes `now` as an argument and stores `endsAt`, and remaining time is `endsAt - now`.
- Roadmap steps 3–5 extend this state model, so its contract with `src/ui/` must be stable now (spec §1).

## Considered options

1. **A settle-first reducer.** One pure `focusPeriodReducer(state, action)`. Every action carries `now`, and the reducer settles (running and `now >= endsAt` → finished) before it applies the action.
2. **Separate transition functions plus an explicit `settle()`.** Pure `start`, `pause`, `resume`, `reset` and `settle(state, now)` functions, where `src/ui/` must call `settle` before every action and every render.

## Decision outcome

**Chosen:** Option 1, the settle-first reducer. The invariant is enforced inside the one entry point, so no UI code path can skip it. With option 2, a single forgotten `settle` call reproduces the "paused at 00:00" defect, the sharpest case in the spec's failure-mode review, and core tests would not catch it. A reducer also plugs directly into React's `useReducer` (SAD §4, choice 5).

## Consequences

**Positive**
- AC-08, AC-10 and AC-15 become core rules, tested as tables of (state, action, `now`) → state with fixed `now` values (`CLAUDE.md` §Tests).
- The UI gets one dispatch function and a derived view. It never computes time rules itself.

**Negative**
- Every rule for roadmap step 3 (breaks, the session counter) lands in the same reducer or a reducer composed around it, so it needs discipline to stay small.
- Action handling has two layers: the settle step first, then the action. Readers must know that the settle step runs on every action.

**Neutral**
- **Stale-screen rule:** an Owner action whose own settle step just turned a running period into finished is not applied (Pause and the Reset press). The Owner first sees "Focus finished", and the next Reset makes it idle (AC-08, AC-15). Both answers to the reset question are exceptions, because the Owner already sees the finished state behind it: `resetConfirmed` always ends idle, and `resetDeclined` closes the question and shows the settled state (AC-05).
- **Backward clock jumps (AC-10):** the running state also keeps `lastNow`, the latest `now` it has seen. When `now < lastNow`, the reducer shifts every time field of the running state (`endsAt`, and `startedAt` for the 500 ms Pause guard of AC-14) by `now - lastNow`, so the remaining time stays at the value last shown and then counts on. Forward jumps and sleep need no special case. A monotonic clock (`performance.now()`) was rejected for this, because it ignores forward jumps past the end time, which AC-10 requires to finish the period (SAD §4, choice 3).
- The focus length comes in as a parameter (`lengthMs`), so `custom-durations` can supply it from settings without changing the reducer (SAD §2).

## Links

- Spec: [[../spec.md]] — §1 committed approach, AC-05, AC-08, AC-10, AC-15
- SAD: [[../sad.md]] §4 (choices 2 and 3)
- Related ADR: [[0002-schedule-each-update-for-the-next-second-boundary]] (supplies the `tick` actions); repo `docs/adr/0002-keep-timer-rules-in-a-pure-core.md`
