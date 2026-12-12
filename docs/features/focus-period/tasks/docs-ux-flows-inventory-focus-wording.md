---
id: T25
title: "Fix the ux-flows SCR-02 inventory row that still sends focus to Reset after a confirm"
layer: "docs"
deps: ["T21"]
blocks: []
acs: ["AC-03", "AC-05"]
files_hint: ["docs/features/focus-period/ux-flows.md"]
owner: "Богдан Желіба"
estimate: "XS"
context_budget: "S"
source: "_review/review-2026-12-12-r4.md R4-1"
status: "done"
step: "COMMIT"
---

# T25 — Fix the ux-flows SCR-02 inventory row that still sends focus to Reset after a confirm

## Origin

Review follow-up: **R4-1** in [`_review/review-2026-12-12-r4.md`](../_review/review-2026-12-12-r4.md) (verdict **Fix now**). The Exit column of the SCR-02 row in the `ux-flows.md` screen inventory (`:30`) ends with "Keyboard focus returns to Reset". After a confirm the code moves focus to Start (`FocusTimer.tsx:56-57`), as `ux-flows.md:19`, `sad.md:143`, `sad.md:527` and `screens.md:46` already state. T21 fixed only the two lines that R3-1 named.

## Acceptance criteria / rule

> After a declined reset, focus returns to Reset. After a confirmed reset, focus goes to Start (the primary control).

## Checklist

- [x] `ux-flows.md` screen inventory, SCR-02 Exit column: decline → Reset, confirm → Start

## Definition of Done

- [x] The SCR-02 inventory row in ux-flows.md says: decline → Reset, confirm → Start; no line in the feature's design docs still sends focus to Reset after a confirm.
- [x] `npm run lint` clean; `npm test` green
