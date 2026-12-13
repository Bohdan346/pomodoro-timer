---
status: Draft
owner: "Богдан Желіба"
reviewers: ["Tech Lead", "Security Lead"]
updated_at: "2026-12-13"
feature_size: "S"
---

# Spec — focus-period

> **Glossary:** [CONTEXT](../../../CONTEXT.md) (repo-root; no feature-level CONTEXT.md)
> **Reference module / docs / channels used:** `docs/idea-brief.md` (§2, §5, §6, §7, §8), `docs/roadmap.md` (step 2, D1), `docs/architecture-map.md`, `docs/adr/0002-keep-timer-rules-in-a-pure-core.md`, `docs/adr/0003-store-settings-in-localstorage-without-a-backend.md`, plus the interview in this session. No other channels.

## 1. Context

The Owner often forgets to take breaks: they get absorbed in their work and don't notice time passing, and energy and concentration drop over the day (`idea-brief.md` §2; owner-reported, not measured). The app answers this with timed focus and break periods. This feature delivers the first building block: one focus period that the Owner can start, pause, resume and reset. The focus period shows its remaining time and reaches a clear finished state. The remaining time stays correct while the Owner works in another window.

The main reason for building it is learning: the project is taken through the full SDD lifecycle (`idea-brief.md` §4, §7). This is step 2 of the roadmap and the first feature with a screen. Steps 3 (focus/break cycle), 4 (end-of-period cue) and 5 (custom durations) all build on the focus period defined here, so the state it reaches when the time is up has to be stable now.

**Committed approach:** a focus period is one countdown whose state is always worked out from its end time and the current real time. Before every screen refresh and every Owner action (start, pause, reset), the app first checks whether the end time has already passed. This means the period can never be shown as running, or be paused, after its time is up. The fact-check behind this found that browsers slow down updates in a hidden tab: in Chrome, a hidden tab may update only about once a minute after 5 minutes. A timer that only noticed the end inside an update could therefore notice it up to a minute late (source-verified for Chrome and Firefox; Safari and laptop sleep remain unknown). The failure-mode review's sharpest case was a period paused "at 00:00" after its end time had passed. The approach serves the brief's success criterion: a working timer the Owner can use in daily work (`idea-brief.md` §7).

Traceability:
- Roadmap open decision D1 is resolved for this slice: the focus length is 25 minutes, fixed until `custom-durations` (owner decision, this session). The break lengths were confirmed later as 5 and 15 minutes (owner decision, 2026-12-13; see §8).
- Time while the computer sleeps counts as elapsed. The remaining time shown is always kept between 00:00 and the focus length, even if the system clock jumps, and while running it never goes up: a backward clock jump does not add time (owner decision, this session; tightened in clarify).
- The displayed seconds are rounded up, so 00:00 appears only when the period is finished (owner decision, this session).
- Remaining time comes from the stored end time minus the current time, never from counting updates (ADR-0002, `architecture-map.md` §Conventions/Time).

## 2. Goals

- The Owner can run a focus period from start to finished, with pause/resume and reset, and the timer never shows a state that contradicts the real time left.
- Remaining time stays faithful to real wall-clock time when the page is hidden, the Owner is in another window, or the computer sleeps.
- The Owner always ends a focus period in one clear, well-defined finished state (US-05), which the cycle, the end cue and custom durations later build on without reworking it.

## 3. Non-goals

- **Keeping a running period across a reload, a closed tab or a tab the browser unloads by itself.** The period is lost and the timer comes back idle at the full length, with no "leave this page?" warning. Timer state is not saved in v1, because the owner decided that an occasional lost period is an acceptable inconvenience for a personal tool.
- **Breaks, long breaks and the session counter.** These belong to `focus-break-cycle` (roadmap step 3). Here a finished focus period leads nowhere except a reset.
- **Any end-of-period cue, including changes to the browser tab title.** The page and tab-title cue belongs to `period-end-cue` (roadmap step 4), so this slice leaves the tab title unchanged to keep the two slices apart.
- **Choosing the focus length.** The length is fixed at 25 minutes until `custom-durations` (roadmap step 5).
- **Keyboard shortcuts.** The controls are ordinary buttons reachable with Tab and Enter. Dedicated keys are left out to keep the slice small and to avoid clashing with the input fields that arrive in step 5.
- **Notifications and sound.** These are out of scope for v1, because the owner chose a visual-only cue (`idea-brief.md` §5).

