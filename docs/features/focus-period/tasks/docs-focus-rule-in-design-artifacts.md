---
id: T19
title: "Record the focus rule from T16 in the SAD, the design canon and screens.md"
layer: "docs"
deps: ["T16"]
blocks: []
acs: []
files_hint: ["docs/features/focus-period/sad.md", "docs/design-system.md", "docs/features/focus-period/screens.md"]
owner: "Богдан Желіба"
estimate: "XS"
context_budget: "S"
source: "_review/review-2026-12-12-r2.md R2"
status: "done"
step: "COMMIT"
---

# T19 — Record the focus rule from T16 in the SAD, the design canon and screens.md

## Origin

Review follow-up: **R2** in [`_review/review-2026-12-12-r2.md`](../_review/review-2026-12-12-r2.md) (verdict **Fix now**). The SAD says focus goes to Reset when the reset question closes. The design canon says focus returns to the control that opened the dialog. The code (T16) moves focus to Start after a confirmed reset, and to the new primary control on Start→Pause, Pause→Resume and Resume→Pause. No artifact records this rule.

## Acceptance criteria / rule

> If the control that had focus (or that opened a dialog) is gone after a transition, focus goes to the screen's primary control (Start / Pause / Resume). Finished → Reset and declined reset → Reset stay as they are.

## Checklist

- [x] `sad.md` accessibility row states the rule
- [x] `docs/design-system.md` Confirmations rule adds the "opener is gone" case
- [x] `screens.md` SCR-01 states note where focus lands

## Definition of Done

- [x] All three artifacts agree with `src/ui/FocusTimer.tsx`; docs-only, so no test is added (`tdd` RED step N/A).
- [x] `npm run lint` clean; `npm test` green
