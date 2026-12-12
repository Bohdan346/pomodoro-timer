---
status: draft            # draft | approved
feature_size: "S"
tool: "figma"
updated_at: "2026-12-12"
---

# Screens — focus-period

> The canonical **screen manifest** — every screen in every state — produced by `screens` (between
> `api` and `tasks`) and read by `tasks` (each `ui` task cites SCR ids + states), `implement`
> (builds the screen to the declared states) and `review` (the built screen must match this).
> Downstream stages reference **only this manifest** — never the raw Figma / `.pen` file.

## Source

- **Tool:** figma (from `docs/design-system.md`). Drawn through the Figma MCP; no degradation.
- **File:** https://www.figma.com/design/mvO2YgHTQFs2wTAu9a7K0W, page `focus-period` (node `7:2`).
  Open a state with `?node-id=<id with - for :>`, e.g. `?node-id=7-25`.
- **Frames:** 1280 × 800 (desktop-first, `docs/design-system.md` §Platform posture). Every fill, text
  size, padding and gap is bound to the Figma variables that mirror `src/ui/tokens.css`
  (`color/*`, `space/*`, `font/size/*`); Inter stands in for the `system-ui` stack.
- **State inputs:** spec §5 (AC-01 … AC-15 and the controls-per-state table), `sad.md` §6
  (critical flows 1–2 and Flow US-01 … US-05 `alt`/`opt` branches), `ux-flows.md` (SCR inventory).
  There are no `contracts/`: the feature has no API (`target_surfaces: [web-frontend]`, no backend),
  so no state derives from a contract error response.

**Layout shared by every SCR-01 state** (one centred column, gap `--space-4`):

1. **Remaining time:** `mm:ss`, `--font-size-timer`, semibold, `--color-text`; render with
   `font-variant-numeric: tabular-nums` so the digits don't shift each second. Not a live region
   (SAD §8).
2. **State text:** a `role="status"` region, `--font-size-md`, always present and 24px tall, so
   the layout doesn't jump. It is **empty in idle**: spec §6 asks for state text only for running,
   paused and finished.
3. **Controls:** a row of `Button`s, gap `--space-3`, exactly the spec §5 controls table.

## Screens

### SCR-01 — Focus timer

The app's only page (`src/ui/FocusTimer.tsx`). Every state is a state of this one screen.

| State | Trigger / condition | Components (from the inventory) | Source-ref |
|---|---|---|---|
| default (idle) | App opened or reloaded (always idle, spec §3); SCR-02 confirmed (AC-03, AC-05); Reset on finished (AC-06, AC-15 second press). Shows 25:00, empty state text, Start. After a confirmed reset or Reset on finished, keyboard focus moves to Start (the focused control is gone). | `Button` primary (Start) | `7:25` |
| running | Start pressed (AC-01): 25:00 right after start, then 24:59 … 00:01, rounded up (AC-09). A Pause within 500 ms of Start is ignored, so it stays running (AC-14). Resume from paused (AC-02). Return to the tab, or a clock jump that doesn't reach the end time, shows the true time left (AC-10, AC-11). State text "Running"; Pause, Reset. After Start or Resume, keyboard focus moves to Pause, because the pressed control is gone. | `Button` secondary (Pause), `Button` secondary (Reset) | `7:32` |
| paused | Pause pressed more than 500 ms after Start, before the end time (AC-02). The exact remaining time is kept; the display stays at e.g. 12:34. State text "Paused"; Resume, Reset. After Pause, keyboard focus moves to Resume. | `Button` primary (Resume), `Button` secondary (Reset) | `7:42` |
| success (finished) | Remaining time reaches zero (AC-06); stale Pause (AC-08) or stale Reset (AC-15); clock jumps forward past the end time (AC-10); return after sleep (AC-12). Shows 00:00 and "Focus finished — press Reset to start a new focus period."; Start **unavailable** (native `disabled`: greyed, announced unavailable, skipped by Tab, AC-07); Pause **not rendered**; keyboard focus moves to Reset. Never paused at 00:00. | `Button` primary state=disabled (Start), `Button` secondary state=focus (Reset) | `7:52` |
| focus-returned | SCR-02 declined (Cancel, Esc or a backdrop click) while running or paused (AC-04): the period is unchanged and keyboard focus is back on Reset. Drawn over running (18:42, still counting); over paused it is the `paused` layout with Reset focused. A decline after the period finished behind the question lands on `success (finished)`, which already has focus on Reset (AC-05). | `Button` secondary (Pause), `Button` secondary state=focus (Reset) | `7:62` |
| loading | N/A: everything is local and instant, with no fetch and no async start-up (`docs/design-system.md` §Loading). | — | — |
| empty | N/A: the app always opens on a ready state, idle at 25:00 (`docs/design-system.md` §Empty states, spec §3). | — | — |
| error | N/A: there is no error surface. The error-class ACs all resolve into states above: AC-04 → `focus-returned`, AC-07 and AC-08 and AC-15 → `success (finished)`, AC-14 → `running`. There is no network and no storage in this slice (SAD §2, §8 Error handling). | — | — |
| validation | N/A: no input fields in this slice (spec §6.1; inputs arrive with `custom-durations`). | — | — |

