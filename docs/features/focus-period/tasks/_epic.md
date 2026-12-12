# Epic — focus-period

> **Spec:** [spec.md](../spec.md) · **Design:** [sad.md](../sad.md) · **Data model:** [data-model.md](../data-model.md) · **Screens:** [screens.md](../screens.md) · **API:** none (no `contracts/`, the feature has no API surface) · **ADRs:** [adr/](../adr/)

## Goal

Ship one 25-minute focus period that the Owner can start, pause, resume and reset in a browser tab, whose remaining time never contradicts the real time left (visible, hidden, asleep, after clock jumps), and which ends in one stable finished state that `focus-break-cycle`, `period-end-cue` and `custom-durations` build on (spec §2).

## Scope

- **In:** `src/core/focusPeriod.ts` (settle-first reducer, ADR-0001); `src/ui/useFocusPeriod.ts` (boundary tick, ADR-0002); `src/ui/FocusTimer.*` (SCR-01) and the reset question (SCR-02); the shared `Button` and `ConfirmDialog` in `src/ui/components/` plus their `docs/design-system.md` entries; `src/ui/App.tsx` wiring; `e2e/focus-period.spec.ts`. Surfaces: `[web-frontend]` (sad.md frontmatter).
- **Out (spec §3):** keeping a period across reloads; breaks, long breaks and the session counter; any end-of-period cue, including tab-title changes; choosing the focus length; keyboard shortcuts; notifications and sound. No storage, DB or API changes (data-model.md: zero migrations).

## Task map

```mermaid
flowchart LR
    T1["T1 domain: core state + settle"]
    T2["T2 domain: pause/resume + guard"]
    T3["T3 domain: clock-jump re-anchor"]
    T4["T4 domain: reset question core"]
    T5["T5 ui: Button"]
    T6["T6 ui: ConfirmDialog"]
    T7["T7 ui: useFocusPeriod hook"]
    T8["T8 ui: FocusTimer SCR-01"]
    T9["T9 ui: reset question UI"]
    T10["T10 wiring: App wiring"]
    T11["T11 tests: e2e run/pause/finish"]
    T12["T12 tests: e2e reset + return"]
    T1 --> T2
    T1 --> T3
    T1 --> T4
    T5 --> T6
    T1 --> T7
    T2 --> T8
    T4 --> T8
    T5 --> T8
    T7 --> T8
    T6 --> T9
    T8 --> T9
    T8 --> T10
    T10 --> T11
    T3 --> T12
    T9 --> T12
    T11 --> T12
```

- **Wave 1:** T1, T5
- **Wave 2:** T2, T3, T4, T6, T7
- **Wave 3:** T8
- **Wave 4:** T9, T10
- **Wave 5:** T11
- **Wave 6:** T12

Parallel branches: T1 ∥ T5 in wave 1; T6 ∥ T7 ∥ the core lane (T2 → T3 → T4, serialized on `src/core/focusPeriod.ts`) in wave 2; T9 ∥ T10 in wave 4.

## Tasks

See [tracker.md](./tracker.md) for status. Machine contract: [tasks.json](../tasks.json).

| # | Task | Layer | Blocked by | DoD (short) |
|---|---|---|---|---|
| T1 | [Define the focus-period state, actions and settle-first reducer with start, tick and the view selector](./core-focus-period-state-and-settle.md) | domain | — | core table tests: start, tick, rounded-up seconds, settle → finished, controls |
| T2 | [Add pause and resume to the reducer, with the stale-screen Pause rule and the 500 ms Start guard](./core-pause-resume-and-start-guard.md) | domain | T1 | core table tests: exact pause/resume, stale Pause → finished, 500 ms guard |
| T3 | [Re-anchor the running state on a backward clock jump and clamp remaining time to [0, lengthMs]](./core-clock-jump-reanchoring.md) | domain | T1 | core table tests: backward jump re-anchors, forward past end → finished, sleep |
| T4 | [Add the reset question to the reducer: resetPressed, resetConfirmed, resetDeclined and the stale Reset](./core-reset-question.md) | domain | T1 | core table tests: every reset branch incl. stale Reset and finish behind the question |
| T5 | [Create the shared Button component (primary/secondary, native disabled) and register it in the design canon](./ui-button-component.md) | ui | — | Button tests pass; disabled skipped by Tab; registered in design-system.md |
| T6 | [Create the shared ConfirmDialog on a native <dialog> with Esc/backdrop decline and focus return, plus the jsdom stub](./ui-confirm-dialog-component.md) | ui | T5 | ConfirmDialog tests: copy, focus on Cancel, Cancel/Esc/backdrop decline, focus return |
| T7 | [Build the useFocusPeriod hook: useReducer, Date.now, the next-second-boundary timeout and visibility/focus resync](./ui-use-focus-period-hook.md) | ui | T1 | hook fake-timer tests: every value once, ≤ 1 s finish, 60 s hidden rate, resync, one timer |
| T8 | [Build the FocusTimer screen (SCR-01): mm:ss time, status text, controls per state, focus on Reset when finished](./ui-focus-timer-screen.md) | ui | T2, T4, T5, T7 | FocusTimer tests for idle/running/paused/finished, focus on Reset when finished |
| T9 | [Wire the reset question (SCR-02) into FocusTimer: open, confirm, decline, countdown behind it and focus back on Reset](./ui-focus-timer-reset-question.md) | ui | T6, T8 | FocusTimer reset tests: open, confirm, decline, finish behind, stale Reset |
| T10 | [Replace the App placeholder with <FocusTimer lengthMs={FOCUS_LENGTH_MS} /> and update the App and smoke tests](./wiring-app-renders-focus-timer.md) | wiring | T8 | App + smoke tests show idle 25:00; second page independent (AC-13) |
| T11 | [Add Playwright checks for start, pause/resume, double-click guard and finish, keyboard-only use and ≤ 100 ms response](./e2e-run-pause-finish-flows.md) | tests | T10 | e2e US-01/02/05, keyboard-only walk, ≤ 100 ms response |
| T12 | [Add Playwright checks for the reset question (confirm, Cancel, Esc, backdrop, finish behind it) and for returning to the tab or waking](./e2e-reset-and-return-flows.md) | tests | T3, T9, T11 | e2e US-03 real dialog + US-04 return/sleep catch-up |

## Risks / Hard rules

- **Pure core (CLAUDE.md §Module boundaries, repo ADR-0002):** `src/core/` has no React, no DOM, no `localStorage` and no clock access; `now` is always passed in. Only `src/ui/useFocusPeriod.ts` reads `Date.now()` (sad.md §8).
- **Time (CLAUDE.md §Time):** remaining time is `endsAt - now`, never a tick count; clamped to `[0, lengthMs]` (sad.md §4).
- **Settle first (ADR-0001):** every action settles before it applies; stale Pause/Reset never apply (AC-08, AC-15).
- **No persistence, no cross-tab channel (sad.md §8):** that is what makes AC-13 hold. `src/storage/` stays untouched.
- **Errors are values (CLAUDE.md §Errors):** inapplicable actions return the state unchanged; only the exhaustive `never` branch throws.
- **Known test limits (sad.md §11):** jsdom has no `showModal()` (stub in T6, real check in T12); Playwright cannot really hide a tab or sleep the laptop. Real hidden-tab and real sleep checks happen by hand at `/sdd:ship focus-period`.
- **StrictMode (ADR-0002):** effect cleanups clear the timeout and the listeners; T7 asserts exactly one pending timer.
