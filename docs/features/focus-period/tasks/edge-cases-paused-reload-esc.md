---
id: T15
title: "Add the three missing edge-case tests: paused with 0.4 s left, reload while running, Esc after finishing behind the question"
layer: "tests"
deps: ["T2", "T9", "T12"]
blocks: []
acs: ["AC-02", "AC-05"]
files_hint: ["src/core/focusPeriod.test.ts", "src/ui/FocusTimer.test.tsx", "e2e/focus-period.spec.ts"]
owner: "Богдан Желіба"
estimate: "S"
context_budget: "S"
source: "_review/review-2026-12-12.md F3"
status: "done"
step: "COMMIT"
---

# T15 — Add the three missing edge-case tests: paused with 0.4 s left, reload while running, Esc after finishing behind the question

## Origin

Review follow-up: **F3** in [`_review/review-2026-12-12.md`](../_review/review-2026-12-12.md) (verdict **Fix now**). Three rows from `spec.md` §Edge cases (`:272-274`) have no test.

## Acceptance criteria / rule

> Edge cases (spec.md §Edge cases / error paths):
> - A paused period whose remaining time is 0.4 s → shows 00:01 and stays paused; after resuming it finishes 0.4 s later (unit).
> - Opening or reloading the page while a period runs → idle at 25:00, no "leave this page?" warning (e2e-through-UI, §3).
> - Esc pressed after the period finished behind the open question → question closes, finished state, focus on Reset (component, see AC-05).
>
> — `spec.md` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Unit: paused at 0.4 s → 00:01, stays paused; resume → running until +399 ms, finished at +400 ms
- [ ] e2e: reload while running → idle 25:00, no beforeunload dialog
- [ ] Component: finish behind the question, then Esc → closed, finished, focus on Reset

## Definition of Done

- [ ] The three tests exist and pass; `npm test` and `npm run test:e2e` green.
- [ ] `npm run lint` and `tsc -b` clean; `npm test` green
