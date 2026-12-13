---
id: T23
title: "Add the finished-state exception to the design canon's focus-after-transition rule"
layer: "docs"
deps: ["T19"]
blocks: []
acs: ["AC-06", "AC-15"]
files_hint: ["docs/design-system.md"]
owner: "Богдан Желіба"
estimate: "XS"
context_budget: "S"
source: "_review/review-2026-12-12-r3.md R3-3"
status: "done"
step: "COMMIT"
---

# T23 — Add the finished-state exception to the design canon's focus-after-transition rule

## Origin

Review follow-up: **R3-3** in [`_review/review-2026-12-12-r3.md`](../_review/review-2026-12-12-r3.md) (verdict **Fix now**). The canon says focus moves to the primary control "(focus-period: Start / Pause / Resume)" with no exceptions. On finish the code sends focus to Reset because Start is disabled (`FocusTimer.tsx:54-55`), as the spec, `sad.md:527` and `screens.md:49` state. A later feature could apply the canon literally.

## Acceptance criteria / rule

> When a state change removes the focused control, focus moves to the primary control, unless the new state names its own focus target (focus-period finished → Reset, because Start is disabled).

## Checklist

- [x] `docs/design-system.md` §Interaction: add the exception to "Focus after a transition"

## Definition of Done

- [x] `docs/design-system.md` focus-after-transition rule says a state may name its own focus target (focus-period finished → Reset, because Start is disabled).
- [x] `npm run lint` clean; `npm test` green
