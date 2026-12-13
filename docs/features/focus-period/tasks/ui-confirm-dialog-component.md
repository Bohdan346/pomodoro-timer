---
id: T6
title: "Create the shared ConfirmDialog on a native <dialog> with Esc/backdrop decline and focus return, plus the jsdom stub"
layer: "ui"
deps: ["T5"]
blocks: ["T9"]
acs: ["AC-04"]
files_hint: ["src/ui/components/ConfirmDialog.tsx", "src/ui/components/ConfirmDialog.module.css", "src/ui/components/ConfirmDialog.test.tsx", "src/test/setup.ts", "docs/design-system.md"]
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

# T6 — Create the shared ConfirmDialog on a native <dialog> with Esc/backdrop decline and focus return, plus the jsdom stub

## Place in the sequence

- **Blocked by:** T5 — Button · **Blocks:** T9 — reset question wiring · **Wave:** 2, in parallel with T2–T4 and T7.
- **Lane:** shares `docs/design-system.md` with T5, so they run one after another.

## Why (user story)

> **As the** Owner
> **I want** to reset the focus period to its full length, with a confirmation if it's under way
> **So that** I can start over without losing a period to a misclick
>
> — `spec.md §4, US-03, verbatim` · full text: [spec.md](../spec.md)

This task supplies the in-page question (SCR-02) with every way of declining it, so T9 only wires it to the reducer.

## Inlined context

> - **SCR-02 is a native `<dialog>` opened with `showModal()`.** `src/ui/components/ConfirmDialog.tsx` wraps it. The browser makes the page behind it inert, keeps keyboard focus inside the question, handles Esc (the `cancel` event) and announces it as a modal dialog. The component adds two things: a click on the backdrop (`event.target === dialog`) counts as declining, and when the question closes, focus is moved explicitly to Reset (AC-04, AC-05). jsdom 31 does not implement `showModal()` or `close()`, so `src/test/setup.ts` gets a minimal stub that toggles the `open` attribute. The inert background and the focus trap are verified only by the Playwright test in real Chromium (§11).
>
> — `sad.md §5, building-block decisions, SCR-02, verbatim` · full text: [sad.md](../sad.md)

> **Copy (contract for `implement` and the e2e test):** title "Reset focus period?", body "The
> timer goes back to 25:00.", buttons **Cancel** then **Reset**, left to right. Initial keyboard focus is on
> **Cancel**, the safe choice, so a stray Enter doesn't reset. The page then holds two buttons named
> "Reset": tests must query the confirm button inside `role="dialog"`.
>
> — `screens.md §SCR-02, copy, verbatim` · full text: [screens.md](../screens.md)

> | `ConfirmDialog`: Figma component `7:16` | … Native `<dialog>` + `showModal()`: inert page, focus trap, Esc. Width 400px, padding `--space-4`, gap `--space-3`, title `--font-size-lg` semibold, body `--font-size-md`, actions right-aligned with gap `--space-2`, backdrop `--color-text` at 40%. | pending (`implement`) |
> … radius … 12px (ConfirmDialog), and a dialog shadow of `0 8px 24px rgb(0 0 0 / 20%)`.
>
> — `screens.md §New components, ConfirmDialog row + token gaps, abridged` · full text: [screens.md](../screens.md)

> - **Confirmations:** an in-page dialog over the current screen, never a browser `confirm()`. Esc
>   or a click outside cancels it, and keyboard focus returns to the control that opened it
>
> — `design-system.md §Cross-screen conventions, Confirmations, abridged` · full text: [design-system.md](../../../design-system.md)

**Reuse:** builds on `Button` from T5 (Cancel = secondary, confirm = primary). The component is generic (title, body, labels, `open`, `onConfirm`, `onCancel`, `returnFocusRef`), so its copy comes from the caller (T9).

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

### AC-04 — error

> **Given** the focus period is running or paused
> **When** the Owner chooses Reset and then declines or dismisses the confirmation
> **Then** nothing changes: a running period's remaining time stayed visible and kept counting down on screen behind the question while it was open, and a paused period keeps its remaining time. The question is part of the page, not a separate browser window. Choosing Cancel, pressing Esc and clicking outside the question all count as declining, and when the question closes, keyboard focus goes back to Reset
>
> — `spec.md §5, AC-04, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Add a minimal `HTMLDialogElement.prototype.showModal` / `close` stub that toggles `open` (and fires `close`), installed only when jsdom lacks them — `src/test/setup.ts`
- [ ] `ConfirmDialog`: an effect calls `showModal()` / `close()` from `open`, initial focus on Cancel, the `cancel` event (Esc) with `preventDefault` + `onCancel`, a backdrop click (`event.target === dialog`) → `onCancel`, and on close focus moves to `returnFocusRef.current` — `src/ui/components/ConfirmDialog.tsx`
- [ ] Styles per the screens.md row, with `::backdrop` at 40% `--color-text` — `src/ui/components/ConfirmDialog.module.css`
- [ ] Tests for the copy, initial focus, the three ways to decline, confirm and focus return — `src/ui/components/ConfirmDialog.test.tsx`
- [ ] Register the component in the Component inventory table (`file:line`, Figma node, states) — `docs/design-system.md`

## Edge cases

| Case | Behaviour |
|---|---|
| Esc pressed | the `cancel` event → `onCancel`; the component, not the browser, closes it so React state stays the source of truth |
| Click inside the dialog box (not the backdrop) | nothing happens |
| `open` stays true while the caller re-renders (the countdown behind it ticks) | the dialog stays open and focus stays inside it (AC-05) |
| Effect runs twice under StrictMode | no double `showModal()` error: guard on `dialog.open` |

## Definition of Done

- [ ] `src/ui/components/ConfirmDialog.test.tsx` passes, and the existing suites still pass with the new `src/test/setup.ts` stub
- [ ] ConfirmDialog is in the `docs/design-system.md` Component inventory, with `file:line` and Figma node `7:16`
- [ ] no `window.confirm()` anywhere
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` and `npm run build` (`tsc -b`) clean; `npm test` green
