---
id: T13
title: "Test clock jumps on the rendered timer: backward jumps never add time, forward jumps count down or finish (AC-10)"
layer: "ui"
deps: ["T3", "T7", "T8"]
blocks: []
acs: ["AC-10"]
files_hint: ["src/ui/useFocusPeriod.test.tsx", "src/ui/FocusTimer.test.tsx"]
owner: "Богдан Желіба"
estimate: "S"
context_budget: "S"
source: "_review/review-2026-12-12.md F1"
status: "done"
step: "COMMIT"
---

# T13 — Test clock jumps on the rendered timer: backward jumps never add time, forward jumps count down or finish (AC-10)

## Origin

Review follow-up: **F1** in [`_review/review-2026-12-12.md`](../_review/review-2026-12-12.md) (verdict **Fix now**). The AC-10 chain stopped at core (T3). The test-plan row `spec.md:254` (component: same jumps applied to the rendered timer → the display follows the unit outcomes) was never written.

## Acceptance criteria / rule

> **Given** the focus period is running
> **When** the computer's clock jumps backwards or forwards
> **Then** the remaining time shown never goes above 25:00 or below 00:00, because remaining time always stays between zero and the focus length; a backward jump never adds time: the countdown carries on from the value last shown (for example, 12:00 left and a 10-second or 2-hour backward jump → still 12:00, then 11:59 a second later); a forward jump past the end time makes the focus period finished
>
> — `spec.md` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Fake-timer test on the rendered FocusTimer: at 12:00 left, clock back 10 s and back 2 h → still 12:00, then 11:59 a second later
- [ ] Forward jump not past the end, then a return signal → less time left, never below 00:00
- [ ] Forward jump past the end → finished, focus on Reset
- [ ] Hook test: a visibility/focus tick with `now < lastNow` keeps the remaining time and one pending timeout

## Definition of Done

- [ ] `src/ui/FocusTimer.test.tsx` and `src/ui/useFocusPeriod.test.tsx` cover every AC-10 jump through the hook path; the test is shown to fail when re-anchoring is removed from `settle`.
- [ ] `npm run lint` and `tsc -b` clean; `npm test` green