```text
idle (default) — 7:25          running — 7:32               paused — 7:42
+-------------------------+    +-------------------------+   +-------------------------+
|                         |    |                         |   |                         |
|          25:00          |    |          24:59          |   |          12:34          |
|                         |    |         Running         |   |          Paused         |
|        [ Start ]        |    |   ( Pause ) ( Reset )   |   |  [ Resume ] ( Reset )   |
|                         |    |                         |   |                         |
+-------------------------+    +-------------------------+   +-------------------------+

finished — 7:52                                   focus-returned — 7:62
+---------------------------------------------+   +-------------------------+
|                    00:00                    |   |          18:42          |
| Focus finished — press Reset to start a new |   |         Running         |
|                focus period.                |   |  ( Pause ) ((Reset))    |
|        [ Start ]░disabled   ((Reset))       |   |       focus on Reset    |
+---------------------------------------------+   +-------------------------+

[ X ] primary   ( X ) secondary   ((X)) keyboard focus ring   ░disabled = native `disabled`
```

### SCR-02 — Reset confirmation

An in-page question over SCR-01 (`src/ui/components/ConfirmDialog.tsx`, a native `<dialog>` opened
with `showModal()`, SAD §5). It opens only when Reset is pressed on a running or paused period
whose end time hasn't passed (AC-03, AC-04). A stale Reset opens nothing (AC-15) and a finished
period resets without it (AC-06).

**Copy (contract for `implement` and the e2e test):** title "Reset focus period?", body "The
timer goes back to 25:00.", buttons **Cancel** then **Reset**, left to right. Initial keyboard focus is on
**Cancel**, the safe choice, so a stray Enter doesn't reset. The page then holds two buttons named
"Reset": tests must query the confirm button inside `role="dialog"`.

