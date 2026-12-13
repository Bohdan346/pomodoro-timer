---
status: Draft
owner: "Богдан Желіба"
reviewers: ["Owner"]
updated_at: "2026-12-12"
feature_size: "S"
target_surfaces: [web-frontend]  # filled in §4 — subset of: backend-service | web-frontend | mobile-app | desktop-app | cli | worker | library-sdk. Read (never re-derived) by api/sequences/tasks/plan-tests/review → _shared/surfaces.md
---

# Software Architecture Document — focus-period

<!-- 12 Arc42 sections. Empty section → <!-- N/A: <one-line reason> -->. -->
<!-- C4 Context (L1) lives inline in §3. C4 Container (L2) lives inline in §5. -->
<!-- Numbers in §10 come VERBATIM from spec.md §6 NFR — no inventing, no rounding. -->

## 1. Introduction and goals

**Intent.** This feature builds the first part of the Pomodoro timer: one 25-minute focus period that the Owner can start, pause, resume and reset in a browser tab. Its remaining time always matches real wall-clock time, and it ends in one stable finished state. `focus-break-cycle`, `period-end-cue` and `custom-durations` (roadmap steps 3–5) build on that finished state without reworking it. Everything runs in the browser: nothing about a focus period is stored, and nothing leaves the tab (spec §2, §6.1).

**Top-3 quality goals (1-liners; full scenarios in §10):**

1. **Wall-clock correctness.** The remaining time and the state never contradict the real time left: with the tab visible or hidden, after the computer sleeps, and after clock jumps (spec §6: ±1 s, correct within 1 s of return, finished ≤ 1 s visible / ≤ 60 s hidden).
2. **Responsive controls.** A visible change appears ≤ 100 ms after the Owner presses Start, Pause or Reset (spec §6).
3. **Keyboard use and readable state.** 100% of available controls work with Tab and Enter, and the state is shown as text, not only by colour (spec §6).

**Stakeholders.**

| Role | Interest | Sign-off owner? |
|---|---|---|
| Owner | Runs focus periods in daily work and relies on the remaining time shown | No |
| Owner (as architect, solo project) | SAD approval | Yes |

<!-- Decision overrides (¶4) — populated by the critic resolution loop, empty otherwise. -->

- Decision override: §7 keeps both the `N/A` marker and a one-paragraph justification — rationale: the design template prescribes exactly this form for XS/S features that reuse the existing deployment unit, and the marker is the machine-readable "no infra change" signal for later stages.

## 2. Constraints

**Technical.**
- TypeScript 6.0 (strict), React 19.3, Vite 8.4 (from `package.json`; ADR-0001 in `docs/adr/`).
- Tests: Vitest 5.1 + jsdom 31 + React Testing Library 16 for unit and component tests; Playwright 1.65 for end-to-end tests, Chromium only (spec §6, browsers row).
- No backend and no server-side datastore: static files in `dist/` served by GitHub Pages under `base: /pomodoro-timer/` (repo ADR-0003, ADR-0004).
- Architecture convention: a pure core with a thin React UI (repo ADR-0002). `src/core/` has no React, no DOM and no clock access. The ESLint `no-restricted-imports` rule in `eslint.config.js` enforces only the import boundary (no React, `src/ui` or `src/storage` imports). "No DOM and no `Date.now()` in core" is a convention checked in review (`CLAUDE.md` §Module boundaries). Core functions take `now` (ms since epoch) as an argument. A running period stores `endsAt`, and remaining time is `endsAt - now`. Ticks are never counted (`CLAUDE.md` §Time).
- **No storage in this slice.** Timer state lives only in the open tab and is lost on reload (spec §3). The focus length is a fixed 25 minutes (1 500 000 ms), defined as a constant in `src/ui/`. `src/storage/settings.ts` is not read or written. Core takes the length as a parameter (`lengthMs`), so `custom-durations` can later supply it from settings without changing core.

**Organisational.**
- Effort: a solo, part-time learning project. The Owner plays every role.
- Deadline: none fixed. The only ordering constraint is that this feature completes 6 of 6 backbone stages and merges to `main` before `focus-break-cycle` starts (spec §7, first KPI).
- Team: one person (the Owner), assisted by Claude Code.

**Conventions.**
- `CLAUDE.md` and `docs/architecture-map.md` §Conventions are the convention files.
- Expected situations are values, not exceptions: core returns states, and only programmer errors throw (`CLAUDE.md` §Errors).
- Tests sit next to their source as `*.test.ts` / `*.test.tsx`. Core tests pass fixed `now` values, and component tests use `vi.useFakeTimers()`. Each user-visible flow gets one Playwright check in `e2e/`.
- Styling uses CSS Modules with tokens from `src/ui/tokens.css`. Shared components go in `src/ui/components/` and are registered in `docs/design-system.md` (component inventory).

**Regulatory / external.**
- None. The data classification is public, no personal data is touched, and there are no accounts. The security review is N/A (spec §6.1).

## 3. Context and scope

The Owner times focused work in one browser tab of the Pomodoro web app. This feature puts the first real screen into that app: a single focus period that runs against the browser's wall clock. The system boundary is the browser tab. Nothing crosses it except the static files GitHub Pages serves once on load. Each tab holds its own focus period, and no other tab or device can see or control it (spec AC-13, §6.1).

<!-- brownfield: scaffolded skeleton only — src/core/index.ts (placeholder), src/storage/settings.ts (unused by this slice), src/ui/App.tsx (placeholder shell, replaced by the timer screen); architecture-map.md is in greenfield-bootstrap mode (reflects 4abe957, pre-scaffold), source read directly for this design -->

**External systems (in / out):**

