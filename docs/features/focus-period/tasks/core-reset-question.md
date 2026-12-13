---
id: T4
title: "Add the reset question to the reducer: resetPressed, resetConfirmed, resetDeclined and the stale Reset"
layer: "domain"
deps: ["T1"]
blocks: ["T8"]
acs: ["AC-03", "AC-04", "AC-05", "AC-06", "AC-15"]
files_hint: ["src/core/focusPeriod.ts", "src/core/focusPeriod.test.ts", "src/core/index.ts"]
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

# T4 — Add the reset question to the reducer: resetPressed, resetConfirmed, resetDeclined and the stale Reset

## Place in the sequence

- **Blocked by:** T1 — state, actions and settle-first reducer · **Blocks:** T8 — the FocusTimer screen · **Wave:** 2.
- **Lane:** shares `src/core/focusPeriod.ts` (+ its test and `src/core/index.ts`) with T1–T4, so they run one after another, not in parallel.

## Why (user story)

> **As the** Owner
> **I want** to reset the focus period to its full length, with a confirmation if it's under way
> **So that** I can start over without losing a period to a misclick
>
> — `spec.md §4, US-03, verbatim` · full text: [spec.md](../spec.md)

> **As the** Owner
> **I want** a clear finished state at 00:00 in which only reset is possible
> **So that** I know focus time is over and what to do next
>
> — `spec.md §4, US-05, verbatim` · full text: [spec.md](../spec.md)

This task makes every reset branch a pure core rule, so the UI only renders the `resetQuestionOpen` flag and dispatches the three reset actions.

## Inlined context

> - **The reset question is core state.** The core state carries a `resetQuestionOpen` flag, which SCR-02 renders. `resetPressed` settles first. A period that is still running or paused opens the question. A period that was already finished goes straight to idle (AC-06). A period that only just became finished in this settle step shows as finished, and no question is asked (AC-15). `resetConfirmed` always ends idle at the full length, even if the period finished behind the open question (AC-03, AC-05). `resetDeclined` closes the question and changes nothing else (AC-04). A period that finishes while the question is open keeps the question open (AC-05). All four reset ACs are therefore core table tests with fixed `now` values (ADR-0001).
>
> — `sad.md §5, building-block decisions, reset question, verbatim` · full text: [sad.md](../sad.md)

> Both answers to the reset question are exceptions, because the Owner already sees the finished state behind it: `resetConfirmed` always ends idle, and `resetDeclined` closes the question and shows the settled state (AC-05).
>
> — `adr/0001 §Consequences/Neutral, stale-screen rule, abridged` · full text: [ADR-0001](../adr/0001-model-the-focus-period-as-a-settle-first-reducer.md)

**Scope note:** focus moves, the dialog and its Cancel/Esc/backdrop handling are UI work (T6, T9). This task owns only the state transitions behind AC-03 – AC-06 and AC-15.

> `src/core/` holds the timer rules as pure TypeScript. It has **no React, no DOM, no `localStorage`, and no clock
> access**: never call `Date.now()` or `new Date()` there. Functions take `now` (ms since epoch) as an argument.
>
> — `CLAUDE.md §Module boundaries, verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

> Expected situations are values, not exceptions. Core returns states, and storage falls back to defaults on
> missing, unparseable or invalid data. Throw only for programmer errors.
>
> — `CLAUDE.md §Errors, verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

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

### AC-06 — happy

> **Given** the focus period is running
> **When** its remaining time reaches zero
> **Then** the focus period is finished: it shows 00:00 and the message “Focus finished — press Reset to start a new focus period.”, Start is unavailable and Pause is not shown, Reset makes it idle at 25:00 straight away without a confirmation, and keyboard focus is on Reset
>
> — `spec.md §5, AC-06, verbatim` · full text: [spec.md](../spec.md)

### AC-15 — domain invariant

> **Given** the focus period is running, its end time has just passed, and the screen has not refreshed yet (for example, the tab was hidden)
> **When** the Owner presses Reset
> **Then** the focus period is shown as finished, with “Focus finished” and keyboard focus on Reset, and no confirmation is asked; only a second press of Reset makes it idle at 25:00, because a focus period whose end time has passed is always finished
>
> — `spec.md §5, AC-15, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] `resetPressed`: settle first. Already finished → idle (no question). Just finished in this settle → finished, question closed (stale rule). Running or paused → same state with `resetQuestionOpen: true` — `src/core/focusPeriod.ts`
- [ ] `resetConfirmed` → idle at `lengthMs`, question closed, from any state with the question open — `src/core/focusPeriod.ts`
- [ ] `resetDeclined` → settle, then close the question and change nothing else — `src/core/focusPeriod.ts`
- [ ] Make sure `tick` settling to finished keeps `resetQuestionOpen` as it was (AC-05) — `src/core/focusPeriod.ts`
- [ ] Add the reset table tests — `src/core/focusPeriod.test.ts`

## Edge cases

| Case | Behaviour |
|---|---|
| Reset on paused at 25:00 (paused immediately after Start) | question opens (AC-03 "however little time has passed") |
| Question open, period running, `tick` past `endsAt` | finished, question still open (AC-05) |
| Question open and finished behind it, then `resetConfirmed` | idle at 25:00 (AC-05) |
| Question open and finished behind it, then `resetDeclined` | finished, question closed (AC-05) |
| `resetPressed` with `now >= endsAt` on a running state | finished, no question (AC-15); a second `resetPressed` → idle |
| `resetPressed` on idle | unchanged |
| `resetConfirmed` / `resetDeclined` with no question open | unchanged |

## Definition of Done

- [ ] `src/core/focusPeriod.test.ts` passes one table row per branch above, with fixed `now` values
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` and `npm run build` (`tsc -b`) clean; `npm test` green