## 4. User stories

### US-01: Start a focus period

**As the** Owner
**I want** to start a 25-minute focus period and watch its remaining time count down
**So that** I always know how much focus time is left

### US-02: Pause and resume

**As the** Owner
**I want** to pause the running focus period and resume it later from the same remaining time
**So that** an interruption doesn't eat into my focus time

### US-03: Reset a focus period

**As the** Owner
**I want** to reset the focus period to its full length, with a confirmation if it's under way
**So that** I can start over without losing a period to a misclick

### US-04: Trust the timer after being away

**As the** Owner
**I want** the remaining time to be correct when I come back from another window or wake my computer
**So that** I can rely on the timer while I work elsewhere

### US-05: Know the period has finished

**As the** Owner
**I want** a clear finished state at 00:00 in which only reset is possible
**So that** I know focus time is over and what to do next

## 5. Acceptance criteria

**Controls per state** (applies to every AC below):

| State | Controls shown |
|---|---|
| idle | Start |
| running | Pause, Reset |
| paused | Resume, Reset |
| finished | Start (unavailable), Reset — Pause is not shown |

“Unavailable” means the control stays visible but greyed out, is announced as unavailable, and is skipped by Tab.

### AC-01 (US-01) — happy

**Given** the focus period is idle at 25:00
**When** the Owner starts it
**Then** the focus period is running, its remaining time counts down from 25:00 — while the tab is visible every value from 25:00 down to 00:01 appears exactly once, in order, none skipped or repeated — and the controls offer Pause and Reset instead of Start

### AC-02 (US-02) — happy

**Given** the focus period is running with 12:34 left
**When** the Owner pauses it, waits any length of time, and resumes it with Resume
**Then** the remaining time stays at 12:34 for the whole pause and continues counting down from 12:34 after resuming; time spent paused does not count, and pausing keeps the exact remaining time rather than the rounded value shown, so the next change after resuming can come in under a second

### AC-03 (US-03) — happy

**Given** the focus period is running or paused, however little time has passed (even a period paused while still showing 25:00)
**When** the Owner chooses Reset, is asked to confirm, and confirms
**Then** the focus period is idle at 25:00

### AC-04 (US-03) — error

**Given** the focus period is running or paused
**When** the Owner chooses Reset and then declines or dismisses the confirmation
**Then** nothing changes: a running period's remaining time stayed visible and kept counting down on screen behind the question while it was open, and a paused period keeps its remaining time. The question is part of the page, not a separate browser window. Choosing Cancel, pressing Esc and clicking outside the question all count as declining, and when the question closes, keyboard focus goes back to Reset

### AC-05 (US-03) — error

**Given** the focus period is running with a few seconds left and the Owner has opened the Reset confirmation
**When** the end time passes before the Owner answers
**Then** the question stays open while the focus period finishes behind it (showing 00:00 and “Focus finished”), and keyboard focus stays in the question; declining closes it, shows the focus period as finished and puts keyboard focus on Reset, and confirming makes it idle at 25:00

### AC-06 (US-05) — happy

**Given** the focus period is running
**When** its remaining time reaches zero
**Then** the focus period is finished: it shows 00:00 and the message “Focus finished — press Reset to start a new focus period.”, Start is unavailable and Pause is not shown, Reset makes it idle at 25:00 straight away without a confirmation, and keyboard focus is on Reset

### AC-07 (US-05) — error

**Given** the focus period is finished
**When** the Owner looks for a way to start a new focus period
**Then** Start is shown as unavailable, and the message “Focus finished — press Reset to start a new focus period.” tells the Owner to reset before a new focus period can start

### AC-08 (US-05) — domain invariant

**Given** the focus period is running, its end time has just passed, and the screen has not refreshed yet (for example, the tab was hidden)
**When** the Owner presses Pause
**Then** the focus period is shown as finished, never as paused at 00:00, because a focus period whose end time has passed is always finished

### AC-09 (US-01) — domain invariant

**Given** the Owner has just started a focus period
**When** the remaining time is shown
**Then** the seconds round up: 25:00 right after starting, 00:01 during the final second, and 00:00 only once the focus period is finished, because 00:00 is shown only for a finished focus period

### AC-10 (US-04) — domain invariant