| Actor or system | Type | Interaction |
|---|---|---|
| Owner | Person | Starts, pauses, resumes and resets the focus period with the mouse or keyboard, and reads the remaining time and state |
| Browser runtime (latest desktop Chrome) | System (external) | Supplies wall-clock time (`Date.now()`), timers (throttled to about one run per minute in a hidden tab), and page-visibility and window-focus events |
| Operating system clock | System (external) | The source of wall-clock time. It can jump backwards or forwards (a manual change or a time sync), and sleep stops the page while time keeps passing |
| GitHub Pages | System (external) | Serves the built static files once per load. It is not contacted while a focus period runs |

**External: none at runtime beyond the browser itself.** There is no network traffic, no storage and no cross-tab channel in this slice. This is deliberate: it is what makes AC-13 (tab isolation) hold.

**C4 Context (L1):**

```mermaid
C4Context
    title focus-period - System Context

    Person(owner, "Owner", "Times focused work in one browser tab")
    System(app, "Pomodoro web app", "Static React app: one focus period per tab, state never leaves the tab")
    System_Ext(browser, "Browser runtime", "Latest desktop Chrome: wall clock, timers, visibility and focus events")
    System_Ext(osclock, "Operating system clock", "Wall-clock source: can jump, keeps running while the computer sleeps")
    System_Ext(pages, "GitHub Pages", "Static file hosting")

    Rel(owner, app, "Starts, pauses, resumes, resets and reads the focus period", "mouse and keyboard")
    Rel(app, browser, "Reads the current time, schedules updates, listens for visibility and focus")
    Rel(browser, osclock, "Reads wall-clock time")
    Rel(pages, app, "Serves the built files once per load", "HTTPS")
```

## 4. Solution strategy

**Top strategic choices (the seeds for ADRs):**

1. **One surface: `web-frontend`, a client-only single-page app with no router.** The whole feature is one page (SCR-01) with an in-page question over it (SCR-02) (`ux-flows.md` §Platform decisions). There is no server, so server-side rendering is not an option (repo ADR-0001, ADR-0003, ADR-0004), and no route needs a URL, so no router is added. This serves quality goals 2 and 3, because every state change is a local re-render with no network in the path. *Inline, no ADR: the alternatives are already excluded by the repo ADRs.*
2. **A settle-first reducer in the pure core** → [ADR-0001](adr/0001-model-the-focus-period-as-a-settle-first-reducer.md). `src/core/` exposes one pure `focusPeriodReducer(state, action)`. Every action (start, pause, resume, tick and the reset actions) carries `now`, and the reducer first *settles*: a running period whose `endsAt` has passed becomes finished. Only then does it apply the action. The invariant "a focus period whose end time has passed is always finished" (CONTEXT.md) is therefore enforced in one place that the UI cannot bypass. This makes AC-08 and AC-15 core rules rather than UI discipline (quality goal 1). The stale-screen rule covers only `pause` and `resetPressed`: if their own settle step just finished the period, the action is not applied, so the Owner first sees "Focus finished" (AC-08, AC-15). Both answers to the reset question are exceptions, because the Owner already sees the finished state behind it. `resetConfirmed` ends idle, and `resetDeclined` closes the question and shows the settled state, which is finished if the end time passed meanwhile (AC-05).
3. **Wall-clock time, re-anchored on a backward jump.** Core only ever sees `Date.now()` values passed in by the UI (`CLAUDE.md` §Time). A running period keeps `endsAt` and `lastNow`, the latest `now` it has seen. If an action arrives with `now < lastNow`, the clock went backwards: core shifts every time field of the running state (`endsAt` and `startedAt`, used by the 500 ms Pause guard) by the same amount, so the remaining time stays at the value last shown and then counts on (AC-10). Forward jumps and sleep need no special case. `Date.now()` moves ahead, so the period has less time left or finishes, and time asleep counts as elapsed (AC-12). Remaining time is always clamped to `[0, lengthMs]`. A monotonic clock (`performance.now()`) was rejected because it ignores forward jumps, which AC-10 requires to finish the period, and its behaviour during sleep differs between operating systems. *Inline, no ADR (blast radius 1 of 3: internal core arithmetic). Recorded in ADR-0001's consequences.*
4. **Updates scheduled for the next displayed-second boundary** → [ADR-0002](adr/0002-schedule-each-update-for-the-next-second-boundary.md). After each update, the UI sets one `setTimeout` for the moment the displayed (rounded-up) second will change, and it re-reads `Date.now()` every time. It also dispatches an immediate tick when the tab becomes visible (`visibilitychange`) or the window gains focus (`focus`). This makes every value from 25:00 to 00:01 appear exactly once while visible (AC-01), recognises finished within milliseconds while visible (≤ 1 s), and catches up within 1 s of the Owner returning (AC-11, AC-12). While the tab is hidden, Chrome throttles the timeout to about one run a minute, so the state becomes finished at the first update after the end time (≤ 60 s, spec §6).
5. **State hosted in a `useReducer` inside one `useFocusPeriod` hook.** `src/ui/useFocusPeriod.ts` holds `useReducer(focusPeriodReducer)`, owns `Date.now()`, the boundary timeout and the visibility/focus listeners, and returns a ready-to-render view plus action callbacks. It is plain React with no new concepts, and it is testable with React Testing Library and `vi.useFakeTimers()` (`CLAUDE.md` §Tests). The hook is called once, in the screen component. If `period-end-cue` (roadmap step 4) needs the state elsewhere, the hook moves up to `App` or behind a React context. *Inline, no ADR (blast radius 1 of 3: UI only, about 1–2 days to swap for an external store).*

