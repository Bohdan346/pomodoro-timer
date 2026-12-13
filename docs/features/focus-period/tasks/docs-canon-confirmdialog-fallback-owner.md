---
id: T24
title: "Say in the design canon that the calling screen, not ConfirmDialog, handles the opener-gone focus fallback"
layer: "docs"
deps: ["T19", "T23"]
blocks: []
acs: []
files_hint: ["docs/design-system.md"]
owner: "Богдан Желіба"
estimate: "XS"
context_budget: "S"
source: "_review/review-2026-12-12-r3.md R3-4"
status: "done"
step: "COMMIT"
---

# T24 — Say in the design canon that the calling screen, not ConfirmDialog, handles the opener-gone focus fallback

## Origin

Review follow-up: **R3-4** in [`_review/review-2026-12-12-r3.md`](../_review/review-2026-12-12-r3.md) (verdict **Fix now**). The canon's Confirmations rule reads as if the dialog sends focus to the primary control when the opener is gone. `ConfirmDialog` only calls `returnFocusRef.current?.focus()` (`ConfirmDialog.tsx:44-45`); the fallback lives in the screen (`FocusTimer.tsx:27-32, 56-57`). A second screen could silently lose focus.

## Acceptance criteria / rule

> `ConfirmDialog` returns focus only to `returnFocusRef`. If that control is gone, the calling screen must move focus to its primary control itself.

## Checklist

- [x] `ConfirmDialog` inventory row: state the caller owns the fallback
- [x] Confirmations rule: the same, pointing at `focusWasLost` in `FocusTimer.tsx`

## Definition of Done

- [x] `docs/design-system.md` ConfirmDialog row and Confirmations rule say the caller must move focus itself when the opener is gone (see `focusWasLost` in `FocusTimer.tsx`).
- [x] `npm run lint` clean; `npm test` green
