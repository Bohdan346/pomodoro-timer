---
status: draft            # draft | approved
feature_size: "S"
updated_at: "2026-12-12"
---

# UX flows — focus-period

> User flows for every UI-touching §4 user story, produced by `ux-flows` (after `clarify`, before
> `design`) and read by `design` (evidence for the target-surface + UI-architecture decisions),
> `sequences` (UI-driven flows align on SCR ids), `screens` (details every inventory row) and
> `plan-tests` (the e2e-through-UI paths). **Always markdown + mermaid `flowchart`**, whatever the
> design tool — this artifact is flow-altitude, not visual design.

## Platform decisions

- **Posture:** desktop-first. `docs/design-system.md` does not exist yet, so this follows spec §6 (latest desktop Chrome) and was confirmed by the Owner in this session. The main scenario is an Owner who works in other windows and tabs, or puts the laptop to sleep, and then comes back to the timer tab (US-04).
- **One page, no navigation:** the whole feature lives on one screen (SCR-01). Every state (idle, running, paused, finished) is a state of that screen, not a separate page.
- **Reset confirmation is an in-page question (SCR-02), not a browser window** (AC-04). The page behind it stays live. When the question closes, keyboard focus returns to Reset after a decline, and goes to Start (the primary control) after a confirm.
- **Keyboard:** every control is an ordinary button reached with Tab and Enter. Unavailable controls are skipped by Tab. There are no shortcuts (§3).
- **No persistence:** opening or reloading the page always lands on SCR-01 idle at 25:00 (§3). There is no "leave this page?" warning.
- **Tab title unchanged** in this slice (§3, `period-end-cue` owns it).
- **Design input (not decided here):** every Owner action (Start, Pause, Reset) and every screen refresh first checks whether the end time has passed. The flows below depend on that check (the "End time already passed?" decisions). How to implement it is `design`'s call (ADR-0002 already pins the pure-core time rule).

## Screen inventory

| ID | Screen | Purpose | Entry | Exit |
|---|---|---|---|---|
| SCR-01 | Focus timer | The app's only page: shows the focus period's remaining time, its state as text, and the controls for that state (idle: Start · running: Pause, Reset · paused: Resume, Reset · finished: Start unavailable, Reset) | Opening or reloading the app (always idle at 25:00); returning to the tab from another window or after sleep; SCR-02 closing | SCR-02 when Reset needs a confirmation; otherwise the Owner never leaves it (switching tabs or closing it is outside the app) |
| SCR-02 | Reset confirmation | An in-page question over SCR-01 asking the Owner to confirm resetting a focus period that is under way | Reset pressed on SCR-01 while running or paused, end time not yet passed | Back to SCR-01: idle at 25:00 on confirm; unchanged (or finished, if the end time passed meanwhile) on Cancel, Esc or a click outside. Keyboard focus returns to Reset after a decline, and goes to Start (the primary control) after a confirm |

## Flows