Each tactical decision in later sections should trace to one of these seeds. Tactical decisions that *contradict* a strategic choice are red flags — surface them in §11.

## 5. Building block view

The feature follows the repo's pure core with a thin UI (repo ADR-0002) and adds no new module. `src/core/` gains the focus-period rules as a pure reducer (ADR-0001). `src/ui/` gains the clock hook (ADR-0002), the timer screen (SCR-01) and two shared components, including the reset question (SCR-02). `src/storage/` is not touched (SAD §2). Dependencies keep pointing one way, `ui → core`, which the existing ESLint boundary rule enforces.

**Internal decomposition:**

```
src/
├── core/
│   ├── focusPeriod.ts          FocusPeriod state union (idle | running | paused | finished),
│   │                           actions (each carries `now`), focusPeriodReducer (settle-first,
│   │                           backward-jump re-anchoring, 500 ms Pause guard, reset question),
│   │                           view selector: displayed seconds (rounded up) + available controls
│   ├── focusPeriod.test.ts     table tests with fixed `now` values
│   └── index.ts                re-exports the public core API
├── ui/
│   ├── useFocusPeriod.ts       useReducer(focusPeriodReducer) + Date.now() + boundary timeout
│   │                           + visibilitychange / focus listeners; returns view + actions
│   ├── useFocusPeriod.test.tsx fake-timer tests (boundary schedule, hidden-tab rate, resync)
│   ├── FocusTimer.tsx          SCR-01: remaining time (mm:ss), state text, controls,
│   │                           keyboard focus moves (Reset on finish / decline,
│   │                           else the primary control when the focused one is gone)
│   ├── FocusTimer.module.css
│   ├── FocusTimer.test.tsx
│   ├── App.tsx                 renders <FocusTimer lengthMs={FOCUS_LENGTH_MS} />, replacing the placeholder
│   └── components/
│       ├── Button.tsx (+ .module.css)         shared button; "unavailable" = native `disabled`
│       └── ConfirmDialog.tsx (+ .module.css, .test.tsx)   SCR-02: in-page modal question
e2e/
└── focus-period.spec.ts        one Playwright check per user-visible flow (US-01 … US-05)
```

**Building-block decisions (inline, each blast radius ≤ 1 of 3):**

- **The reset question is core state.** The core state carries a `resetQuestionOpen` flag, which SCR-02 renders. `resetPressed` settles first. A period that is still running or paused opens the question. A period that was already finished goes straight to idle (AC-06). A period that only just became finished in this settle step shows as finished, and no question is asked (AC-15). `resetConfirmed` always ends idle at the full length, even if the period finished behind the open question (AC-03, AC-05). `resetDeclined` closes the question and changes nothing else (AC-04). A period that finishes while the question is open keeps the question open (AC-05). All four reset ACs are therefore core table tests with fixed `now` values (ADR-0001).
- **The double-click guard is a core rule.** A running state remembers `startedAt`, and a `pause` with `now - startedAt < 500` is ignored (AC-14). Re-anchoring after a backward clock jump shifts `startedAt` together with `endsAt` (SAD §4, choice 3), so the guard always covers exactly 500 ms of real time after Start and never blocks Pause after a jump. The guard applies only after Start, not after Resume, because AC-14 names Start.
- **SCR-02 is a native `<dialog>` opened with `showModal()`.** `src/ui/components/ConfirmDialog.tsx` wraps it. The browser makes the page behind it inert, keeps keyboard focus inside the question, handles Esc (the `cancel` event) and announces it as a modal dialog. The component adds two things: a click on the backdrop (`event.target === dialog`) counts as declining, and when the question closes, focus is moved explicitly back to the opener, Reset (`returnFocusRef`, AC-04). After a confirm the period is idle and Reset is no longer rendered, so the screen (`FocusTimer`), not the dialog, moves focus to Start, the primary control (AC-03, AC-05). jsdom 31 does not implement `showModal()` or `close()`, so `src/test/setup.ts` gets a minimal stub that toggles the `open` attribute. The inert background and the focus trap are verified only by the Playwright test in real Chromium (§11).
- **"Unavailable" is the native `disabled` attribute.** The shared `src/ui/components/Button.tsx` renders a real `<button>`. `disabled` makes it greyed out, announced as unavailable and skipped by Tab, which is exactly the spec's definition (spec §5 controls table). Pause is not rendered at all in the finished state. Button and ConfirmDialog are registered in `docs/design-system.md` (component inventory) when `implement` creates them.
- **Flat files in `src/ui/`**, with no feature folder, following the convention "a new screen or UI component goes in `src/ui/`" (`architecture-map.md` §Where things live).

**C4 Container (L2):**

```mermaid
C4Container
    title focus-period - Containers

    Person(owner, "Owner", "Times focused work in one browser tab")

    Container_Boundary(app, "Pomodoro web app") {
        Container(ui, "Focus timer UI", "React 19, CSS Modules", "web-frontend: SCR-01 timer screen, SCR-02 reset question, useFocusPeriod clock hook")
        Container(core, "Timer core", "TypeScript, pure functions", "focusPeriodReducer: settle-first rules, remaining time from endsAt and now")
        ContainerDb(settings, "Settings store", "localStorage, src/storage", "Not used by this slice: focus length fixed at 25 min")
    }

    System_Ext(browser, "Browser runtime", "Latest desktop Chrome: wall clock, timers, visibility and focus events")

    Rel(owner, ui, "Presses Start, Pause, Resume, Reset and reads the time left", "mouse and keyboard")
    Rel(ui, core, "Dispatches actions carrying now, reads the derived view", "function calls")
    Rel(ui, browser, "Reads Date.now, schedules the boundary timeout, listens for visibility and focus")
```

