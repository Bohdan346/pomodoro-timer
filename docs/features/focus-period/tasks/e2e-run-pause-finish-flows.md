---
id: T11
title: "Add Playwright checks for start, pause/resume, double-click guard and finish, keyboard-only use and ≤ 100 ms response"
layer: "tests"
deps: ["T10"]
blocks: ["T12"]
acs: ["AC-01", "AC-02", "AC-06", "AC-07", "AC-14"]
files_hint: ["e2e/focus-period.spec.ts"]
owner: "Богдан Желіба"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

<!-- The governing rule of this file: **inline the slice the task actually needs, name where it came
from, and keep the link as the fallback for when the slice turns out not to be enough.**
Every inlined chunk ends with a provenance signature `<file> §<section>, <identifier>, verbatim|abridged`.
An inline is a snapshot taken at breakdown time (2026-12-12); the source always wins.

**To the executing agent:** work from what is inlined here. If a slice is insufficient, ambiguous,
or contradicts the code in front of you, open the named file for the full text and follow that.
Do not invent the missing part. -->

# T11 — Add Playwright checks for start, pause/resume, double-click guard and finish, keyboard-only use and ≤ 100 ms response

## Place in the sequence

- **Blocked by:** T10 — App wiring · **Blocks:** T12 — e2e reset and return flows · **Wave:** 5.
- **Lane:** shares `e2e/focus-period.spec.ts` with T12, so they run one after another.

## Why (user story)

> **As the** Owner
> **I want** to start a 25-minute focus period and watch its remaining time count down
> **So that** I always know how much focus time is left
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

> **As the** Owner
> **I want** to pause the running focus period and resume it later from the same remaining time
> **So that** an interruption doesn't eat into my focus time
>
> — `spec.md §4, US-02, verbatim` · full text: [spec.md](../spec.md)

> **As the** Owner
> **I want** a clear finished state at 00:00 in which only reset is possible
> **So that** I know focus time is over and what to do next
>
> — `spec.md §4, US-05, verbatim` · full text: [spec.md](../spec.md)

This task proves the run → pause → finish path works for real in Chromium, keyboard included.

## Inlined context

> | Response to Start, Pause and Reset | visible change ≤ 100 ms after the Owner's action | end-to-end test |
> | Keyboard use and readable state | 100% of available controls usable with Tab and Enter (unavailable controls are skipped); the state (running, paused, Focus finished) is shown as text, not only by colour | end-to-end test using the keyboard only |
> | Browsers | latest desktop Chrome | end-to-end tests in CI run on Chromium |
>
> — `spec.md §6, NFR rows (response, keyboard, browsers), verbatim` · full text: [spec.md](../spec.md)

> - **How verify:** an end-to-end test that measures inside the page: a `MutationObserver` records `performance.now()` at the DOM change, compared with `performance.now()` at the click event, asserting ≤ 100 ms. This avoids counting Playwright's own round-trip time.
>
> — `sad.md §10, QG-2 how verify, verbatim` · full text: [sad.md](../sad.md)

> - **How verify:** an end-to-end test using the keyboard only that walks every flow (start, pause, resume, reset with confirm and decline, finished). It asserts the Tab order, that a disabled Start is skipped, the `role="status"` text and where keyboard focus lands (AC-04, AC-05, AC-06, AC-07).
>
> — `sad.md §10, QG-3 how verify, verbatim` · full text: [sad.md](../sad.md)

> | The ≤ 100 ms response check (QG-2) may be flaky on a slow CI runner | Low | Measure inside the page (QG-2 how-verify), not end to end through Playwright. If flaky, retry once in CI and investigate rather than raise the threshold |
>
> — `sad.md §11, risk row, abridged` · full text: [sad.md](../sad.md)

**Scope note:** the reset-dialog parts of the QG-3 walk (confirm and decline) belong to T12, which runs on the real dialog. Use Playwright `page.clock` (install before `goto`) to step time instead of waiting 25 real minutes.

> - E2E tests live in `e2e/*.spec.ts`, one Playwright check per user-visible flow.
>
> — `CLAUDE.md §Tests, verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full
([spec.md](../spec.md) · [sad.md](../sad.md) · [screens.md](../screens.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-01 — happy

> **Given** the focus period is idle at 25:00
> **When** the Owner starts it
> **Then** the focus period is running, its remaining time counts down from 25:00 — while the tab is visible every value from 25:00 down to 00:01 appears exactly once, in order, none skipped or repeated — and the controls offer Pause and Reset instead of Start
>
> — `spec.md §5, AC-01, verbatim` · full text: [spec.md](../spec.md)

### AC-02 — happy

> **Given** the focus period is running with 12:34 left
> **When** the Owner pauses it, waits any length of time, and resumes it with Resume
> **Then** the remaining time stays at 12:34 for the whole pause and continues counting down from 12:34 after resuming; time spent paused does not count, and pausing keeps the exact remaining time rather than the rounded value shown, so the next change after resuming can come in under a second
>
> — `spec.md §5, AC-02, verbatim` · full text: [spec.md](../spec.md)

### AC-06 — happy

> **Given** the focus period is running
> **When** its remaining time reaches zero
> **Then** the focus period is finished: it shows 00:00 and the message “Focus finished — press Reset to start a new focus period.”, Start is unavailable and Pause is not shown, Reset makes it idle at 25:00 straight away without a confirmation, and keyboard focus is on Reset
>
> — `spec.md §5, AC-06, verbatim` · full text: [spec.md](../spec.md)

### AC-07 — error

> **Given** the focus period is finished
> **When** the Owner looks for a way to start a new focus period
> **Then** Start is shown as unavailable, and the message “Focus finished — press Reset to start a new focus period.” tells the Owner to reset before a new focus period can start
>
> — `spec.md §5, AC-07, verbatim` · full text: [spec.md](../spec.md)

### AC-14 — error

> **Given** the focus period is idle
> **When** the Owner double-clicks Start, so a press lands on Pause within half a second (500 ms) of Start
> **Then** the focus period starts once and is running, not paused: a Pause press within 500 ms of Start is ignored
>
> — `spec.md §5, AC-14, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] One `test` per flow: US-01 start (25:00 → 24:59 … via `page.clock.runFor`), double-click Start (AC-14), US-02 pause 12:34 / resume, US-05 finish → 00:00 + message + Start disabled + focus on Reset → Reset → idle — `e2e/focus-period.spec.ts`
- [ ] Keyboard-only test: Tab order, Enter to activate, disabled Start skipped, `role="status"` text — `e2e/focus-period.spec.ts`
- [ ] Response test: inject a `MutationObserver` + click timestamps with `page.evaluate`, assert ≤ 100 ms for Start, Pause and Reset — `e2e/focus-period.spec.ts`

## Edge cases

| Case | Behaviour |
|---|---|
| Double-click on Start (`dblclick`) | running, not paused (AC-14) |
| Tab in finished | Start skipped, focus cycles to Reset (AC-07) |
| Slow CI runner | measure inside the page; retry once, never raise the 100 ms threshold |

## Definition of Done

- [ ] `npm run test:e2e` passes `e2e/focus-period.spec.ts` for AC-01, AC-02, AC-06, AC-07 and AC-14, the keyboard walk and the ≤ 100 ms check
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` and `npm run build` (`tsc -b`) clean; `npm test` green
