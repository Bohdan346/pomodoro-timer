# Changelog — focus-period

## focus-period — run one 25-minute focus period that stays correct in a background tab

**What:** The app now has a working focus timer in place of the skeleton placeholder. The Owner can
start a 25-minute focus period and watch it count down. They can pause and resume it without losing
time, and reset it. Reset asks an in-page question first if the period is under way. When the time is
up, the timer stops in one clear finished state: it shows 00:00 and the message "Focus finished — press
Reset to start a new focus period.", and Reset is the only way on. The remaining time stays correct
after the Owner works in another tab or window, after the system clock jumps, and after the computer
sleeps. Everything works with the keyboard alone.

**Why:** The Owner gets absorbed in their work and forgets to take breaks ([spec](../spec.md) §1).
This is the first building block of the cycle, and the break cycle, the end cue and custom durations
all build on the finished state it defines ([spec](../spec.md) §2). Browsers slow down timers in
hidden tabs, so the countdown is always worked out from the stored end time and the current time,
and is never counted in ticks (ADR-0002 in the repo).

The two decisions that carry the feature:

- [ADR-0001 — Model the focus period as a settle-first reducer](../adr/0001-model-the-focus-period-as-a-settle-first-reducer.md):
  before every refresh and every Owner action, the reducer first checks whether the end time has
  already passed. This is why a period can never be paused at 00:00 or shown running after its end
  (AC-08, AC-15).
- [ADR-0002 — Schedule each update for the next displayed-second boundary](../adr/0002-schedule-each-update-for-the-next-second-boundary.md):
  one timeout per running second, plus a resync when the tab becomes visible or the window regains
  focus. Every value from 25:00 to 00:01 appears exactly once (AC-01), and the timer catches up within
  1 s of the Owner coming back (AC-11, AC-12).

**How to use:** Open the app and press **Start**. **Pause** / **Resume** hold and continue the
countdown. **Reset** asks "Reset focus period?". Confirm with **Reset**, or decline with **Cancel**,
Esc or a click outside. Once the period has finished, Reset returns to 25:00 straight away. The
flows and screens are in [ux-flows.md](../ux-flows.md) and [screens.md](../screens.md).

The shared `Button` and `ConfirmDialog` components were added and registered in
`docs/design-system.md`.

**Operational notes:**
- Migration: none. The feature stores nothing, so `pomodoro.settings.v1` is untouched (ADR-0003 in the repo).
- Feature flag / config: none. The focus length is fixed at 25 minutes until `custom-durations`.
- Known limits, by design: a reload or closed tab loses the running period ([spec](../spec.md) §3).
  In a hidden Chrome tab, the period can finish in state up to ~60 s late, and the screen is
  correct within 1 s of returning (§6).
- Rollback: revert the merge commit. Nothing is persisted, so there is no data to back out.

**Acceptance criteria delivered:** AC-01 … AC-15. These cover the countdown, pause and resume
without lost time, a confirmed reset and a declined one, a reset question that survives the period
ending, the finished state with Reset as the only way on, rounding up so that 00:00 means finished,
clock-jump safety, correct time after being away or asleep, a tab-local period, and the double-click
Start guard.
