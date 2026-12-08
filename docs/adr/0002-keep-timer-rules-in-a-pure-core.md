---
status: Accepted
owner: "Богдан Желіба"
reviewers: []
updated_at: "2026-12-08"
feature_size: "n/a (foundation)"
ticket: ""
---

# 0002 — Keep timer rules in a pure core with a thin React UI

- **Status:** Accepted
- **Date:** 2026-12-08
- **Deciders:** Богдан Желіба (owner), during `/sdd:survey` (greenfield foundation)

## Context

The app's value lies in timer rules: remaining time, focus → break transitions, and a long break after every N focus sessions. Where those rules live decides how they're tested and whether they stay correct when the browser slows timers in a background tab. This layout is followed by every feature.

## Decision drivers

- Test-first development needs the rules testable without rendering the UI or waiting in real time.
- Background tabs throttle `setInterval`/`setTimeout`, so time must come from timestamps, not counted ticks (architecture map §Constraints).
- The project is small, so the structure should add little ceremony.

## Considered options

1. **Pure core + thin UI**: rules in plain TypeScript functions in `src/core/` that take `now` as input. React in `src/ui/` only renders and forwards actions.
2. **Everything in components**: rules inside React components and hooks.
3. **Full hexagonal layers**: domain / application / adapters / ports, as in a large backend.

## Decision outcome

**Chosen:** Pure core + thin UI. It makes the rules trivially unit-testable with fixed `now` values and keeps drift-proof time handling in one place, without hexagonal ceremony.

## Consequences

**Positive**
- Core tests are fast and deterministic, with no fake timers or rendering.
- A framework swap would leave the core untouched.

**Negative**
- More files and an explicit boundary to respect. Contributors must not call `Date.now()` or touch the DOM inside `core`.

**Neutral**
- The boundary is enforced with an ESLint `no-restricted-imports` rule rather than by convention alone.

## Links

- Architecture map: [[../architecture-map.md]] §Module inventory, §Conventions (Time)
- Related ADR: [[0001-build-with-react-typescript-and-vite]]
