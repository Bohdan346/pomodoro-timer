---
id: T14
title: "Strengthen the AC-13 e2e check: act in a second, separate context and show the first tab keeps running and counting"
layer: "tests"
deps: ["T10"]
blocks: []
acs: ["AC-13"]
files_hint: ["e2e/smoke.spec.ts"]
owner: "Богдан Желіба"
estimate: "S"
context_budget: "S"
source: "_review/review-2026-12-12.md F2"
status: "done"
step: "COMMIT"
---

# T14 — Strengthen the AC-13 e2e check: act in a second, separate context and show the first tab keeps running and counting

## Origin

Review follow-up: **F2** in [`_review/review-2026-12-12.md`](../_review/review-2026-12-12.md) (verdict **Fix now**). The smoke check only looked at tab 2 being idle. The test-plan row `spec.md:259` asks that acting in tab 2 leaves tab 1 running **and counting**.

## Acceptance criteria / rule

> **Given** the Owner has a focus period running in one browser tab
> **When** the app is opened in a second tab or on another device
> **Then** the second tab shows its own idle focus period at 25:00 and cannot see, pause or reset the running one, because a focus period belongs only to the tab where it was started
>
> — `spec.md` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Open tab 2 in a separate browser context; check idle 25:00
- [ ] In tab 2 press Start, then Reset → confirm
- [ ] Tab 1 still shows Running and its time value changes (page.clock, not a real wait)

## Definition of Done

- [ ] `e2e/smoke.spec.ts` AC-13 check acts in tab 2 and proves tab 1 is still running and counting; `npm run test:e2e` green.
- [ ] `npm run lint` and `tsc -b` clean; `npm test` green