## 6. Runtime view

Participants are the §5 containers: **Focus timer UI** (the `useFocusPeriod` hook plus SCR-01/SCR-02), **Timer core** (`focusPeriodReducer`) and the **Browser runtime**. Messages are semantic. Design seeds the two primary flows here, and the `sequences` stage then covers every spec §5 AC.

**Critical flow 1: run a focus period to finished (US-01, US-04, US-05)**

```mermaid
sequenceDiagram
    actor Owner
    participant UI as Focus timer UI
    participant Core as Timer core
    participant Browser as Browser runtime
    Owner->>UI: presses Start
    UI->>Browser: reads the current time
    UI->>Core: start, with now
    Core-->>UI: running, endsAt is now plus 25 min, shows 25:00
    UI-->>Owner: shows 25:00 with Pause and Reset
    UI->>Browser: sets one timeout for the next displayed-second boundary
    loop every second while the tab is visible
        Browser-->>UI: timeout fires
        UI->>Core: tick, with now
        Core-->>UI: still running, seconds rounded up
        UI-->>Owner: shows the next value, 24:59 down to 00:01
    end
    alt tab hidden, computer asleep or clock jumped
        Browser-->>UI: throttled timeout, tab visible again, or window focused
        UI->>Core: tick, with now
        Core-->>UI: settles to the true time left, re-anchored if the clock went back, or finished
    end
    Browser-->>UI: timeout at the end time
    UI->>Core: tick, with now
    Core-->>UI: settles to finished
    UI-->>Owner: shows 00:00 and Focus finished, Start unavailable, focus on Reset
```

**Critical flow 2: act on a stale screen, and the reset question (US-02, US-03, US-05)**

```mermaid
sequenceDiagram
    actor Owner
    participant UI as Focus timer UI
    participant Core as Timer core
    alt end time already passed, screen not refreshed yet
        Owner->>UI: presses Pause or Reset
        UI->>Core: pause or resetPressed, with now
        Core-->>UI: settles to finished, the action is not applied
        UI-->>Owner: shows Focus finished, no question, focus on Reset
    else period still running or paused
        Owner->>UI: presses Reset
        UI->>Core: resetPressed, with now
        Core-->>UI: reset question open
        UI-->>Owner: opens the question over the timer, countdown keeps going behind it
        alt Owner confirms
            Owner->>UI: confirms
            UI->>Core: resetConfirmed, with now
            Core-->>UI: idle at 25:00, even if it finished behind the question
            UI-->>Owner: shows 25:00 with Start
        else Owner declines with Cancel, Esc or a click outside
            Owner->>UI: declines
            UI->>Core: resetDeclined, with now
            Core-->>UI: question closed, period unchanged or finished
            UI-->>Owner: closes the question, focus on Reset
        end
    end
```

### Flow US-01 — Start a focus period

Covers AC-01, AC-09, AC-14 and AC-13 (as a note). UI path: SCR-01 idle → SCR-01 running (`ux-flows.md` Flow US-01).

```mermaid
sequenceDiagram
    autonumber
    actor O as <user>
    participant U as <ui>
    participant S as <service>
    participant B as <external-system>

    Note over O,S: Precondition: the focus period is idle at 25:00 on SCR-01, only Start is shown
    O->>U: presses Start
    U->>B: read the current time
    B-->>U: now
    U->>S: start, with now and the focus length
    S->>S: settle, then set the end time, the start time and the last seen time
    Note over U,S: holds the running state in tab memory only, nothing is persisted
    S-->>U: running, rounded-up seconds give 25:00, controls Pause and Reset
    U-->>O: shows 25:00, Running, Pause and Reset
    opt Pause pressed within 500 ms of Start (a double-click on Start)
        O->>U: presses Pause
        U->>S: pause, with now
        S->>S: settle, less than 500 ms since the start time, ignore the pause
        S-->>U: unchanged, still running
        U-->>O: keeps showing Running with Pause and Reset
    end
    U->>B: schedule one timeout for the next displayed-second boundary
    loop each displayed-second boundary while the tab is visible
        B-->>U: timeout fires
        U->>B: read the current time
        B-->>U: now
        U->>S: tick, with now
        S-->>U: still running, the next rounded-up value
        U-->>O: shows the next value, 24:59 down to 00:01, each exactly once
        U->>B: schedule the next boundary timeout
    end
    Note over O,B: A second tab or device loads its own ui and service, idle at 25:00. No channel links the tabs, so it cannot see, pause or reset this period (AC-13)
    Note over O,S: Postcondition: running with a fixed end time, until the end time passes (Flow US-05)
```

### Flow US-02 — Pause and resume

Covers AC-02 and AC-08. UI path: SCR-01 running → SCR-01 paused → SCR-01 running (`ux-flows.md` Flow US-02).

```mermaid
sequenceDiagram
    autonumber
    actor O as <user>
    participant U as <ui>
    participant S as <service>
    participant B as <external-system>

    Note over O,S: Precondition: the focus period is running, for example with 12:34 shown, and more than 500 ms have passed since Start
    O->>U: presses Pause
    U->>B: read the current time
    B-->>U: now
    U->>S: pause, with now
    S->>S: settle, has the end time passed?
    alt end time not passed
        S->>S: keep the exact remaining time, end time minus now, not the rounded value
        Note over U,S: holds the paused state in tab memory only, nothing is persisted
        S-->>U: paused at 12:34, controls Resume and Reset
        U->>B: cancel the pending boundary timeout
        U-->>O: shows 12:34, Paused, Resume and Reset
        Note over O,B: any length of time passes, no timeout runs and 12:34 stays on screen
        O->>U: presses Resume
        U->>B: read the current time
        B-->>U: now
        U->>S: resume, with now
        S->>S: set the end time to now plus the exact remaining time kept
        S-->>U: running from the exact remaining time
        U->>B: schedule a timeout for the next displayed-second boundary, possibly under a second away
        U-->>O: shows Running, then 12:33, 12:32 and onwards
    else end time already passed, the screen had not refreshed yet (AC-08)
        S-->>U: finished at 00:00, the pause is not applied
        U-->>O: shows 00:00 and Focus finished, Start unavailable, focus on Reset, never paused at 00:00
    end
    Note over O,S: Postcondition: running from the kept remaining time, or finished, never paused at 00:00
```

