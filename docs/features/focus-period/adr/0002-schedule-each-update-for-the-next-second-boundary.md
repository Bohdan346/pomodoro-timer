---
status: Accepted
owner: "Богдан Желіба"
reviewers: []
updated_at: "2026-12-12"
feature_size: "S"
ticket: "focus-period (roadmap step 2)"
---

# 0002 — Schedule each update for the next displayed-second boundary

- **Status:** Accepted
- **Date:** 2026-12-12
- **Deciders:** Богдан Желіба (owner), with Claude during `/sdd:design focus-period`

## Context

The UI owns the clock tick (repo ADR-0002) and must decide when to read `Date.now()` and dispatch a `tick` to the core reducer (ADR-0001). AC-01 requires every value from 25:00 down to 00:01 to appear exactly once, in order, while the tab is visible. A plain `setInterval(1000)` drifts. When a tick lands just before a second boundary and the next lands just after the following one, one value repeats and the next is skipped, so it cannot meet AC-01. `requestAnimationFrame` does not run at all in a hidden tab, so the state could not become finished while hidden, which the spec §6 hidden-tab row requires. Neither is therefore a viable option. The remaining choice is between the two schedules below. Roadmap steps 3 and 4 reuse this tick.

## Decision drivers

- AC-01: each displayed value appears exactly once, in order, while the tab is visible.
- Spec §6: accuracy within ±1 s while visible, finished recognised ≤ 1 s after the end time while visible, and ≤ 60 s while hidden (the documented Chrome limit).
- Spec §6: correct to ±1 s within 1 s of the tab becoming visible after any time hidden (AC-11, AC-12).

## Considered options

1. **A timeout to the next displayed-second boundary.** After each update, set one `setTimeout` for the moment the rounded-up remaining seconds will change (`remainingMs % 1000`, plus a few ms of margin), re-reading `Date.now()` each time.
2. **A fixed 250 ms poll.** Use `setInterval(…, 250)`, and re-render only when the displayed value changes.

## Decision outcome

**Chosen:** Option 1, the boundary timeout. Each displayed change happens within milliseconds of the true second boundary, so every value appears exactly once and finished is recognised almost immediately. It also wakes the page once per second instead of four times. Option 2 also meets AC-01, but each change lands up to 250 ms late, and on screen the countdown visibly ticks unevenly.

## Consequences

**Positive**
- AC-01 and the visible-tab accuracy and finished rows hold with a wide margin.
- In a hidden tab, Chrome's throttling (about one run per minute) still delivers a tick, and the reducer settles to finished at the first one after the end time (≤ 60 s).

**Negative**
- The scheduling arithmetic (the next boundary from `remainingMs`) is a little more logic than a fixed interval, and it needs its own tests with fake timers.
- Under React `StrictMode` the effect runs twice in development. Its cleanup must clear the pending timeout, or two timers run.

**Neutral**
- In both options, the hook also dispatches an immediate tick on `visibilitychange` (when the tab becomes visible) and on window `focus`. This is what makes the timer catch up within 1 s of the Owner returning (AC-11, AC-12). The scheduled timeout alone would wait up to a minute after a hidden period.
- No timeout is scheduled while the period is idle, paused or finished, because nothing on screen changes until the Owner acts.

## Links

- Spec: [[../spec.md]] — AC-01, AC-11, AC-12, §6 NFR rows
- SAD: [[../sad.md]] §4 (choice 4)
- Related ADR: [[0001-model-the-focus-period-as-a-settle-first-reducer]] (receives the `tick` actions)
