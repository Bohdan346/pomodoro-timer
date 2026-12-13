---
id: T16
title: "Keep keyboard focus when a transition removes the focused control: move it to the replacement primary control"
layer: "ui"
deps: ["T8", "T9", "T11"]
blocks: []
acs: []
files_hint: ["src/ui/FocusTimer.tsx", "src/ui/FocusTimer.test.tsx", "e2e/focus-period.spec.ts"]
owner: "Богдан Желіба"
estimate: "S"
context_budget: "S"
source: "_review/review-2026-12-12.md F4"
status: "done"
step: "COMMIT"
---

# T16 — Keep keyboard focus when a transition removes the focused control: move it to the replacement primary control

## Origin

Review follow-up: **F4** in [`_review/review-2026-12-12.md`](../_review/review-2026-12-12.md) (verdict **Fix now**). Start→Pause, Pause→Resume, Resume→Pause swap button elements, and confirming the reset or Reset on finished unmounts Reset; focus falls to `<body>`. Spec §6 keyboard row / QG-3, design-system §Confirmations.

## Acceptance criteria / rule

> Spec §6 keyboard row (QG-3): every control is reachable and usable with Tab and Enter alone. Keyboard focus moves to Reset when the period finishes and when the reset question closes. No AC; quality finding F4.
>
> — `spec.md` · full text: [spec.md](../spec.md)

## Checklist

- [ ] When a transition removes the focused control, focus the replacement primary control (Start, Pause or Resume)
- [ ] Keep the "focus on Reset when finished" and "focus back on Reset when the question is declined" behaviour
- [ ] Component tests for Start→Pause, Pause→Resume, Resume→Pause, confirm reset → Start, Reset on finished → Start
- [ ] Remove the Tab loop from `e2e/focus-period.spec.ts`

## Definition of Done

- [ ] Focus never falls to `<body>` after a control press; component tests cover each transition; the e2e Tab-loop workaround is gone; gate clean.
- [ ] `npm run lint` and `tsc -b` clean; `npm test` green