> Out of scope: none. All five §4 user stories touch the UI, so each has a flow below.
> Rounded nodes `([…])` are things outside the app (the Owner's other windows, sleep, a second tab); square nodes are SCR screens.

### Flow: US-01 — Start a focus period

```mermaid
flowchart TD
    O(["Owner opens or reloads the app"]) --> A["SCR-01 Focus timer — idle at 25:00, Start"]
    A -->|"presses Start"| B["SCR-01 Focus timer — running: 25:00 right after start, Pause + Reset"]
    B -->|"each second while visible: 24:59 … 00:01, rounded up, none skipped or repeated"| B
    B -->|"presses Pause"| D{"Less than 500 ms since Start?"}
    D -->|"yes: the second click of a double-click, ignored"| B
    D -->|"no"| P["SCR-01 Focus timer — paused, see Flow US-02"]
    B -->|"remaining time reaches zero"| F["SCR-01 Focus timer — finished at 00:00, see Flow US-05"]
    T(["Owner opens the app in a second tab or on another device"]) --> A2["SCR-01 Focus timer in the second tab — its own idle period at 25:00"]
    A2 -.-x|"cannot see, pause or reset"| B
```

The Owner opens or reloads the app and lands on the timer, idle at 25:00 with only Start. Pressing Start makes it run: it shows 25:00 straight away, then counts down one second at a time to 00:01, rounding up, with no value skipped or repeated while the tab is visible. The controls become Pause and Reset. Branch: a Pause press within 500 ms of Start (a double-click on Start) is ignored and the period keeps running. A later Pause goes to the paused state (Flow US-02). When the time runs out, the period goes to finished (Flow US-05). Branch: opening the app in a second tab or on another device shows its own idle timer at 25:00, which has no way to see or control the running one.

### Flow: US-02 — Pause and resume

```mermaid
flowchart TD
    B["SCR-01 Focus timer — running, e.g. 12:34 left, Pause + Reset"] -->|"presses Pause"| E{"End time already passed?"}
    E -->|"no"| P["SCR-01 Focus timer — paused at 12:34, Resume + Reset"]
    E -->|"yes: screen had not refreshed yet"| F["SCR-01 Focus timer — finished at 00:00, see Flow US-05"]
    P -->|"any length of time passes"| P
    P -->|"presses Resume"| R["SCR-01 Focus timer — running again from the exact remaining time kept at pause"]
    R -->|"first change may come in under a second, then 12:33, 12:32 …"| B
    P -->|"presses Reset"| Q["SCR-02 Reset confirmation, see Flow US-03"]
```

The Owner pauses a running focus period (12:34 left, say). Before pausing, the app checks whether the end time has already passed. Normally it has not, so the timer shows "paused" at 12:34 with Resume and Reset, and it stays at 12:34 however long the pause lasts. Pressing Resume makes it run again from the exact remaining time it kept, not the rounded 12:34, so the first change can come in under a second, and the countdown then carries on as normal. Branch: if the end time had already passed but the screen had not caught up (for example, the tab was hidden), Pause shows the period as finished instead of paused (Flow US-05). Branch: pressing Reset while paused opens the confirmation (Flow US-03).

### Flow: US-03 — Reset a focus period

```mermaid
flowchart TD
    S["SCR-01 Focus timer — running or paused, even paused at 25:00"] -->|"presses Reset"| E{"End time already passed?"}
    E -->|"yes: screen had not refreshed yet"| F["SCR-01 Focus timer — finished, no question asked, see Flow US-05"]
    E -->|"no"| Q["SCR-02 Reset confirmation — over SCR-01, a running countdown keeps going behind it"]
    Q -->|"confirms"| I["SCR-01 Focus timer — idle at 25:00, Start"]
    Q -->|"Cancel, Esc or click outside"| U["SCR-01 Focus timer — unchanged: still running or still paused, focus on Reset"]
    Q -->|"end time passes while the question is open"| QF["SCR-02 Reset confirmation — still open, focus stays in it; SCR-01 behind shows 00:00 and Focus finished"]
    QF -->|"confirms"| I
    QF -->|"Cancel, Esc or click outside"| F2["SCR-01 Focus timer — finished, focus on Reset"]
```

The Owner presses Reset on a running or paused focus period, however little time has passed (even one paused at 25:00). The app first checks whether the end time has passed. Normally it has not, so the confirmation question opens on top of the timer. It is part of the page, and a running countdown keeps ticking behind it. Confirming makes the timer idle at 25:00. Declining (Cancel, Esc or a click outside the question) closes it with nothing changed: a running period kept counting, a paused one kept its time, and keyboard focus goes back to Reset. Branch: if the end time passes while the question is open, the question stays open with keyboard focus still in it, and the timer behind it switches to 00:00 and "Focus finished". Confirming then makes the timer idle at 25:00, while declining closes the question onto the finished state with focus on Reset. Branch: if the end time had already passed when Reset was pressed but the screen had not caught up, no question is asked and the timer shows finished (Flow US-05). A second Reset then makes it idle.

### Flow: US-04 — Trust the timer after being away

```mermaid
flowchart TD
    B["SCR-01 Focus timer — running"] --> AW(["Owner leaves: works in another window or tab, or the computer sleeps"])
    AW --> RT(["Owner returns: tab visible, window focused, or next screen update, whichever comes first"])
    RT --> E{"End time passed while away?"}
    E -->|"no, e.g. 20:00 left and 7 min away"| B2["SCR-01 Focus timer — running, true remaining time within 1 s of returning, e.g. 13:00"]
    E -->|"yes, e.g. 15:00 left and 30 min asleep"| F["SCR-01 Focus timer — finished within 1 s of returning, see Flow US-05"]
    B -->|"system clock jumps backwards"| CB["SCR-01 Focus timer — running, carries on from the value last shown, never above 25:00"]
    B -->|"system clock jumps forward, end time not reached"| B3["SCR-01 Focus timer — running, less time left, never below 00:00"]
    B -->|"system clock jumps forward past the end time"| F
```

While a focus period runs, the Owner goes off to work in another window or tab, or the computer sleeps. When they come back, the timer catches up within 1 second, at whichever comes first: the tab becoming visible, the window getting focus, or the next screen update. If the end time has not passed, it shows the true remaining time: 20:00 left and 7 minutes away shows 13:00, give or take a second. If the end time passed while they were away (15:00 left and 30 minutes asleep, say), it shows the period as finished (Flow US-05), because time asleep counts as elapsed. Branches for system clock jumps while running: a backward jump never adds time, so the countdown carries on from the value last shown and never goes above 25:00. A forward jump that doesn't reach the end time just leaves less time, never below 00:00. A forward jump past the end time finishes the period. While the tab is hidden nothing is shown in this slice, but the state still becomes finished at the first update after the end time (§6, the hidden-tab row).

### Flow: US-05 — Know the period has finished

```mermaid
flowchart TD
    B["SCR-01 Focus timer — running"] -->|"remaining time reaches zero"| F["SCR-01 Focus timer — finished: 00:00, Focus finished — press Reset to start a new focus period, Start unavailable, no Pause, focus on Reset"]
    B -->|"presses Pause after the end time passed, screen not refreshed yet"| F
    B -->|"presses Reset after the end time passed, screen not refreshed yet: no question asked"| F
    F -->|"looks for Start: greyed out, announced as unavailable, skipped by Tab"| F
    F -->|"presses Reset: no confirmation"| I["SCR-01 Focus timer — idle at 25:00, Start"]
```

A running focus period becomes finished as soon as its remaining time reaches zero. The timer shows 00:00 and "Focus finished — press Reset to start a new focus period.", Start is greyed out (unavailable), Pause is gone, and keyboard focus moves to Reset. Two branches reach the same finished state: pressing Pause, or pressing Reset, after the end time has already passed but before the screen caught up (for example, the tab was hidden). The period never shows as paused at 00:00, and Reset asks no question here. Branch: if the Owner looks for a way to start again, Start is visibly unavailable, skipped by Tab and announced as unavailable, and the message tells them to reset first. Pressing Reset on a finished period makes it idle at 25:00 straight away, with no confirmation.

## AC coverage

| AC | Shown by | Notes |
|---|---|---|
| AC-01 | Flow US-01 → `presses Start` → running node + the each-second self-loop | Controls change from Start to Pause + Reset |
| AC-02 | Flow US-02 → paused node + `any length of time passes` self-loop → `presses Resume` | Exact remaining time kept, not the rounded value |
| AC-03 | Flow US-03 → `End time already passed?` → no → SCR-02 → `confirms` → idle at 25:00 | Applies to running and paused, even paused at 25:00 |
| AC-04 | Flow US-03 → SCR-02 → `Cancel, Esc or click outside` → unchanged, focus on Reset | Countdown keeps running behind SCR-02; SCR-02 is in-page |
| AC-05 | Flow US-03 → `end time passes while the question is open` → SCR-02 still open → confirms (idle) / declines (finished, focus on Reset) | Focus stays inside SCR-02 while it is open |
| AC-06 | Flow US-05 → `remaining time reaches zero` → finished node → `presses Reset: no confirmation` → idle at 25:00 | Message text, Start unavailable, no Pause, focus on Reset |
| AC-07 | Flow US-05 → finished node → `looks for Start` self-loop | Start greyed out, announced unavailable, skipped by Tab; the message points to Reset |
| AC-08 | Flow US-05 → `presses Pause after the end time passed` → finished | Also drawn in Flow US-02 (`End time already passed?` → yes) |
| AC-09 | Flow US-01 → running node ("25:00 right after start") + self-loop ("… 00:01, rounded up") | 00:00 only appears on the finished node (Flow US-05) |
| AC-10 | Flow US-04 → `system clock jumps backwards` / `forward, end time not reached` / `forward past the end time` | The forward-but-not-past-end branch is derived from the CONTEXT.md invariant (remaining time always between 00:00 and 25:00), not spelled out in AC-10 |
| AC-11 | Flow US-04 → Owner leaves → returns → `End time passed while away?` → no → true remaining time within 1 s | Example: 20:00 left, 7 min away → 13:00 ±1 s |
| AC-12 | Flow US-04 → `End time passed while away?` → yes → finished within 1 s of returning | Return = first of tab visible, window focus, next update; real sleep checked by hand at ship (spec §8) |
| AC-13 | Flow US-01 → second-tab branch (`cannot see, pause or reset`) | Tab isolation; same SCR-01 in another tab |
| AC-14 | Flow US-01 → `Less than 500 ms since Start?` → yes: ignored | Double-click on Start |
| AC-15 | Flow US-05 → `presses Reset after the end time passed … no question asked` → finished → second Reset → idle | Also drawn in Flow US-03 (`End time already passed?` → yes) |
