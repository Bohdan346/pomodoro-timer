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
│   │                           keyboard focus moves (Reset on finish / question close)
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
- **SCR-02 is a native `<dialog>` opened with `showModal()`.** `src/ui/components/ConfirmDialog.tsx` wraps it. The browser makes the page behind it inert, keeps keyboard focus inside the question, handles Esc (the `cancel` event) and announces it as a modal dialog. The component adds two things: a click on the backdrop (`event.target === dialog`) counts as declining, and when the question closes, focus is moved explicitly to Reset (AC-04, AC-05). jsdom 31 does not implement `showModal()` or `close()`, so `src/test/setup.ts` gets a minimal stub that toggles the `open` attribute. The inert background and the focus trap are verified only by the Playwright test in real Chromium (§11).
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

## 7. Deployment view

<!-- N/A: reuses existing deployment unit, no infra change -->

The feature ships inside the existing deployment unit: the static `dist/` folder built by `npm run build` and published to GitHub Pages by the GitHub Actions workflow in `.github/workflows/ci.yml` (repo ADR-0004). It adds no server, no runtime dependency, no scaling threshold and no monitoring. Nothing about a focus period leaves the tab (spec §6.1). The only deployment-related risk, that the GitHub repo and Pages are not set up yet, is tracked in §11.

## 8. Crosscutting concepts

| Concept | Convention | Where defined |
|---|---|---|
| Time | Only `src/ui/useFocusPeriod.ts` reads `Date.now()`. Core receives `now` in every action and never counts ticks. A running period stores `endsAt` (and `lastNow` for backward jumps, ADR-0001) | `CLAUDE.md` §Time; repo ADR-0002; SAD §4 |
| Error handling | Expected situations are values: an action that does not apply to the current state (for example Pause while idle, or Resume while running) returns the state unchanged. Only programmer errors throw, such as the exhaustive `never` branch of the action switch | `CLAUDE.md` §Errors |
| Accessibility | Controls are native `<button>` elements reached with Tab and Enter, and "unavailable" is the native `disabled` attribute. The state text (Running, Paused, "Focus finished — press Reset to start a new focus period.") sits in a `role="status"` live region, so screen readers announce state changes. The ticking time is deliberately **not** a live region, so it does not speak every second. Keyboard focus moves to Reset when the period finishes and when the reset question closes. State is never shown by colour alone | spec §5 controls table, §6 keyboard row; SAD §5 |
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
