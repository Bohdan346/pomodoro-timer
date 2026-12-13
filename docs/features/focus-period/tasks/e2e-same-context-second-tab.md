---
id: T20
title: "Add a same-context second-tab check for AC-13 next to the separate-context one"
layer: "tests"
deps: ["T14"]
blocks: []
acs: ["AC-13"]
files_hint: ["e2e/smoke.spec.ts"]
owner: "Богдан Желіба"
estimate: "XS"
context_budget: "S"
source: "_review/review-2026-12-12-r2.md R3"
status: "done"
step: "COMMIT"
---

# T20 — Add a same-context second-tab check for AC-13 next to the separate-context one

## Origin

Review follow-up: **R3** in [`_review/review-2026-12-12-r2.md`](../_review/review-2026-12-12-r2.md) (verdict **Fix now**). T14 swapped `context.newPage()` for `browser.newContext()`. Only a same-context tab shares localStorage and BroadcastChannel, so only it would catch a future cross-tab leak of timer state (spec §3 forbids storing it).

## Acceptance criteria / rule

> **Given** the Owner has a focus period running in one browser tab
> **When** the app is opened in a second tab or on another device
> **Then** the second tab shows its own idle focus period at 25:00 and cannot see, pause or reset the running one
>
> — `spec.md` · full text: [spec.md](../spec.md)

## Checklist

- [x] Keep the separate-context check
- [x] Add a check: tab 1 Start, `context.newPage()` shows idle 25:00, tab 1 still shows Running

## Definition of Done

- [x] `e2e/smoke.spec.ts` has both a separate-context and a same-context AC-13 check; `npm run test:e2e` green.
- [x] `npm run lint` and `tsc -b` clean; `npm test` green