| State | Trigger / condition | Components (from the inventory) | Source-ref |
|---|---|---|---|
| default (over running) | Reset pressed while running (AC-03, AC-04). The page behind is inert under a dimmed backdrop and the countdown **keeps ticking** behind it (e.g. 18:45 → 18:42). Focus is on Cancel and trapped in the dialog. | `ConfirmDialog` (`Button` secondary state=focus "Cancel", `Button` primary "Reset") over SCR-01 `running` | `7:72` |
| over-paused | Reset pressed while paused, even paused at 25:00 (AC-03). The time behind stays still (12:34). Same dialog, same focus. | `ConfirmDialog` over SCR-01 `paused` | `7:91` |
| over-finished | The end time passes while the question is open (AC-05). The dialog **stays open** and focus stays in it, while SCR-01 behind switches to 00:00 and "Focus finished — …" (Start disabled, Pause gone). Confirm → SCR-01 `default (idle)`; decline → SCR-01 `success (finished)` with focus on Reset. | `ConfirmDialog` over SCR-01 `success (finished)` | `7:110` |
| success (confirmed) | Reset in the dialog pressed (AC-03, AC-05). The dialog closes and SCR-01 shows idle at 25:00. No layout of its own. | — | SCR-01 `default (idle)` `7:25` |
| error (declined) | Cancel, Esc (the `cancel` event) or a click on the backdrop (`event.target === dialog`) (AC-04). Nothing changes; the dialog closes and focus goes back to Reset. No layout of its own. | — | SCR-01 `focus-returned` `7:62` (from running/paused) · `success (finished)` `7:52` (if it finished behind) |
| loading | N/A: opening is synchronous, with no async work (`docs/design-system.md` §Loading). | — | — |
| empty | N/A: the question always has the same fixed content. | — | — |
| validation | N/A: no inputs, only two buttons. | — | — |

```text
default (over running) — 7:72                  over-finished — 7:110
+---------------------------------------+      +---------------------------------------+
|░░░░░░░░░░ backdrop (40% dim) ░░░░░░░░░|      |░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░|
|░░░░  +-----------------------------+ ░|      |░░░░  +-----------------------------+ ░|
|░░░░  | Reset focus period?         | ░|      |░░░░  | Reset focus period?         | ░|
|░░░░  | The timer goes back to 25:00| ░|      |░░░░  | The timer goes back to 25:00| ░|
|░░░░  |      ((Cancel)) [ Reset ]   | ░|      |░░░░  |      ((Cancel)) [ Reset ]   | ░|
|░░░░  +-----------------------------+ ░|      |░░░░  +-----------------------------+ ░|
|░░░ behind: 18:45 Running, ticking ░░░░|      |░░ behind: 00:00 Focus finished — … ░░░|
+---------------------------------------+      +---------------------------------------+
over-paused — 7:91: same dialog, behind 12:34 Paused (still).
```

## New components

The design-system inventory is empty (`docs/design-system.md` §Component inventory), so both
shared primitives are new. Both were already planned in SAD §5 (`src/ui/components/`).

| Component | Why no existing primitive fits | Registered in design-system |
|---|---|---|
| `Button`: Figma component set `7:15`, `variant=primary\|secondary` × `state=default\|focus\|disabled`, TEXT property `Label` | The inventory has no primitives at all. Every control on SCR-01 and SCR-02 is a button. It is a native `<button>`: primary = filled `--color-text` with a `--color-bg` label (Start, Resume, dialog Reset); secondary = 1px `--color-text` outline (Pause, Reset, Cancel); disabled = native `disabled`, drawn at 40% opacity; focus = 3px `--color-focus` outside ring. Padding `--space-2` × `--space-4`, label `--font-size-md` semibold, radius 8px. | pending (`implement`) |
| `ConfirmDialog`: Figma component `7:16` | There is no existing dialog or overlay primitive, and the canon forbids a browser `confirm()` (`docs/design-system.md` §Confirmations). Native `<dialog>` + `showModal()`: inert page, focus trap, Esc. Width 400px, padding `--space-4`, gap `--space-3`, title `--font-size-lg` semibold, body `--font-size-md`, actions right-aligned with gap `--space-2`, backdrop `--color-text` at 40%. | pending (`implement`) |

**Token gaps (raw values, not new tokens):** `tokens.css` has no radius or shadow tokens, so the
Figma components use raw values: radius 8px (Button) and 12px (ConfirmDialog), and a dialog shadow of
`0 8px 24px rgb(0 0 0 / 20%)`. The backdrop and disabled opacity are 40%. `implement` may hard-code
these or add `--radius-*` / `--shadow-*` tokens; the latter changes `tokens.css` and the Figma
variables together (`docs/design-system.md` §Token source).
