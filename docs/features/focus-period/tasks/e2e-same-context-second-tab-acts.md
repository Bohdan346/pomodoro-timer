---
id: T22
title: "Make the same-context AC-13 check act in tab 2 and show tab 1 keeps running"
layer: "tests"
deps: ["T20"]
blocks: []
acs: ["AC-13"]
files_hint: ["e2e/smoke.spec.ts"]
owner: "Богдан Желіба"
estimate: "XS"
context_budget: "S"
source: "_review/review-2026-12-12-r3.md R3-2"
status: "done"
step: "COMMIT"
---

# T22 — Make the same-context AC-13 check act in tab 2 and show tab 1 keeps running

## Origin

Review follow-up: **R3-2** in [`_review/review-2026-12-12-r3.md`](../_review/review-2026-12-12-r3.md) (verdict **Fix now**). In the same-context check, tab 1 presses Start before tab 2 exists and neither tab acts afterwards. A BroadcastChannel message or `storage` event only reaches tabs that already exist, so the test only catches state read back on load. The "pause or reset" part of AC-13 is not exercised in a shared context.

## Acceptance criteria / rule

> **Given** the Owner has a focus period running in one browser tab
> **When** the app is opened in a second tab or on another device
> **Then** the second tab shows its own idle focus period at 25:00 and cannot see, pause or reset the running one
>
> — `spec.md` · full text: [spec.md](../spec.md)

## Checklist

- [x] After tab 2 opens idle, press Start in tab 2, then Reset and confirm
- [x] Assert tab 1 still shows Running with Pause visible

## Definition of Done

- [x] `e2e/smoke.spec.ts` same-context check starts and resets (confirmed) in tab 2 after it opens, then asserts tab 1 still shows Running with Pause; `npm run test:e2e` green.
- [x] `npm run lint` clean; `npm test` green