### Flow US-03 — Reset a focus period

Covers AC-03, AC-04, AC-05 and AC-15. UI path: SCR-01 → SCR-02 reset question → SCR-01 (`ux-flows.md` Flow US-03).

```mermaid
sequenceDiagram
    autonumber
    actor O as <user>
    participant U as <ui>
    participant S as <service>
    participant B as <external-system>

    Note over O,S: Precondition: the focus period is running or paused, however little time has passed, even paused at 25:00
    O->>U: presses Reset
    U->>B: read the current time
    B-->>U: now
    U->>S: resetPressed, with now
    S->>S: settle, has the end time passed?
    alt end time already passed, the screen had not refreshed yet (AC-15)
        S-->>U: finished at 00:00, no question opened
        U-->>O: shows 00:00 and Focus finished, focus on Reset, no question asked
        Note over O,U: only a second press of Reset makes it idle at 25:00, see Flow US-05
    else still running or paused
        S->>S: open the reset question
        Note over U,S: holds the question flag in tab memory only, nothing is persisted
        S-->>U: same state, reset question open
        U-->>O: opens SCR-02 over the timer as part of the page, keyboard focus inside the question
        opt the period is running
            loop each displayed-second boundary while the question is open
                B-->>U: timeout fires
                U->>S: tick, with now
                S-->>U: still running, question still open
                U-->>O: the countdown keeps going behind the question
            end
        end
        opt the end time passes while the question is open (AC-05)
            B-->>U: timeout fires at the end time
            U->>S: tick, with now
            S->>S: settle to finished, keep the question open
            S-->>U: finished, question still open
            U-->>O: shows 00:00 and Focus finished behind the question, focus stays in the question
        end
        alt Owner confirms (AC-03)
            O->>U: confirms
            U->>B: read the current time
            B-->>U: now
            U->>S: resetConfirmed, with now
            S-->>U: idle at 25:00, question closed, even if the period finished behind it
            U->>B: cancel the pending boundary timeout
            U-->>O: closes the question, shows 25:00 with Start
        else Owner declines with Cancel, Esc or a click outside (AC-04)
            O->>U: declines
            U->>B: read the current time
            B-->>U: now
            U->>S: resetDeclined, with now
            S->>S: settle, then close the question and change nothing else
            S-->>U: question closed, still running, still paused, or finished if the end time passed
            U-->>O: closes the question, keyboard focus back on Reset
        end
    end
    Note over O,S: Postcondition: idle at 25:00 after a confirm, otherwise the settled state with the question closed and focus on Reset
```

### Flow US-04 — Trust the timer after being away

Covers AC-10, AC-11 and AC-12. UI path: SCR-01 running → away → SCR-01 running or finished (`ux-flows.md` Flow US-04).

```mermaid
sequenceDiagram
    autonumber
    actor O as <user>
    participant U as <ui>
    participant S as <service>
    participant B as <external-system>

    Note over O,S: Precondition: the focus period is running, for example with 20:00 or 15:00 left
    O->>B: leaves, works in another window or tab, or the computer sleeps
    alt tab hidden
        loop about once a minute, the browser throttles the timeout
            B-->>U: throttled timeout fires
            U->>S: tick, with now
            S-->>U: still running with the true time left, or finished at the first update after the end time
        end
    else computer asleep
        Note over U,B: no timeout runs, but the wall clock keeps moving, so time asleep counts as elapsed
    end
    O->>B: returns to the tab
    B-->>U: the first of tab visible, window focused, or the next timeout
    U->>B: read the current time
    B-->>U: now
    U->>S: tick, with now
    S->>S: settle against the end time
    alt end time not passed, for example 20:00 left and 7 min away (AC-11)
        S-->>U: running with the true time left
        U->>B: reschedule the timeout for the next displayed-second boundary
        U-->>O: shows 13:00, give or take 1 s, within 1 s of returning
    else end time passed, for example 15:00 left and 30 min asleep (AC-12)
        S-->>U: finished at 00:00
        U->>B: cancel the pending boundary timeout
        U-->>O: shows 00:00 and Focus finished, focus on Reset, within 1 s of returning
    end
    Note over O,B: the system clock jumps while the period runs (AC-10)
    B-->>U: next timeout, visibility or focus event
    U->>B: read the current time
    B-->>U: now, after the jump
    U->>S: tick, with now
    alt clock went backwards, now is earlier than the last seen time
        S->>S: re-anchor, shift the end time and the start time by the size of the jump
        Note over U,S: holds the re-anchored state in tab memory only, nothing is persisted
        S-->>U: running, the value last shown, never above 25:00
        U-->>O: for example 12:00 stays 12:00, then 11:59 a second later
    else clock jumped forward, end time not reached
        S-->>U: running with less time left, never below 00:00
        U-->>O: shows the shorter remaining time
    else clock jumped forward past the end time
        S-->>U: finished at 00:00
        U-->>O: shows 00:00 and Focus finished, focus on Reset
    end
    Note over O,S: Postcondition: the remaining time shown matches the wall clock within 1 s of returning, always between 00:00 and 25:00
```