**Given** the focus period is running
**When** the computer's clock jumps backwards or forwards
**Then** the remaining time shown never goes above 25:00 or below 00:00, because remaining time always stays between zero and the focus length; a backward jump never adds time: the countdown carries on from the value last shown (for example, 12:00 left and a 10-second or 2-hour backward jump → still 12:00, then 11:59 a second later); a forward jump past the end time makes the focus period finished

### AC-11 (US-04) — cross-context

**Given** the focus period is running with 20:00 left
**When** the Owner works in another window or tab for 7 minutes and comes back
**Then** within 1 second of the tab becoming visible, the timer shows 13:00 (give or take 1 second)

### AC-12 (US-04) — cross-context

**Given** the focus period is running with 15:00 left
**When** the computer sleeps for 30 minutes and the Owner returns to it
**Then** the focus period is shown as finished within 1 second of the Owner returning — whichever comes first of the tab becoming visible, the window regaining focus, or the next screen update — because time asleep counts as elapsed. The automated test simulates sleep as a clock jump with no updates in between; real sleep is checked by hand at ship (§8)

### AC-13 (US-01) — authorization

**Given** the Owner has a focus period running in one browser tab
**When** the app is opened in a second tab or on another device
**Then** the second tab shows its own idle focus period at 25:00 and cannot see, pause or reset the running one, because a focus period belongs only to the tab where it was started

### AC-14 (US-01) — error

**Given** the focus period is idle
**When** the Owner double-clicks Start, so a press lands on Pause within half a second (500 ms) of Start
**Then** the focus period starts once and is running, not paused: a Pause press within 500 ms of Start is ignored

### AC-15 (US-05) — domain invariant

**Given** the focus period is running, its end time has just passed, and the screen has not refreshed yet (for example, the tab was hidden)
**When** the Owner presses Reset
**Then** the focus period is shown as finished, with “Focus finished” and keyboard focus on Reset, and no confirmation is asked; only a second press of Reset makes it idle at 25:00, because a focus period whose end time has passed is always finished

## 6. Non-functional requirements

| Aspect | Target | Measurement |
|---|---|---|
| Accuracy of the remaining time shown, tab visible | within ±1 s of the true remaining time | component tests with fixed clock values |
| Accuracy on return to the tab | correct to ±1 s within 1 s of the tab becoming visible, after any time hidden | end-to-end test that moves the clock forward with no screen updates, then shows the tab |
| Finished state recognised, tab visible | ≤ 1 s after the end time | component test |
| Finished state recognised, tab hidden | while the tab is hidden, the focus period's state becomes finished at the first update after the end time, ≤ 60 s late (the documented Chrome limit for hidden tabs); checked as state, since nothing is shown while hidden in this slice | component test that simulates the hidden-tab update rate (one update per 60 s) and checks the state, not the screen; the return to the tab is covered by the end-to-end test above |
| Response to Start, Pause and Reset | visible change ≤ 100 ms after the Owner's action | end-to-end test |
| Keyboard use and readable state | 100% of available controls usable with Tab and Enter (unavailable controls are skipped); the state (running, paused, Focus finished) is shown as text, not only by colour | end-to-end test using the keyboard only |
| Browsers | latest desktop Chrome | end-to-end tests in CI run on Chromium |

## 6.1 Security / privacy

- **Data classification:** public. The app is static, and nothing about a focus period leaves the browser tab or is stored.
- **Personal data touched:** none. The feature adds no stored fields: timer state lives only in the open tab and is lost on reload (§3).
- **AuthZ/AuthN impact:** none. There are no accounts and no permission checks. A focus period belongs only to the tab where it was started, and another tab or device can't see or control it (AC-13).
- **Abuse cases:**
  - Another tab or device trying to control a running focus period: not possible, because the period exists only in its own tab (AC-13).
  - The computer's clock being changed during a period: the remaining time stays between 00:00 and the focus length, and a forward jump past the end finishes the period (AC-10).
  - Injection through text fields: not applicable, because this slice has no input fields.
- **Security review:** N/A. This S-sized feature adds no data, no personal information, no access boundary and no network traffic.

## 7. Metrics / KPIs

