# Tracker — focus-period

> Status of every task in the epic. `implement` updates **Status** and **Step** after every
> subagent it runs (and commits them with the task), so this table shows where the run is right now.
> Status: `todo` · `in_progress` · `blocked` · `review` · `done`.
> Step: `SELECT` · `RED` · `GREEN` · `REFACTOR` · `GATE` · `REVIEW` · `COMMIT` (`—` before the task starts).
> A `blocked` row carries its reason in Step, e.g. `GATE — lint red after 3 retries`.

| # | Task | Layer | Owner | Estimate | Blocked by | Status | Step |
|---|---|---|---|---|---|---|---|
| T1 | [Define the focus-period state, actions and settle-first reducer with start, tick and the view selector](./core-focus-period-state-and-settle.md) | domain | Богдан Желіба | M | — | done | COMMIT |
| T2 | [Add pause and resume to the reducer, with the stale-screen Pause rule and the 500 ms Start guard](./core-pause-resume-and-start-guard.md) | domain | Богдан Желіба | S | T1 | done | COMMIT |
| T3 | [Re-anchor the running state on a backward clock jump and clamp remaining time to [0, lengthMs]](./core-clock-jump-reanchoring.md) | domain | Богдан Желіба | S | T1 | done | COMMIT |
| T4 | [Add the reset question to the reducer: resetPressed, resetConfirmed, resetDeclined and the stale Reset](./core-reset-question.md) | domain | Богдан Желіба | S | T1 | done | COMMIT |
| T5 | [Create the shared Button component (primary/secondary, native disabled) and register it in the design canon](./ui-button-component.md) | ui | Богдан Желіба | S | — | done | COMMIT |
| T6 | [Create the shared ConfirmDialog on a native <dialog> with Esc/backdrop decline and focus return, plus the jsdom stub](./ui-confirm-dialog-component.md) | ui | Богдан Желіба | M | T5 | done | COMMIT |
| T7 | [Build the useFocusPeriod hook: useReducer, Date.now, the next-second-boundary timeout and visibility/focus resync](./ui-use-focus-period-hook.md) | ui | Богдан Желіба | M | T1 | done | COMMIT |
| T8 | [Build the FocusTimer screen (SCR-01): mm:ss time, status text, controls per state, focus on Reset when finished](./ui-focus-timer-screen.md) | ui | Богдан Желіба | M | T2, T4, T5, T7 | done | COMMIT |
| T9 | [Wire the reset question (SCR-02) into FocusTimer: open, confirm, decline, countdown behind it and focus back on Reset](./ui-focus-timer-reset-question.md) | ui | Богдан Желіба | S | T6, T8 | done | COMMIT |
| T10 | [Replace the App placeholder with <FocusTimer lengthMs={FOCUS_LENGTH_MS} /> and update the App and smoke tests](./wiring-app-renders-focus-timer.md) | wiring | Богдан Желіба | S | T8 | done | COMMIT |
| T11 | [Add Playwright checks for start, pause/resume, double-click guard and finish, keyboard-only use and ≤ 100 ms response](./e2e-run-pause-finish-flows.md) | tests | Богдан Желіба | M | T10 | done | COMMIT |
| T12 | [Add Playwright checks for the reset question (confirm, Cancel, Esc, backdrop, finish behind it) and for returning to the tab or waking](./e2e-reset-and-return-flows.md) | tests | Богдан Желіба | M | T3, T9, T11 | done | COMMIT |
| T13 | [Test clock jumps on the rendered timer: backward jumps never add time, forward jumps count down or finish (AC-10)](./ui-clock-jump-rendered.md) | ui | Богдан Желіба | S | T3, T7, T8 | done | COMMIT |
| T14 | [Strengthen the AC-13 e2e check: act in a second, separate context and show the first tab keeps running and counting](./e2e-second-tab-acts.md) | tests | Богдан Желіба | S | T10 | done | COMMIT |
| T15 | [Add the three missing edge-case tests: paused with 0.4 s left, reload while running, Esc after finishing behind the question](./edge-cases-paused-reload-esc.md) | tests | Богдан Желіба | S | T2, T9, T12 | done | COMMIT |
| T16 | [Keep keyboard focus when a transition removes the focused control: move it to the replacement primary control](./ui-focus-follows-replaced-control.md) | ui | Богдан Желіба | S | T8, T9, T11 | done | COMMIT |
| T17 | [Build the reset question body from lengthMs instead of the hard-coded 25:00](./ui-dialog-body-from-length.md) | ui | Богдан Желіба | XS | T9 | done | COMMIT |
| T18 | [Check in a real browser that a confirmed reset puts keyboard focus on Start](./e2e-focus-after-confirmed-reset.md) | tests | Богдан Желіба | XS | T12, T16 | done | COMMIT |
| T19 | [Record the focus rule from T16 in the SAD, the design canon and screens.md](./docs-focus-rule-in-design-artifacts.md) | docs | Богдан Желіба | XS | T16 | done | COMMIT |
| T20 | [Add a same-context second-tab check for AC-13 next to the separate-context one](./e2e-same-context-second-tab.md) | tests | Богдан Желіба | XS | T14 | done | COMMIT |
| T21 | [Fix the SAD and ux-flows lines that still send focus to Reset after every close of the reset question](./docs-reset-close-focus-wording.md) | docs | Богдан Желіба | XS | T19 | done | COMMIT |
| T22 | [Make the same-context AC-13 check act in tab 2 and show tab 1 keeps running](./e2e-same-context-second-tab-acts.md) | tests | Богдан Желіба | XS | T20 | done | COMMIT |
| T23 | [Add the finished-state exception to the design canon's focus-after-transition rule](./docs-canon-finished-focus-exception.md) | docs | Богдан Желіба | XS | T19 | done | COMMIT |
| T24 | [Say in the design canon that the calling screen, not ConfirmDialog, handles the opener-gone focus fallback](./docs-canon-confirmdialog-fallback-owner.md) | docs | Богдан Желіба | XS | T19, T23 | done | COMMIT |
| T25 | [Fix the ux-flows SCR-02 inventory row that still sends focus to Reset after a confirm](./docs-ux-flows-inventory-focus-wording.md) | docs | Богдан Желіба | XS | T21 | done | COMMIT |

**Total:** 25 tasks (T13–T17 are follow-ups from `_review/review-2026-12-12.md` F1–F5; T18–T20 from `_review/review-2026-12-12-r2.md` R1–R3; T21–T24 from `_review/review-2026-12-12-r3.md` R3-1..R3-4; T25 from `_review/review-2026-12-12-r4.md` R4-1), ~11 person-days (S = ½ day, M = 1 day).
