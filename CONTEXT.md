---
status: Living
updated_at: "2026-12-12"
---

# Domain Context — pomodoro-timer

## Glossary

- Focus period — one timed stretch of focused work of a set length (25 minutes by default) that the Owner can start, pause, resume and reset; it is idle, running, paused or finished. NOT a break (a rest period, introduced in focus-break-cycle) and NOT a "session" count — a focus period only counts as completed when it reaches finished.
- Owner — the single person who runs the app in their own browser to time their focused work and breaks. NOT a generic multi-user "user" or an admin: there are no accounts, roles or other people.
- Remaining time — how much of a running or paused focus period is left, measured against real wall-clock time and shown to the Owner as minutes:seconds; a paused period keeps its remaining time unchanged. NOT elapsed time and NOT a count of on-screen updates — it stays correct even if the page could not update for a while.

## Invariants

- A focus period whose end time has passed is always finished: it can never be shown as running or be paused after its time is up.
- The remaining time shown always stays between 00:00 and the focus length, whatever happens to the computer's clock, and while a focus period runs it never goes up: a backward clock jump does not add time.
- 00:00 is shown only for a finished focus period; while running, the seconds round up.