- **The feature completes the SDD lifecycle:** baseline 0 of 6 backbone stages (spec, design, tasks, implement, review, ship). Target 6 of 6, merged to main with CI green, before `focus-break-cycle` starts. Measured from the git history and the roadmap status.
- **Acceptance criteria covered by automated tests:** baseline 0 of 15. Target 15 of 15 acceptance criteria with at least one passing automated test by `/sdd:review`.
- **Daily use:** baseline 0. Target: the Owner completes at least one focus period to finished on at least 5 of the first 10 working days after the first GitHub Pages deploy. The app keeps no history, so this is measured by the Owner's own daily note.
- **Timer accuracy defects:** baseline 0 recorded (there are no users yet). Target: 0 cases in the first 10 working days after the first deploy where the Owner sees a wrong remaining time or a period paused at 00:00. Measured by the Owner's own reports, and each defect is filed through `/sdd:fix`.

## 8. Open questions

- [ ] Should `period-end-cue` show the remaining time in the tab title while a focus period runs? This slice leaves the title unchanged. Default now: no tab-title change until step 4. — owner: Богдан Желіба, due: before `/sdd:specify period-end-cue`
- [ ] Is an end cue that can appear up to ~60 s late in a hidden Chrome tab acceptable for `period-end-cue` (§6, the hidden-tab row)? Default now: yes, the browser limit is accepted. — owner: Богдан Желіба, due: before `/sdd:specify period-end-cue`
- [ ] How should focus lengths of 60 minutes or more be shown once `custom-durations` allows them: minutes:seconds or hours:minutes:seconds? Default now: minutes:seconds only, since the length is fixed at 25 minutes. — owner: Богдан Желіба, due: before `/sdd:specify custom-durations`
- [x] Does AC-12 (time asleep counts as elapsed) hold in Chrome on the Owner's own computer? It is inferred from the time rule (ADR-0002) and not verified by any source. **Resolved 2026-12-13: yes.** The Owner checked it by hand during ship, with a real sleep in desktop Chrome: the period showed as finished on waking. — owner: Богдан Желіба, due: before `/sdd:ship focus-period`
- [x] Should the design canon be set up with `/sdd:design-system` before designing this feature, the first one with a screen (roadmap D2)? **Resolved 2026-12-12: yes.** `docs/design-system.md` (Figma canon) was created before `/sdd:design focus-period`. — owner: Богдан Желіба, due: before `/sdd:design focus-period`
- [x] Are the break lengths the classic 5 minutes (short) and 15 minutes (long), as the rest of roadmap D1 assumes? **Resolved 2026-12-13: yes, 5 and 15 minutes** (owner decision; adjustable later in `custom-durations`). — owner: Богдан Желіба, due: before `/sdd:specify focus-break-cycle`

## Test plan

<!-- plan-tests (size S → inline). Every §5 AC maps to ≥1 test; levels are generic (no tool names). `implement` reads this map and writes the red tests against it; it does not re-decide the levels. -->

**Levels used** (`target_surfaces: [web-frontend]`): **unit**: the pure reducer in `src/core/`, with fixed `now` values. **component**: `FocusTimer` / `ConfirmDialog` / `useFocusPeriod` rendered in isolation, with a controlled clock and timers. **e2e-through-UI**: the `ux-flows.md` flows driven through the built app in a real browser, with a controlled clock.
Not used: integration (`<!-- N/A: this slice owns no dependency; nothing is stored, no network -->`), contract (`<!-- N/A: no boundary between participants; core↔ui is an in-process typed call -->`), visual-regression (`<!-- N/A: one screen with simple states; the repo has no snapshot-diff tool and the owner chose not to add one -->`), load (see below).

### AC coverage

