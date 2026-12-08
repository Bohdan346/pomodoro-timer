---
status: Draft
owner: "Богдан Желіба"
updated_at: "2026-12-08"
depth: "medium"
---

# Idea brief — pomodoro-timer

## 1. Raw idea

**Product idea**

I want to build a personal tool that helps me stay focused on my tasks using the Pomodoro technique.

The main functionality is a timer that tracks my focus and break periods, helping me maintain a balance between work and rest.

**Problem**

I haven't tried other Pomodoro tools yet, but I often forget to take breaks while working. I tend to get absorbed in my work, which leads to energy depletion, reduced concentration, and decreased productivity throughout the day.

**Goal**

My goal is to develop a tool that helps me manage my focus time, reminds me to take regular breaks, and allows me to maintain consistent energy levels and productivity throughout the working day.

## 2. Problem

- The owner often forgets to take breaks while working: they get absorbed in the work and don't notice time passing. *(owner-reported)*
- The impact: energy runs out, concentration drops, and productivity falls over the day. *(owner-reported; no measurements)*
- The owner hasn't tried any existing Pomodoro tool, so it hasn't been checked whether one already fixes this. *(owner-reported)*
- The outcome the owner wants: regular breaks actually get taken during the working day, and energy and productivity stay steady. *(owner-reported; how to tell whether this is happening isn't defined yet; see §8)*
- The proposed solution is separate from the problem: a timer that tracks focus and break periods and reminds the owner to take a break.

## 3. Users

- The only user is the owner, a single person using it for their own focused work. *(owner-reported: "personal tool")*
- No other users, teams or operators are involved.

## 4. Why now

- The main reason is learning: this is a pet project, and building it is the point. *(owner-reported, Q2)* That's why using an existing Pomodoro app instead was ruled out as an alternative.
- No outside trigger or deadline has been established.

## 5. Out of scope

Out of scope for v1 (owner decisions, Q4 and Q5):

- **Browser/system notifications and sounds.** The owner chose a visual-only cue when a period ends.
- **History and statistics of completed sessions.** Not chosen for v1. As a result, the app won't record whether breaks were actually taken.
- **Task labels on focus sessions.** Not chosen for v1.

Constraints the owner requires:

- **Runs as a web app in the browser.** *(Q3)*
- **The project goes through the full SDD lifecycle:** discovery → requirements → design → implementation → testing → deployment. *(Q6)*
- **The tech stack isn't chosen yet.** That's left to `/sdd:survey`.

## 6. Risks

1. **A visual-only cue may not reach an absorbed user.** The stated problem is that the owner gets absorbed and forgets breaks. A cue that only changes the page or tab title is the one most likely to be missed when another window has focus. The owner accepted this risk knowingly (Q4), because learning, not fixing break habits, is the primary goal (Q6). It's reversible: notifications or sound can be added later without reworking the core timer. *(assumption, not tested)*
2. **There's no way to tell if breaks improve.** With no history in v1, any improvement in break habits can only be judged by impression. This is acceptable because daily use and better habits are explicitly secondary (Q6). *(owner decision)*
3. **Timer accuracy in a background tab.** Browsers can slow down timers in background tabs, so a naive countdown might drift. This should be handled at design time by working from elapsed wall-clock time. *(assumption from general browser behaviour; not checked in this interview, and it doesn't change the decision)*

Evidence ledger:

| Claim / question | Class | Source / origin | Finding / limit |
|---|---|---|---|
| Owner forgets breaks, and energy and focus drop | owner-reported | Raw idea §1 | Not measured |
| Existing Pomodoro tools not tried | owner-reported | Raw idea §1 | Using an existing app was ruled out because the goal is learning (Q2) |
| Primary goal is learning the full SDD lifecycle | owner-reported | Q2, Q6 | — |
| Platform is a browser web app | owner decision | Q3 | — |
| Visual-only cue | owner decision | Q4 | Accepted against the risk above |
| v1 scope is the timer, custom durations and the long-break cycle | owner decision | Q5 | — |

Critique was done inline by the interviewer. No independent devil's-advocate review was run, because this is a personal, low-stakes and reversible project. No external research was done, because no factual gap would change the decision.

## 7. Recommendation

**Direction (the owner accepted it, Q7):** build a personal Pomodoro timer as a browser web app. It's a learning project, used to go through the whole SDD lifecycle: discovery → spec → design → implementation → tests → deployment.

**v1 scope:**

- A focus/break timer with start, pause and reset.
- Custom focus and break durations.
- The long-break cycle: a longer break after every 4 focus sessions, with a session counter.
- A visual-only cue when a period ends.

**What success looks like:** the full lifecycle is completed, and the result is a working timer the owner can use in daily work. Daily use and better break habits are welcome but secondary. *(Q6)*

**Main tradeoff:** a smaller, simpler v1 (no notifications, sound or history) at the cost of weaker help with the original break-forgetting problem.

**Alternatives considered and rejected:**

- **Use an existing Pomodoro app.** Rejected because building it is the goal (Q2).
- **Native macOS app, cross-platform desktop app, or command-line tool.** Rejected in favour of the web app (Q3).
- **Notification plus sound, or a reminder that repeats until acknowledged.** Rejected in favour of a visual-only cue (Q4).

**Outcome: ready-for-specify**

**Next action:** the repository is empty, so first run `/sdd:survey` to choose the stack and layout, then `/sdd:scaffold`, then `/sdd:specify pomodoro-timer`.

## 8. Open questions

| Unknown | Consequence | Blocking? | Verification action | Owner |
|---|---|---|---|---|
| Where to deploy (hosting target) | Shapes the build and release steps of the lifecycle | Nonblocking | Decide during `/sdd:survey` or `/sdd:design` | Богдан Желіба |
| Tech stack for the web app | Decides what's learned and how the project is laid out | Nonblocking | Decide during `/sdd:survey` | Богдан Желіба |
| Default durations and long-break interval (classic 25/5/15 minutes, every 4 sessions, assumed) | Small UX detail | Nonblocking | Confirm during `/sdd:specify` | Богдан Желіба |
