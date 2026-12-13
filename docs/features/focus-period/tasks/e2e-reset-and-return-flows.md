---
id: T12
title: "Add Playwright checks for the reset question (confirm, Cancel, Esc, backdrop, finish behind it) and for returning to the tab or waking"
layer: "tests"
deps: ["T3", "T9", "T11"]
blocks: []
acs: ["AC-03", "AC-04", "AC-05", "AC-11", "AC-12"]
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

# T12 — Add Playwright checks for the reset question (confirm, Cancel, Esc, backdrop, finish behind it) and for returning to the tab or waking

## Place in the sequence

- **Blocked by:** T3 — clock-jump re-anchoring; T9 — reset question wiring; T11 — e2e run/pause/finish flows · **Blocks:** — · **Wave:** 6, the last one.
- **Lane:** shares `e2e/focus-period.spec.ts` with T11, so they run one after another.

## Why (user story)

> **As the** Owner
> **I want** to reset the focus period to its full length, with a confirmation if it's under way
> **So that** I can start over without losing a period to a misclick
>
> — `spec.md §4, US-03, verbatim` · full text: [spec.md](../spec.md)

> **As the** Owner
> **I want** the remaining time to be correct when I come back from another window or wake my computer
> **So that** I can rely on the timer while I work elsewhere
>
> — `spec.md §4, US-04, verbatim` · full text: [spec.md](../spec.md)

This task checks in real Chromium what jsdom cannot: the native dialog's focus trap and inert page, and the catch-up on return.

## Inlined context

> | Accuracy on return to the tab | correct to ±1 s within 1 s of the tab becoming visible, after any time hidden | end-to-end test that moves the clock forward with no screen updates, then shows the tab |
>
> — `spec.md §6, NFR row (return to the tab), verbatim` · full text: [spec.md](../spec.md)

> - **How verify:** an end-to-end test that moves the clock forward with no screen updates, then shows the tab. Playwright's `page.clock` jumps time while timers are held, the test fakes `document.visibilityState` and dispatches `visibilitychange`, and it then asserts the text within 1 s. See §11 for what this cannot prove.
>
> — `sad.md §10, QG-1b how verify, verbatim` · full text: [sad.md](../sad.md)

> | jsdom 31 does not implement `HTMLDialogElement.showModal()` / `close()`, so component tests run against a stub and cannot see the focus trap or the inert background | Low | Minimal stub in `src/test/setup.ts`. The AC-04 and AC-05 focus behaviour is asserted by the Playwright test in real Chromium |
>
> — `sad.md §11, risk row, abridged` · full text: [sad.md](../sad.md)

> title "Reset focus period?", body "The
> timer goes back to 25:00.", buttons **Cancel** then **Reset**, left to right. Initial keyboard focus is on
> **Cancel**, the safe choice, so a stray Enter doesn't reset. The page then holds two buttons named
> "Reset": tests must query the confirm button inside `role="dialog"`.
>
> — `screens.md §SCR-02, copy, abridged` · full text: [screens.md](../screens.md)

**Scope note:** real hidden-tab throttling and real laptop sleep cannot be automated (sad.md §11). They are checked by hand at `/sdd:ship focus-period`, not here. AC-12 is simulated as a clock jump with no updates, as the AC itself states.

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

### AC-03 — happy

> **Given** the focus period is running or paused, however little time has passed (even a period paused while still showing 25:00)
> **When** the Owner chooses Reset, is asked to confirm, and confirms
> **Then** the focus period is idle at 25:00
>
> — `spec.md §5, AC-03, verbatim` · full text: [spec.md](../spec.md)

### AC-04 — error

> **Given** the focus period is running or paused
> **When** the Owner chooses Reset and then declines or dismisses the confirmation
> **Then** nothing changes: a running period's remaining time stayed visible and kept counting down on screen behind the question while it was open, and a paused period keeps its remaining time. The question is part of the page, not a separate browser window. Choosing Cancel, pressing Esc and clicking outside the question all count as declining, and when the question closes, keyboard focus goes back to Reset
>
> — `spec.md §5, AC-04, verbatim` · full text: [spec.md](../spec.md)

### AC-05 — error

> **Given** the focus period is running with a few seconds left and the Owner has opened the Reset confirmation
> **When** the end time passes before the Owner answers
> **Then** the question stays open while the focus period finishes behind it (showing 00:00 and “Focus finished”), and keyboard focus stays in the question; declining closes it, shows the focus period as finished and puts keyboard focus on Reset, and confirming makes it idle at 25:00
>
> — `spec.md §5, AC-05, verbatim` · full text: [spec.md](../spec.md)

### AC-11 — cross-context

> **Given** the focus period is running with 20:00 left
> **When** the Owner works in another window or tab for 7 minutes and comes back
> **Then** within 1 second of the tab becoming visible, the timer shows 13:00 (give or take 1 second)
>
> — `spec.md §5, AC-11, verbatim` · full text: [spec.md](../spec.md)

### AC-12 — cross-context

> **Given** the focus period is running with 15:00 left
> **When** the computer sleeps for 30 minutes and the Owner returns to it
> **Then** the focus period is shown as finished within 1 second of the Owner returning — whichever comes first of the tab becoming visible, the window regaining focus, or the next screen update — because time asleep counts as elapsed. The automated test simulates sleep as a clock jump with no updates in between; real sleep is checked by hand at ship (§8)
>
> — `spec.md §5, AC-12, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] US-03 tests: confirm → 25:00; Cancel, Esc and a backdrop click (`page.mouse.click` outside the box) → unchanged with focus on the page's Reset; while open, the countdown text keeps changing behind it; Tab stays inside the dialog; the end passes while open → dialog stays, 00:00 behind; decline → focus on Reset — `e2e/focus-period.spec.ts`
- [ ] US-04 tests: `page.clock.pauseAt` / `fastForward` with no updates, then override `document.visibilityState` and dispatch `visibilitychange` (and window `focus` for the sleep case); assert 13:00 ± 1 s, or finished, within 1 s — `e2e/focus-period.spec.ts`

## Edge cases

| Case | Behaviour |
|---|---|
| Two buttons named "Reset" while the dialog is open | query the confirm button inside `getByRole('dialog')` |
| Enter pressed right after the dialog opens | activates Cancel (initial focus), so nothing is reset |
| Return after 7 min with 20:00 left | 13:00 ± 1 s within 1 s (AC-11) |
| Return after a 30-minute jump with 15:00 left | finished within 1 s of the first of visible/focus (AC-12) |

## Definition of Done

- [ ] `npm run test:e2e` passes `e2e/focus-period.spec.ts` for AC-03, AC-04, AC-05, AC-11 and AC-12
- [ ] with T1–T11, every spec §5 AC has at least one passing automated test (spec §7 KPI: 15 of 15)
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` and `npm run build` (`tsc -b`) clean; `npm test` green