| AC (spec.md §5) | Test name (intent-based) | Level | Expected outcome |
|---|---|---|---|
| AC-01 | starting an idle period makes it running with the full length left | unit | Running; the remaining time equals 25:00 at the start time |
| AC-01 | each second from 25:00 down to 00:01 is shown exactly once, in order | component | Stepping the clock one second at a time shows 1500 distinct values, none skipped or repeated; Start is replaced by Pause and Reset |
| AC-01 | Owner starts a focus period and sees it count down | e2e-through-UI | After Start the time goes 25:00 → 24:59, the state reads "Running", and Pause and Reset are offered |
| AC-02 | pause keeps the exact remaining time and resume continues from it | unit | Pausing at 12:34.4 keeps 754.4 s; after any pause length, resuming leaves 754.4 s and the first change comes 0.4 s later |
| AC-02 | paused display stays frozen and resumes counting from the same value | component | Display stays at 12:34 across a long clock advance, shows "Paused" with Resume and Reset, then counts down after Resume |
| AC-02 | Owner pauses, waits and resumes without losing focus time | e2e-through-UI | Paused time stays put while the clock moves on; after Resume the countdown continues from the paused value |
| AC-03 | confirming the reset question makes a running or paused period idle | unit | Both running and paused (including paused at 25:00) → idle at 25:00 after the reset is confirmed |
| AC-03 | Reset opens an in-page question and confirming it returns to idle | component | The question opens; confirming closes it and shows 25:00 with Start |
| AC-03 | Owner resets a period under way after confirming | e2e-through-UI | Reset → question → confirm → idle at 25:00 |
| AC-04 | declining the reset question changes nothing | unit | Running stays running with the same end time; paused keeps its remaining time |
| AC-04 | Cancel, Esc and a click outside each decline and return focus to Reset | component | For each of the three, the question closes, the state is unchanged, the countdown kept going behind the open question, and focus is on Reset |
| AC-04 | Owner backs out of a reset by Cancel, Esc or clicking outside | e2e-through-UI | In a real browser dialog the countdown keeps going behind it; after each way of declining, the period is unchanged and focus is on Reset |
| AC-05 | the period finishes while the reset question is open | unit | Once the end time passes with the question open, the state is finished and the question flag stays set; declining → finished, confirming → idle |
| AC-05 | question stays open over a finished period, with focus kept inside | component | Behind the open question the time shows 00:00 and "Focus finished"; focus stays in the question; declining puts focus on Reset, confirming shows idle 25:00 |
| AC-05 | Owner is still deciding on the reset when the period ends | e2e-through-UI | The question stays open while the page behind shows finished; declining lands on finished with focus on Reset |
| AC-06 | reaching zero makes the period finished | unit | At the end time the state is finished, and Reset goes straight to idle without a question |
| AC-06 | finished screen shows the message, the controls and focus on Reset | component | 00:00, the exact message, Start unavailable, no Pause, focus on Reset; Reset → idle 25:00 with no question |
| AC-06 | Owner lets a period run to the end and resets it | e2e-through-UI | After the clock passes 25:00 the page shows finished with focus on Reset; Reset → idle 25:00 |
| AC-07 | a finished period cannot be started | unit | A start action on a finished period leaves it finished |
| AC-07 | Start is unavailable in the finished state and the message points to Reset | component | Start is visible but unavailable (announced as unavailable, not focusable); the message text is shown |
| AC-07 | Owner cannot start a new period without resetting first | e2e-through-UI | In the finished state Start does nothing, and Tab skips it |
| AC-08 | a stale Pause after the end time finishes the period, never pauses it | unit | Pause with `now` past the end time and no tick in between → finished, never paused |
| AC-08 | pressing Pause after the end passed shows finished, not paused at 00:00 | component | Clock advanced past the end with no timer fired, then Pause → the finished screen; "Paused" is never shown |
| AC-09 | displayed seconds round up | unit | The view at the start shows 25:00; with 0.3 s left it shows 00:01; 00:00 only for finished |
| AC-09 | 00:00 appears only on the finished screen | component | During the final second 00:01 is shown; 00:00 appears together with "Focus finished" |
| AC-10 | remaining time stays within the period length on any clock jump | unit | A backward jump of 10 s or 2 h at 12:00 left → still 12:00, then 11:59 one second later; a forward jump not past the end → less time left, never below 00:00; a forward jump past the end → finished |
| AC-10 | the display never goes above 25:00 or below 00:00 on a clock jump | component | Same jumps applied to the rendered timer → the display follows the unit outcomes |
| AC-11 | returning after 7 minutes away shows the true remaining time at once | component | 20:00 left, clock advanced 7 min with no timers fired, then a visibility change → 13:00 ±1 s shown immediately |
| AC-11 | Owner comes back from another tab after 7 minutes | e2e-through-UI | Tab hidden, clock moved 7 min with no updates, tab shown → 13:00 ±1 s within 1 s |
| AC-12 | returning after sleep past the end shows finished at once | component | 15:00 left, clock advanced 30 min with no timers fired; each return signal (tab visible, window focus, next update) → finished |
| AC-12 | Owner wakes the computer after the period should have ended | e2e-through-UI | Sleep simulated as a 30-min clock jump with no updates, then a return → finished within 1 s (real sleep is checked by hand at ship, §8) |
| AC-13 | a second tab gets its own idle period and cannot touch the running one | e2e-through-UI | Tab 1 running; a second, separate browser context opens at idle 25:00; acting in tab 2 leaves tab 1 running and counting |
| AC-14 | a Pause within 500 ms of Start is ignored | unit | Pause 499 ms after Start → still running; Pause at 500 ms or later → paused |
| AC-14 | double-clicking Start leaves the period running | component | Start, then Pause pressed 200 ms later → "Running", Pause still offered |
| AC-14 | Owner double-clicks Start | e2e-through-UI | A real double-click on Start leaves the period running, not paused |
| AC-15 | a stale Reset after the end time finishes the period without a question | unit | Reset with `now` past the end time → finished, question flag not set; a second Reset → idle |
| AC-15 | the first Reset after the end passed shows finished and the second resets | component | Clock past the end with no timer fired, Reset → finished screen, no question, focus on Reset; Reset again → idle 25:00 |

