---
id: T17
title: "Build the reset question body from lengthMs instead of the hard-coded 25:00"
layer: "ui"
deps: ["T9"]
blocks: []
acs: []
files_hint: ["src/ui/FocusTimer.tsx", "src/ui/FocusTimer.test.tsx"]
owner: "Богдан Желіба"
estimate: "XS"
context_budget: "S"
source: "_review/review-2026-12-12.md F5"
status: "done"
step: "COMMIT"
---

# T17 — Build the reset question body from lengthMs instead of the hard-coded 25:00

## Origin

Review follow-up: **F5** in [`_review/review-2026-12-12.md`](../_review/review-2026-12-12.md) (verdict **Fix now**). `body="The timer goes back to 25:00."` goes wrong as soon as `lengthMs` ≠ 1 500 000 (SAD §2: `custom-durations` will vary it).

## Acceptance criteria / rule

> No AC; quality finding F5. The text stays "The timer goes back to 25:00." for the default length.
>
> — `spec.md` · full text: [spec.md](../spec.md)

## Checklist

- [ ] `body` = `The timer goes back to ${formatTime(lengthMs / 1000)}.`
- [ ] Component test with a different `lengthMs`

## Definition of Done

- [ ] A component test with `lengthMs` = 10 min shows "The timer goes back to 10:00."; the default still reads 25:00; gate clean.
- [ ] `npm run lint` and `tsc -b` clean; `npm test` green
