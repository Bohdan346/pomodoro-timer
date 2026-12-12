---
id: T5
title: "Create the shared Button component (primary/secondary, native disabled) and register it in the design canon"
layer: "ui"
deps: []
blocks: ["T6", "T8"]
acs: ["AC-07"]
files_hint: ["src/ui/components/Button.tsx", "src/ui/components/Button.module.css", "src/ui/components/Button.test.tsx", "docs/design-system.md"]
owner: "Богдан Желіба"
estimate: "S"
context_budget: "S"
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

# T5 — Create the shared Button component (primary/secondary, native disabled) and register it in the design canon

## Place in the sequence

- **Blocked by:** — · **Blocks:** T6 — ConfirmDialog; T8 — the FocusTimer screen · **Wave:** 1, in parallel with T1 (no shared files).
- **Lane:** shares `docs/design-system.md` with T6, so they run one after another.

## Why (user story)

> **As the** Owner
> **I want** a clear finished state at 00:00 in which only reset is possible
> **So that** I know focus time is over and what to do next
>
> — `spec.md §4, US-05, verbatim` · full text: [spec.md](../spec.md)

This task supplies the button that SCR-01 and SCR-02 use everywhere, including the "unavailable" Start of the finished state.

## Inlined context

> “Unavailable” means the control stays visible but greyed out, is announced as unavailable, and is skipped by Tab.
>
> — `spec.md §5, controls per state (definition), verbatim` · full text: [spec.md](../spec.md)

> - **"Unavailable" is the native `disabled` attribute.** The shared `src/ui/components/Button.tsx` renders a real `<button>`. `disabled` makes it greyed out, announced as unavailable and skipped by Tab, which is exactly the spec's definition (spec §5 controls table). Pause is not rendered at all in the finished state. Button and ConfirmDialog are registered in `docs/design-system.md` (component inventory) when `implement` creates them.
>
> — `sad.md §5, building-block decisions, Unavailable, verbatim` · full text: [sad.md](../sad.md)

> | `Button`: Figma component set `7:15`, `variant=primary\|secondary` × `state=default\|focus\|disabled`, TEXT property `Label` | … It is a native `<button>`: primary = filled `--color-text` with a `--color-bg` label (Start, Resume, dialog Reset); secondary = 1px `--color-text` outline (Pause, Reset, Cancel); disabled = native `disabled`, drawn at 40% opacity; focus = 3px `--color-focus` outside ring. Padding `--space-2` × `--space-4`, label `--font-size-md` semibold, radius 8px. | pending (`implement`) |
>
> **Token gaps (raw values, not new tokens):** `tokens.css` has no radius or shadow tokens, so the Figma components use raw values: radius 8px (Button) … The backdrop and disabled opacity are 40%. `implement` may hard-code these or add `--radius-*` / `--shadow-*` tokens; the latter changes `tokens.css` and the Figma variables together
>
> — `screens.md §New components, Button row + token gaps, abridged` · full text: [screens.md](../screens.md)

**Reuse:** the design-system inventory is empty (`docs/design-system.md` §Component inventory), so Button is new. Tokens come from `src/ui/tokens.css` (`--color-text`, `--color-bg`, `--color-focus`, `--space-2`, `--space-4`, `--font-size-md`).

> - Styles use CSS Modules (`*.module.css`), with design tokens as CSS custom properties in `src/ui/tokens.css`.
> - There's no component library. Shared components go in `src/ui/components/`.
>
> — `CLAUDE.md §Styling, verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full
([spec.md](../spec.md) · [sad.md](../sad.md) · [screens.md](../screens.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-07 — error

> **Given** the focus period is finished
> **When** the Owner looks for a way to start a new focus period
> **Then** Start is shown as unavailable, and the message “Focus finished — press Reset to start a new focus period.” tells the Owner to reset before a new focus period can start
>
> — `spec.md §5, AC-07, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] `Button` passes through native `<button>` props (`type="button"` by default, `disabled`, `onClick`, `ref`) plus `variant: 'primary' | 'secondary'` — `src/ui/components/Button.tsx`
- [ ] Styles per the screens.md row: filled primary, outlined secondary, 40% opacity when disabled, 3px `--color-focus` ring on `:focus-visible` — `src/ui/components/Button.module.css`
- [ ] Tests: role and name, `disabled` makes `toBeDisabled()` true, and `userEvent.tab()` skips a disabled button — `src/ui/components/Button.test.tsx`
- [ ] Register the component in the Component inventory table (`file:line`, Figma node, states) — `docs/design-system.md`

## Edge cases

| Case | Behaviour |
|---|---|
| Disabled Button clicked | no `onClick` call (native behaviour) |
| Disabled Button on Tab | skipped (native behaviour; AC-07) |
| No `type` given | `type="button"`, so it never submits a form |

## Definition of Done

- [ ] `src/ui/components/Button.test.tsx` passes
- [ ] Button is in the `docs/design-system.md` Component inventory, with `file:line` and Figma node `7:15`
- [ ] only tokens from `src/ui/tokens.css` or the raw values screens.md lists (radius 8px, 40% opacity) are used
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` and `npm run build` (`tsc -b`) clean; `npm test` green
