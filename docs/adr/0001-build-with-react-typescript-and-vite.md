---
status: Accepted
owner: "Богдан Желіба"
reviewers: []
updated_at: "2026-12-08"
feature_size: "n/a (foundation)"
ticket: ""
---

# 0001 — Build the app with React, TypeScript and Vite

- **Status:** Accepted
- **Date:** 2026-12-08
- **Deciders:** Богдан Желіба (owner), during `/sdd:survey` (greenfield foundation)

## Context

`docs/idea-brief.md` sets out a personal Pomodoro timer that runs as a browser web app. The main goal is learning: taking a project through the full SDD lifecycle. The repo is empty, so a language and a UI framework have to be chosen before any feature can be specified. Every later file depends on this choice.

## Decision drivers

- A browser web app is required (idea brief §5, interview Q3).
- Learning value: the skills should carry over to other work (idea brief §4, interview Q2).
- Test-first development is the SDD default, so the stack needs a fast, well-supported test toolchain.

## Considered options

1. **React + TypeScript + Vite**: the most widely used UI library, with the largest ecosystem.
2. **Vanilla TypeScript + Vite**: no framework, with the page updated directly through the DOM.
3. **Svelte + TypeScript + Vite**: a compiler-based framework with little boilerplate.
4. **Vue + TypeScript + Vite**: a middle ground with a gentle learning curve.

## Decision outcome

**Chosen:** React + TypeScript + Vite. It gives the most transferable learning and the best support from tooling and AI assistants, and Vite pairs naturally with Vitest for test-first work.

## Consequences

**Positive**
- A large ecosystem and plenty of documentation. React Testing Library and Playwright are both first-class.
- TypeScript catches type errors at build time.

**Negative**
- React adds concepts a single-screen timer doesn't strictly need (hooks, re-render rules, effect cleanup).
- Ticking clocks inside effects are a classic source of bugs, which is mitigated by keeping time logic in pure `core` (ADR-0002).

**Neutral**
- Changing framework later means rewriting `src/ui/`. The pure `src/core/` would survive unchanged.

## Links

- Idea brief: [[../idea-brief.md]] §4, §5
- Architecture map: [[../architecture-map.md]] §Stack
- Related ADR: [[0002-keep-timer-rules-in-a-pure-core]]