### Flow US-05 — Know the period has finished

Covers AC-06 and AC-07, plus the hidden-tab finish (spec §6, ≤ 60 s). AC-08 and AC-15 reach the same finished state from a stale screen (Flow US-02, Flow US-03). UI path: SCR-01 running → SCR-01 finished → SCR-01 idle (`ux-flows.md` Flow US-05).

```mermaid
sequenceDiagram
    autonumber
    actor O as <user>
    participant U as <ui>
    participant S as <service>
    participant B as <external-system>

    Note over O,S: Precondition: the focus period is running and its remaining time is about to reach zero
    alt tab visible
        B-->>U: the boundary timeout fires at the end time
    else tab hidden
        B-->>U: the first throttled timeout after the end time, at most 60 s late
    end
    U->>B: read the current time
    B-->>U: now
    U->>S: tick, with now
    S->>S: settle, the end time has passed, so the period becomes finished
    Note over U,S: holds the finished state in tab memory only, nothing is persisted
    S-->>U: finished at 00:00, controls Start unavailable and Reset, no Pause
    U->>B: cancel the pending boundary timeout
    U-->>O: shows 00:00 and Focus finished - press Reset to start a new focus period, keyboard focus on Reset
    opt the Owner looks for a way to start a new period (AC-07)
        O->>U: tabs to or clicks Start
        U-->>O: Start stays greyed out, is announced as unavailable and is skipped by Tab, no action is sent
        Note over O,U: the message tells the Owner to press Reset first
    end
    O->>U: presses Reset
    U->>B: read the current time
    B-->>U: now
    U->>S: resetPressed, with now
    S->>S: already finished, so go straight to idle with no question
    S-->>U: idle at 25:00, control Start
    U-->>O: shows 25:00 with Start, no confirmation asked
    Note over O,S: Postcondition: idle at 25:00, ready for a new focus period (Flow US-01)
```

### Coverage: user stories and acceptance criteria

Participants in the Flow US-0N blocks are generic: `<user>` is the Owner, `<ui>` is the Focus timer UI (SCR-01, SCR-02 and the clock hook), `<service>` is the Timer core, and `<external-system>` is the Browser runtime. All three are §5 containers. There is no `<data-store>`, because nothing is persisted (SAD §2).

| User story | Flow(s) |
|---|---|
| US-01 Start a focus period | Flow US-01; Critical flow 1 |
| US-02 Pause and resume | Flow US-02; Critical flow 2 (stale Pause) |
| US-03 Reset a focus period | Flow US-03; Critical flow 2 |
| US-04 Trust the timer after being away | Flow US-04; Critical flow 1 (alt branch) |
| US-05 Know the period has finished | Flow US-05; Critical flow 1 (end) |

| AC | Shown by |
|---|---|
| AC-01 | Flow US-01, the loop over displayed-second boundaries |
| AC-02 | Flow US-02, the branch where the end time has not passed: exact remaining time kept, resume from it |
| AC-03 | Flow US-03, the confirm branch |
| AC-04 | Flow US-03, the tick loop behind the question and the decline branch (Cancel, Esc, click outside, focus back on Reset) |
| AC-05 | Flow US-03, the branch where the end time passes while the question is open, then confirm or decline |
| AC-06 | Flow US-05, settle to finished, focus on Reset, then Reset to idle with no question |
| AC-07 | Flow US-05, the branch where the Owner looks for Start |
| AC-08 | Flow US-02, the stale-screen branch |
| AC-09 | Flow US-01, rounded-up seconds: 25:00 after Start, down to 00:01 in the loop. 00:00 appears only in finished (Flow US-05) |
| AC-10 | Flow US-04, the clock-jump branches: backward with re-anchoring, forward, forward past the end time |
| AC-11 | Flow US-04, the return branch where the end time has not passed |
| AC-12 | Flow US-04, the asleep branch, then the return branch where the end time has passed |
| AC-13 | Flow US-01, the closing note. Partly non-runtime: isolation comes from having no cross-tab channel (SAD §8), not from a message, so a second tab is a separate instance of the same flow |
| AC-14 | Flow US-01, the optional branch where Pause comes within 500 ms of Start |
| AC-15 | Flow US-03, the stale-screen branch |

**Flagged for later stages (flags only, nothing decided here):**

- **No schema change.** No flow persists anything. The only state notes say "tab memory only", so `data-model` has nothing to index.
- **Every flow is synchronous.** The boundary timeout and the visibility and focus events are in-tab browser callbacks, not queued jobs, webhooks or third-party callbacks. So there is no idempotency key, no retry and no dead-letter branch. A repeated or late `tick` is harmless, because the settle step makes it idempotent (ADR-0001).
- **ADR-0002 refinement (candidate, not written):** the flows cancel the pending boundary timeout whenever the period leaves running (paused, idle after reset, finished), and reschedule it on resume and on return to the tab. ADR-0002 does not say this outright. Record it in ADR-0002's consequences or via `/sdd:decide-adr` if the Owner wants it pinned.
- **No new participants.** Every participant maps to a §5 container. The two design-seeded flows above keep their named participants and were left unchanged.

## 7. Deployment view

<!-- N/A: reuses existing deployment unit, no infra change -->

The feature ships inside the existing deployment unit: the static `dist/` folder built by `npm run build` and published to GitHub Pages by the GitHub Actions workflow in `.github/workflows/ci.yml` (repo ADR-0004). It adds no server, no runtime dependency, no scaling threshold and no monitoring. Nothing about a focus period leaves the tab (spec §6.1). The only deployment-related risk, that the GitHub repo and Pages are not set up yet, is tracked in §11.

