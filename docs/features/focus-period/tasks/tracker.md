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

**Total:** 12 tasks, ~9 person-days (S = ½ day, M = 1 day).
