---
id: T8
title: "Build the FocusTimer screen (SCR-01): mm:ss time, status text, controls per state, focus on Reset when finished"
layer: "ui"
deps: ["T2", "T4", "T5", "T7"]
blocks: ["T9", "T10"]
acs: ["AC-01", "AC-02", "AC-06", "AC-07", "AC-08", "AC-09"]
files_hint: ["src/ui/FocusTimer.tsx", "src/ui/FocusTimer.module.css", "src/ui/FocusTimer.test.tsx"]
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

# T8 — Build the FocusTimer screen (SCR-01): mm:ss time, status text, controls per state, focus on Reset when finished

## Place in the sequence

- **Blocked by:** T2 — pause/resume; T4 — reset question (Reset on finished → idle); T5 — Button; T7 — useFocusPeriod · **Blocks:** T9 — reset question wiring; T10 — App wiring · **Wave:** 3, once the core rules and the hook exist.
- **Lane:** shares `src/ui/FocusTimer.*` with T9, so they run one after another.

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

This task puts the timer on screen in all four states. The reset question over it comes next, in T9.

## Inlined context

> **Layout shared by every SCR-01 state** (one centred column, gap `--space-4`):
>
> 1. **Remaining time:** `mm:ss`, `--font-size-timer`, semibold, `--color-text`; render with
>    `font-variant-numeric: tabular-nums` so the digits don't shift each second. Not a live region
>    (SAD §8).
> 2. **State text:** a `role="status"` region, `--font-size-md`, always present and 24px tall, so
>    the layout doesn't jump. It is **empty in idle**: spec §6 asks for state text only for running,
>    paused and finished.
> 3. **Controls:** a row of `Button`s, gap `--space-3`, exactly the spec §5 controls table.
>
> — `screens.md §Source, layout shared by every SCR-01 state, verbatim` · full text: [screens.md](../screens.md)

> | default (idle) | … Shows 25:00, empty state text, Start. | `Button` primary (Start) | `7:25` |
> | running | Start pressed (AC-01): 25:00 right after start, then 24:59 … 00:01, rounded up (AC-09). … State text "Running"; Pause, Reset. | `Button` secondary (Pause), `Button` secondary (Reset) | `7:32` |
> | paused | Pause pressed more than 500 ms after Start, before the end time (AC-02). The exact remaining time is kept; the display stays at e.g. 12:34. State text "Paused"; Resume, Reset. | `Button` primary (Resume), `Button` secondary (Reset) | `7:42` |
> | success (finished) | Remaining time reaches zero (AC-06); stale Pause (AC-08) or stale Reset (AC-15); … Shows 00:00 and "Focus finished — press Reset to start a new focus period."; Start **unavailable** (native `disabled`: greyed, announced unavailable, skipped by Tab, AC-07); Pause **not rendered**; keyboard focus moves to Reset. Never paused at 00:00. | `Button` primary state=disabled (Start), `Button` secondary state=focus (Reset) | `7:52` |
>
> — `screens.md §SCR-01, states default/running/paused/success, abridged` · full text: [screens.md](../screens.md)

> | State | Controls shown |
> |---|---|
> | idle | Start |
> | running | Pause, Reset |
> | paused | Resume, Reset |
> | finished | Start (unavailable), Reset — Pause is not shown |
>
> “Unavailable” means the control stays visible but greyed out, is announced as unavailable, and is skipped by Tab.
>
> — `spec.md §5, controls per state, verbatim` · full text: [spec.md](../spec.md)

> | Accessibility | Controls are native `<button>` elements reached with Tab and Enter, and "unavailable" is the native `disabled` attribute. The state text (Running, Paused, "Focus finished — press Reset to start a new focus period.") sits in a `role="status"` live region, so screen readers announce state changes. The ticking time is deliberately **not** a live region, so it does not speak every second. Keyboard focus moves to Reset when the period finishes and when the reset question closes. State is never shown by colour alone |
>
> — `sad.md §8, Accessibility row, abridged` · full text: [sad.md](../sad.md)

**Reuse:** `Button` (T5) for every control, `useFocusPeriod` (T7) for the state and the actions, tokens from `src/ui/tokens.css`. No new shared component. The screen takes `lengthMs` as a prop (T10 passes 25 min). In this task Reset on running/paused dispatches `resetPressed` only; the dialog it opens is T9.

> - Styles use CSS Modules (`*.module.css`), with design tokens as CSS custom properties in `src/ui/tokens.css`.
> - There's no component library. Shared components go in `src/ui/components/`.
>
> — `CLAUDE.md §Styling, verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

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

### AC-08 — domain invariant

> **Given** the focus period is running, its end time has just passed, and the screen has not refreshed yet (for example, the tab was hidden)
> **When** the Owner presses Pause
> **Then** the focus period is shown as finished, never as paused at 00:00, because a focus period whose end time has passed is always finished
>
> — `spec.md §5, AC-08, verbatim` · full text: [spec.md](../spec.md)

### AC-09 — domain invariant

> **Given** the Owner has just started a focus period
> **When** the remaining time is shown
> **Then** the seconds round up: 25:00 right after starting, 00:01 during the final second, and 00:00 only once the focus period is finished, because 00:00 is shown only for a finished focus period
>
> — `spec.md §5, AC-09, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] `FocusTimer({ lengthMs })`: calls `useFocusPeriod(lengthMs)` and renders the time as `mm:ss` from the displayed seconds, the `role="status"` text (empty / Running / Paused / the finished message) and the controls for each state — `src/ui/FocusTimer.tsx`
- [ ] Move focus to Reset when the status becomes finished (a ref + effect on the status change) — `src/ui/FocusTimer.tsx`
- [ ] Layout per screens.md: centred column, `tabular-nums`, a status line 24px tall — `src/ui/FocusTimer.module.css`
- [ ] Component tests with `vi.useFakeTimers()` + `vi.setSystemTime()` and RTL/user-event, one block per state and AC — `src/ui/FocusTimer.test.tsx`

## Edge cases

| Case | Behaviour |
|---|---|
| Idle | status region present but empty; only Start shown |
| Finished | Start rendered `disabled`, Pause not in the DOM, Reset focused, text 00:00 (AC-06, AC-07) |
| Stale Pause (system time past `endsAt`, no tick yet) | finished screen, never "Paused" with 00:00 (AC-08) |
| Reset clicked on finished | idle 25:00 at once, no dialog (AC-06) |
| Every second while running | the time text updates; the status text does not change (no announcement every second) |

## Definition of Done

- [ ] `src/ui/FocusTimer.test.tsx` passes for AC-01, AC-02, AC-06, AC-07, AC-08 and AC-09 as listed above
- [ ] the screen matches the screens.md SCR-01 states `7:25`, `7:32`, `7:42` and `7:52` (copy, controls, focus)
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` and `npm run build` (`tsc -b`) clean; `npm test` green