## 8. Crosscutting concepts

| Concept | Convention | Where defined |
|---|---|---|
| Time | Only `src/ui/useFocusPeriod.ts` reads `Date.now()`. Core receives `now` in every action and never counts ticks. A running period stores `endsAt` (and `lastNow` for backward jumps, ADR-0001) | `CLAUDE.md` §Time; repo ADR-0002; SAD §4 |
| Error handling | Expected situations are values: an action that does not apply to the current state (for example Pause while idle, or Resume while running) returns the state unchanged. Only programmer errors throw, such as the exhaustive `never` branch of the action switch | `CLAUDE.md` §Errors |
| Accessibility | Controls are native `<button>` elements reached with Tab and Enter, and "unavailable" is the native `disabled` attribute. The state text (Running, Paused, "Focus finished — press Reset to start a new focus period.") sits in a `role="status"` live region, so screen readers announce state changes. The ticking time is deliberately **not** a live region, so it does not speak every second. Keyboard focus moves to Reset when the period finishes and when the reset question is declined. When a transition removes the focused control, or the control that opened the reset question, focus goes to the screen's primary control instead of falling to the page: Start after a confirmed reset or Reset on finished, Pause after Start or Resume, Resume after Pause. Focus never moves on first render. State is never shown by colour alone | spec §5 controls table, §6 keyboard row; SAD §5 |
| Logging / observability | None. There is no backend and no telemetry, and nothing leaves the tab. Defects are reported by the Owner and filed through `/sdd:fix` (spec §7) | spec §6.1, §7 |
| Persistence | None in this slice. Timer state lives in React state only and is lost on reload, and `localStorage` is not touched | spec §3; SAD §2 |
| Cross-tab isolation | No `BroadcastChannel`, `storage` events or shared workers. Each tab runs its own independent focus period, which is what makes AC-13 hold | spec §6.1; SAD §3 |
| Authentication / authorisation | N/A: no accounts and no permission checks | spec §6.1 |
| Internationalisation | N/A: English UI strings only, written in the components with no i18n library | — |
| Styling | CSS Modules with tokens from `src/ui/tokens.css`. Shared primitives go in `src/ui/components/` and are registered in `docs/design-system.md` | `CLAUDE.md` §Styling; `docs/design-system.md` |
| React lifecycle | Effects are idempotent under `StrictMode` (`src/main.tsx`): each cleanup clears the pending timeout and removes the visibility and focus listeners | ADR-0002 consequences |
| ID strategy / events | N/A: no persisted entities and no event bus | `architecture-map.md` §Conventions |

## 9. Architecture decisions

| # | Title | Status | Section |
|---|---|---|---|
| 0001 | Model the focus period as a settle-first reducer | Accepted | §4 |
| 0002 | Schedule each update for the next displayed-second boundary | Accepted | §4 |

ADR files live under `docs/features/focus-period/adr/`. The repo-wide foundation ADRs (React + TypeScript + Vite, pure core, localStorage settings, CI and Pages) live in `docs/adr/` and are cited as "repo ADR-NNNN".

## 10. Quality requirements

Each top-3 goal from §1 expanded into full scenarios. Targets are quoted from spec §6 verbatim. Quality goal 1 spans four NFR rows, so it has four scenarios.

**QG-1a. Wall-clock correctness — tab visible**
- **When:** a focus period runs while the tab is visible.
- **Then:** the remaining time shown is within ±1 s of the true remaining time, and every value from 25:00 down to 00:01 appears exactly once, in order (AC-01).
- **How verify:** component tests with fixed clock values (`vi.useFakeTimers()` + `vi.setSystemTime()`) that advance through the boundary-timeout schedule (ADR-0002) and record every rendered value, plus core table tests with fixed `now` values for rounding up and clamping (AC-09, AC-10).

**QG-1b. Wall-clock correctness — return to the tab**
- **When:** the Owner returns to the tab after any time hidden (another window or tab, or the computer asleep).
- **Then:** the remaining time is correct to ±1 s within 1 s of the tab becoming visible, or the period shows as finished if the end time passed (AC-11, AC-12).
- **How verify:** an end-to-end test that moves the clock forward with no screen updates, then shows the tab. Playwright's `page.clock` jumps time while timers are held, the test fakes `document.visibilityState` and dispatches `visibilitychange`, and it then asserts the text within 1 s. See §11 for what this cannot prove.

**QG-1c. Wall-clock correctness — finished recognised, tab visible**
- **When:** the end time of a running focus period passes while the tab is visible.
- **Then:** the focus period is shown as finished ≤ 1 s after the end time (AC-06).
- **How verify:** a component test with fake timers that advances to the end time and asserts "Focus finished", 00:00 and focus on Reset by end time + 1 s.

**QG-1d. Wall-clock correctness — finished recognised, tab hidden**
- **When:** the end time passes while the tab is hidden.
- **Then:** the focus period's state becomes finished at the first update after the end time, ≤ 60 s late (the documented Chrome limit for hidden tabs). It is checked as state, since nothing is shown while hidden in this slice.
- **How verify:** a component test that simulates the hidden-tab update rate (one update per 60 s) and checks the state, not the screen.

**QG-2. Responsive controls**
- **When:** the Owner presses Start, Pause or Reset.
- **Then:** a visible change appears ≤ 100 ms after the Owner's action.
- **How verify:** an end-to-end test that measures inside the page: a `MutationObserver` records `performance.now()` at the DOM change, compared with `performance.now()` at the click event, asserting ≤ 100 ms. This avoids counting Playwright's own round-trip time.

