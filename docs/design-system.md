---
status: Living
tool: figma              # figma | pencil | code — the single committed source of the design-tool choice (never sdd.local.md: that file is per-developer + gitignored)
figma_file: "https://www.figma.com/design/mvO2YgHTQFs2wTAu9a7K0W"  # tool: figma → the Figma file URL/key the canon lives in; else ""
pen_file: ""             # tool: pencil → the .pen library path (e.g. docs/design/library.pen); else ""
updated_at: "2026-12-12"
---

# Design system — pomodoro-timer

> The project's **design canon**, produced once per repo by `design-system` and read by
> `ux-flows` / `screens` / `implement` / `review`. Committed — the tool choice and the inventory
> are team-wide, not per-developer. `architecture-map.md` §Frontend / UI foundation stays the
> inventory of the **code**; this file is the **design-side** canon (tool, posture, tokens,
> component inventory, cross-screen conventions). Refresh via `/sdd:design-system` when the
> foundation changes.

## Platform posture

- **Posture:** desktop-first — spec §6 targets the latest desktop Chrome, and the main scenario is
  an Owner switching between windows and tabs on a laptop (focus-period ux-flows.md, US-04).
- **Breakpoints / device classes:** - (no fixed breakpoints yet; the single page must stay usable
  when the browser window is narrowed, but no mobile layout is designed)

## Design tool

- **Tool:** figma — the Owner's choice; screens are drawn in one Figma file. When the Figma MCP is
  not connected in a session, `screens` falls back to inline markdown wireframes in `screens.md`
  and marks them for redrawing in Figma.
- **Library location:** the Figma file in `figma_file` (frontmatter), page `Foundations`. Nodes
  are referenced by node id (`?node-id=1-20` style in the file URL). The foundations specimen
  (colors, spacing, type scale) is frame `Foundations`, node `1:20`.

## Token source

Figma variables mirror `src/ui/tokens.css` one-to-one in three collections: `Color` (mode
`Light`), `Spacing` and `Typography` (mode `Value`). Each variable's WEB code syntax is the CSS
name, e.g. `color/focus` → `var(--color-focus)`. There is no dark mode in code yet, so there is
none in Figma. Change a token in the CSS file first, then update the Figma variable.

- **Colors:** code — `src/ui/tokens.css:3-6` (`--color-bg`, `--color-text`, `--color-focus`,
  `--color-break`). Figma variables mirror these names; the CSS file wins on conflict.
- **Spacing / sizing:** code — `src/ui/tokens.css:8-12` (`--space-1` … `--space-5`, 4–32px).
- **Typography:** code — `src/ui/tokens.css:14-19` (`--font-family`, `--font-size-sm` …
  `--font-size-xl`, `--font-size-timer`). Figma stores px values (1rem = 16px) and draws with
  Inter as a stand-in for the `system-ui` stack.

## Component inventory

Shared primitives live in `src/ui/components/`. Each row cites the code (`file:line`) and the
Figma node; `implement` adds a row when it creates a new primitive.

| Component | Source (`file:line` / node / URL) | States it supports | Notes |
|---|---|---|---|
| `Button` | `src/ui/components/Button.tsx:9` · Figma component set `7:15` | `variant=primary\|secondary` × default / focus (3px `--color-focus` ring) / disabled (native `disabled`, 40% opacity) | Native `<button>`, `type="button"` by default; forwards `ref` and every button prop. Radius 8px is a raw value (no radius token yet). Registered by focus-period T5 |
| `ConfirmDialog` | `src/ui/components/ConfirmDialog.tsx:22` · Figma component `7:16` | closed / open (modal); declines via Cancel, Esc (`cancel` event) or backdrop click; confirms via the primary button | Native `<dialog>` + `showModal()`: inert page, focus trap, Esc. Initial focus on Cancel; on close focus moves to `returnFocusRef` and nothing else: if that control is gone, the calling screen must move focus itself (see `focusWasLost` in `src/ui/FocusTimer.tsx`). Copy comes from the caller. Width 400px, radius 12px and shadow `0 8px 24px rgb(0 0 0 / 20%)` are raw values. jsdom needs the stub in `src/test/setup.ts`. Registered by focus-period T6 |

## Interaction & writing conventions

- **Errors:** inline, on the page, next to what they concern. There is no server, so there are no
  network errors and no toasts.
- **Empty states:** none: the app always opens on a ready state (focus-period: idle at 25:00).
- **Loading:** none: everything is local and instant, so there are no spinners or skeletons.
- **Validation:** on submit, with the message shown inline under the field (for future settings forms).
- **Confirmations:** an in-page dialog over the current screen, never a browser `confirm()`. Esc
  or a click outside cancels it, and keyboard focus returns to the control that opened it
  (focus-period SCR-02). If that control is gone after the dialog closes (for example a confirmed
  reset removes the page's Reset), focus goes to the screen's primary control instead. The calling
  screen does this, not `ConfirmDialog`: the dialog only focuses `returnFocusRef`, so a screen that
  uses it must detect lost focus and move it (see `focusWasLost` in `src/ui/FocusTimer.tsx`).
- **Focus after a transition:** when a state change removes the control that has keyboard focus,
  focus moves to the screen's primary control (focus-period: Start / Pause / Resume), never to the
  page, unless the new state names its own focus target (focus-period: finished → Reset, because
  Start is disabled there). Focus never moves on first render.
- **Microcopy tone:** short, calm and plain: state the fact ("Paused", "Focus period finished")
  with no exclamation marks and no blame.
