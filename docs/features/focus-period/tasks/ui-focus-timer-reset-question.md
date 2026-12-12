---
id: T9
title: "Wire the reset question (SCR-02) into FocusTimer: open, confirm, decline, countdown behind it and focus back on Reset"
layer: "ui"
deps: ["T6", "T8"]
blocks: ["T12"]
acs: ["AC-03", "AC-04", "AC-05", "AC-15"]
files_hint: ["src/ui/FocusTimer.tsx", "src/ui/FocusTimer.module.css", "src/ui/FocusTimer.test.tsx"]
owner: "Богдан Желіба"
estimate: "S"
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

# T9 — Wire the reset question (SCR-02) into FocusTimer: open, confirm, decline, countdown behind it and focus back on Reset

## Place in the sequence

- **Blocked by:** T6 — ConfirmDialog; T8 — FocusTimer screen · **Blocks:** T12 — e2e reset and return flows · **Wave:** 4, in parallel with T10.
- **Lane:** shares `src/ui/FocusTimer.*` with T8, so they run one after another.

## Why (user story)

> **As the** Owner
> **I want** to reset the focus period to its full length, with a confirmation if it's under way
> **So that** I can start over without losing a period to a misclick
>
> — `spec.md §4, US-03, verbatim` · full text: [spec.md](../spec.md)

This task completes the reset flow on screen by rendering the core `resetQuestionOpen` flag as SCR-02.

## Inlined context

> | default (over running) | Reset pressed while running (AC-03, AC-04). The page behind is inert under a dimmed backdrop and the countdown **keeps ticking** behind it (e.g. 18:45 → 18:42). Focus is on Cancel and trapped in the dialog. | … | `7:72` |
> | over-paused | Reset pressed while paused, even paused at 25:00 (AC-03). The time behind stays still (12:34). Same dialog, same focus. | … | `7:91` |
> | over-finished | The end time passes while the question is open (AC-05). The dialog **stays open** and focus stays in it, while SCR-01 behind switches to 00:00 and "Focus finished — …" (Start disabled, Pause gone). Confirm → SCR-01 `default (idle)`; decline → SCR-01 `success (finished)` with focus on Reset. | … | `7:110` |
> | success (confirmed) | Reset in the dialog pressed (AC-03, AC-05). The dialog closes and SCR-01 shows idle at 25:00. … |
> | error (declined) | Cancel, Esc (the `cancel` event) or a click on the backdrop (`event.target === dialog`) (AC-04). Nothing changes; the dialog closes and focus goes back to Reset. … |
>
> — `screens.md §SCR-02, states, abridged` · full text: [screens.md](../screens.md)

> **Copy (contract for `implement` and the e2e test):** title "Reset focus period?", body "The
> timer goes back to 25:00.", buttons **Cancel** then **Reset**, left to right.
>
> — `screens.md §SCR-02, copy, abridged` · full text: [screens.md](../screens.md)

> | focus-returned | SCR-02 declined (Cancel, Esc or a backdrop click) while running or paused (AC-04): the period is unchanged and keyboard focus is back on Reset. … A decline after the period finished behind the question lands on `success (finished)`, which already has focus on Reset (AC-05). | … | `7:62` |
>
> — `screens.md §SCR-01, focus-returned state, abridged` · full text: [screens.md](../screens.md)

> It opens only when Reset is pressed on a running or paused period
> whose end time hasn't passed (AC-03, AC-04). A stale Reset opens nothing (AC-15) and a finished
> period resets without it (AC-06).
>
> — `screens.md §SCR-02, intro, verbatim` · full text: [screens.md](../screens.md)

**Reuse:** `ConfirmDialog` (T6) with `returnFocusRef` = the screen's Reset button ref; the T4 core actions `resetConfirmed` / `resetDeclined` via `useFocusPeriod`.

> - Component tests use React Testing Library and `vi.useFakeTimers()`.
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

### AC-15 — domain invariant

> **Given** the focus period is running, its end time has just passed, and the screen has not refreshed yet (for example, the tab was hidden)
> **When** the Owner presses Reset
> **Then** the focus period is shown as finished, with “Focus finished” and keyboard focus on Reset, and no confirmation is asked; only a second press of Reset makes it idle at 25:00, because a focus period whose end time has passed is always finished
>
> — `spec.md §5, AC-15, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Render `<ConfirmDialog open={view.resetQuestionOpen} …>` with the SCR-02 copy, `onConfirm={resetConfirmed}`, `onCancel={resetDeclined}` and `returnFocusRef` = Reset — `src/ui/FocusTimer.tsx`
- [ ] Check the T8 "focus Reset on finish" effect does not steal focus from the open dialog when the period finishes behind it (AC-05) — `src/ui/FocusTimer.tsx`
- [ ] Component tests (fake timers, the jsdom dialog stub): query the confirm button inside `getByRole('dialog')` — `src/ui/FocusTimer.test.tsx`

## Edge cases

| Case | Behaviour |
|---|---|
| Finish behind the open dialog | dialog stays open, focus stays in it, 00:00 + "Focus finished" behind (AC-05) |
| Decline after finishing behind | finished, focus on Reset (AC-05) |
| Confirm after finishing behind | idle 25:00 (AC-05) |
| Paused at 25:00, Reset | dialog opens (AC-03) |
| Stale Reset (system time past `endsAt`, no tick) | no dialog; finished with focus on Reset; a second Reset → idle (AC-15) |

## Definition of Done

- [ ] `src/ui/FocusTimer.test.tsx` passes the AC-03, AC-04, AC-05 and AC-15 cases above
- [ ] the dialog copy matches screens.md exactly (it is the e2e contract)
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` and `npm run build` (`tsc -b`) clean; `npm test` green
