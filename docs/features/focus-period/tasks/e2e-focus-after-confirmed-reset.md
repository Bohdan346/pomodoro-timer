---
id: T18
title: "Check in a real browser that a confirmed reset puts keyboard focus on Start"
layer: "tests"
deps: ["T12", "T16"]
blocks: []
acs: ["AC-03", "AC-05"]
files_hint: ["e2e/focus-period.spec.ts"]
owner: "Богдан Желіба"
estimate: "XS"
context_budget: "S"
source: "_review/review-2026-12-12-r2.md R1"
status: "done"
step: "COMMIT"
---

# T18 — Check in a real browser that a confirmed reset puts keyboard focus on Start

## Origin

Review follow-up: **R1** in [`_review/review-2026-12-12-r2.md`](../_review/review-2026-12-12-r2.md) (verdict **Fix now**). The "focus inside a closed dialog" branch of `focusWasLost()` (`src/ui/FocusTimer.tsx`) only runs in a real browser: the jsdom `<dialog>` stub never moves focus on close. No e2e check asserts focus on Start after a confirmed reset.

## Acceptance criteria / rule

> Spec §6 keyboard row / QG-3: every control is reachable and keyboard focus is never lost. When a transition removes the focused control, focus goes to the screen's primary control (T16).
>
> — `spec.md` · full text: [spec.md](../spec.md)

## Checklist

- [x] After the confirmed reset in the reset-question confirm check, assert Start is focused
- [x] In the AC-05 check (finish behind the question, then confirm), assert Start is focused

## Definition of Done

- [x] `e2e/focus-period.spec.ts` asserts `toBeFocused()` on Start after both confirmed-reset paths; `npm run test:e2e` green.
- [x] `npm run lint` and `tsc -b` clean; `npm test` green
