---
id: T21
title: "Fix the SAD and ux-flows lines that still send focus to Reset after every close of the reset question"
layer: "docs"
deps: ["T19"]
blocks: []
acs: ["AC-03", "AC-04"]
files_hint: ["docs/features/focus-period/sad.md", "docs/features/focus-period/ux-flows.md"]
owner: "Богдан Желіба"
estimate: "XS"
context_budget: "S"
source: "_review/review-2026-12-12-r3.md R3-1"
status: "done"
step: "COMMIT"
---

# T21 — Fix the SAD and ux-flows lines that still send focus to Reset after every close of the reset question

## Origin

Review follow-up: **R3-1** in [`_review/review-2026-12-12-r3.md`](../_review/review-2026-12-12-r3.md) (verdict **Fix now**). `sad.md:143` says focus moves to Reset whenever the reset question closes, and `ux-flows.md:19` says the same. After a confirm the code moves focus to Start (`FocusTimer.tsx:56-57`), as `sad.md:527` and `screens.md:46` already state. `sad.md:527` also runs two sentences together with no full stop.

## Acceptance criteria / rule

> After a declined reset, focus returns to Reset. After a confirmed reset, focus goes to Start (the primary control).

## Checklist

- [x] `sad.md` §5 ConfirmDialog bullet: decline → Reset, confirm → Start
- [x] `ux-flows.md` platform decision: the same
- [x] `sad.md` §8 accessibility row: add the missing full stop

## Definition of Done

- [x] sad.md §5 ConfirmDialog bullet and ux-flows.md platform decision say: decline → Reset, confirm → Start; sad.md §8 accessibility row has its missing full stop.
- [x] `npm run lint` clean; `npm test` green