**QG-3. Keyboard use and readable state**
- **When:** the Owner operates the timer with the keyboard only.
- **Then:** 100% of available controls are usable with Tab and Enter (unavailable controls are skipped), and the state (running, paused, Focus finished) is shown as text, not only by colour.
- **How verify:** an end-to-end test using the keyboard only that walks every flow (start, pause, resume, reset with confirm and decline, finished). It asserts the Tab order, that a disabled Start is skipped, the `role="status"` text and where keyboard focus lands (AC-04, AC-05, AC-06, AC-07).

## 11. Risks and technical debt

| Risk / debt | Severity | Mitigation | Owner |
|---|---|---|---|
| Playwright cannot really hide a tab, so the end-to-end return-to-tab test fakes `document.visibilityState` and dispatches `visibilitychange` itself. It proves the app's reaction, not Chrome's real throttling | Medium | The 60 s throttled rate is covered by the component test (QG-1d). A real hidden-tab check (start, switch away for more than 5 min, come back) is done by hand at `/sdd:ship focus-period` | Богдан Желіба |
| Real laptop sleep is unverified: AC-12 assumes `Date.now()` counts time asleep in Chrome on the Owner's machine (spec §8, open question) | Medium | Automated tests simulate sleep as a clock jump. A real sleep check by hand is due before `/sdd:ship focus-period` | Богдан Желіба |
| No GitHub repo and no Pages source yet (`architecture-map.md` §Constraints), so the first deploy cannot run and the daily-use KPI (spec §7) cannot start | Medium | The Owner creates the repo, pushes, and sets Pages → Source to "GitHub Actions" before `/sdd:ship focus-period` | Богдан Желіба |
| jsdom 31 does not implement `HTMLDialogElement.showModal()` / `close()`, so component tests run against a stub and cannot see the focus trap or the inert background | Low | Minimal stub in `src/test/setup.ts`. The AC-04 and AC-05 focus behaviour is asserted by the Playwright test in real Chromium | Богдан Желіба |
| The ≤ 100 ms response check (QG-2) may be flaky on a slow CI runner | Low | Measure inside the page (QG-2 how-verify), not end to end through Playwright. If flaky, retry once in CI and investigate rather than raise the threshold | Богдан Желіба |
| React `StrictMode` runs effects twice in development, which could start two boundary timeouts | Low | The effect cleanup clears the timeout and listeners (§8), and a hook test asserts one pending timer (`vi.getTimerCount()`) | Богдан Желіба |
| The settle-first reducer (ADR-0001) grows when `focus-break-cycle` adds breaks and the session counter | Low | Revisit ADR-0001 when specifying `focus-break-cycle`, and prefer composing a cycle reducer around the focus-period one | Богдан Желіба |
| Brownfield drift: `docs/architecture-map.md` is still in `greenfield-bootstrap` mode (reflects `4abe957`, before scaffold), so later stages read a target map, not the real tree | Low | Re-run `/sdd:survey` to refresh the map. This design read `src/` directly | Богдан Желіба |

**Accepted debt (acceptable in v1, plan to fix later):**
- A running focus period is lost on reload, tab close or tab discard, with no warning (spec §3). Revisit only if the Owner's defect reports (spec §7) show it matters.
- The focus length is a constant in `src/ui/` (25 min) until `custom-durations` reads it from settings (SAD §2).
- The remaining time is formatted as minutes:seconds only, so lengths of 60 minutes or more need a format decision (spec §8, due before `/sdd:specify custom-durations`).
- While the tab is hidden, the state can become finished up to 60 s late because of Chrome's timer throttling (spec §6, accepted browser limit).

## 12. Glossary

| Term | Meaning |
|---|---|
| Focus period | One timed stretch of focused work of a set length (25 minutes here) that the Owner can start, pause, resume and reset. It is idle, running, paused or finished. Not a break, and not a "session" count (CONTEXT.md) |
| Owner | The single person who runs the app in their own browser. Not a generic multi-user "user" or an admin (CONTEXT.md) |
| Remaining time | How much of a running or paused focus period is left, measured against real wall-clock time and shown as minutes:seconds. Not elapsed time, and not a count of updates (CONTEXT.md) |
| End time (`endsAt`) | The wall-clock moment (ms since epoch) at which a running focus period finishes. Remaining time = `endsAt - now`, clamped to `[0, lengthMs]` *(new — candidate for `/sdd:glossary`)* |
| Settle | The first step of every core action: if a running period's end time has passed, it becomes finished before the action is considered (ADR-0001) *(new)* |
| Stale screen | The screen still shows a running period whose end time has already passed, because no update has run yet (for example, in a hidden tab). An Owner action on a stale screen shows finished instead of acting (AC-08, AC-15) *(new)* |
| Re-anchoring | Shifting `endsAt` by the size of a backward clock jump, so the remaining time stays at the value last shown (AC-10, SAD §4) *(new)* |
| Displayed seconds | The remaining time rounded **up** to whole seconds: 25:00 right after Start, 00:01 in the final second, 00:00 only when finished (AC-09) |
| Displayed-second boundary | The moment the displayed seconds change. The UI schedules its next update for it (ADR-0002) *(new)* |
| Reset question | The in-page confirmation (SCR-02) shown when Reset is pressed on a running or paused period (AC-03 – AC-05) *(new)* |
| Unavailable control | A control that stays visible but greyed out, is announced as unavailable and is skipped by Tab. It is implemented as a native `disabled` button (spec §5) |

Terms marked *(new)* surfaced during design and are not yet in `CONTEXT.md`. Run `/sdd:glossary focus-period` to promote the ones that should be canonical.