### Edge cases / error paths

Error and authorization ACs each have their own rows above (AC-04, AC-05, AC-07, AC-14: error; AC-13: authorization). These boundary cases are also tested:

- `now` exactly equal to the end time → expected: finished, never running with 00:00 shown (unit).
- Pause exactly 500 ms after Start → expected: paused; at 499 ms → ignored (unit, see AC-14).
- A paused period whose remaining time is 0.4 s → expected: shows 00:01 and stays paused; after resuming it finishes 0.4 s later (unit).
- Opening or reloading the page while a period runs → expected: idle at 25:00, no "leave this page?" warning (e2e-through-UI, §3).
- Esc pressed after the period finished behind the open question → expected: question closes, finished state, focus on Reset (component, see AC-05).
- A click inside the question's box that is not on a button → expected: the question stays open (component; it is not a click outside).
- A hidden tab with updates throttled to one per 60 s → expected: the state becomes finished at the first update after the end time, ≤ 60 s late, and is checked as state, not screen (component, §6 hidden-tab row).
- Keyboard only: Tab and Enter reach every available control in each state, and an unavailable Start is skipped → expected: every flow can be finished without a mouse; the state is shown as text (e2e-through-UI, §6 keyboard row).
- Start, Pause and Reset each produce a visible change ≤ 100 ms after the press (e2e-through-UI, §6 response row).

### Test data

- **Seed strategy:** no stored data and no fixtures (`data-model.md` §Test fixtures). Unit tests build reducer states inline from a fixed start time (e.g. `T0`) plus offsets in ms; component and e2e-through-UI tests set the clock to a fixed start time and move it forward explicitly. No test reads the real time.
- **Integration dependency:** none. This slice owns no store, cache or network (`<!-- N/A: no integration tier -->`). The existing settings record is untouched and already covered by `src/storage/settings.test.ts`.
- **Cleanup boundary:** per test. Each component test unmounts and restores real timers and the real clock; each e2e-through-UI test opens a fresh page in a fresh browser context, so no state leaks between runs (state lives only in tab memory and disappears with the page).

### NFR validation (load)

<!-- N/A: no numeric NFR for load (throughput / concurrency) — single-user, in-tab app; the numeric timing NFRs in §6 are single-action checks, mapped below to component and e2e-through-UI rows -->

§6 timing and accessibility NFRs → where they are verified:

- Accuracy ±1 s, tab visible → component (AC-01, AC-09 rows).
- Correct to ±1 s within 1 s of returning to the tab → e2e-through-UI (AC-11 row).
- Finished ≤ 1 s after the end time, tab visible → component (AC-06 row).
- Finished ≤ 60 s late while hidden → component (the hidden-tab edge case).
- Visible response ≤ 100 ms → e2e-through-UI (the response edge case).
- Keyboard use, state as text → e2e-through-UI (the keyboard-only edge case).
- Latest desktop Chrome → every e2e-through-UI test runs on Chromium in CI.

### CI placement

- **On every push and PR:** unit + component, the fast suites (`npm test`), plus lint and build.
- **Also on every push and PR:** e2e-through-UI (`npm run test:e2e`). The suite is small (one spec file, AC-01–AC-14 flows) and CI already runs it on every push/PR (ADR-0004), so it is not moved to a schedule.
- **By hand at ship:** real laptop sleep for AC-12 (§8 open question).
