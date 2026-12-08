---
status: Accepted
owner: "Богдан Желіба"
reviewers: []
updated_at: "2026-12-08"
feature_size: "n/a (foundation)"
ticket: ""
---

# 0003 — Store settings in browser localStorage, with no backend

- **Status:** Accepted
- **Date:** 2026-12-08
- **Deciders:** Богдан Желіба (owner), during `/sdd:survey` (greenfield foundation)

## Context

v1 includes custom focus and break durations (idea brief §7), which should survive a page reload. History and stats are out of scope (idea brief §5), so the only thing to save is one small settings object for one person.

## Decision drivers

- A personal, single-user tool (idea brief §3).
- Static hosting with nothing to operate (ADR-0004).
- A small v1 scope.

## Considered options

1. **localStorage, no backend**: one versioned JSON object in the browser.
2. **No persistence**: settings reset on every reload.
3. **Small backend + database**: an API server with a database, synced across devices.

## Decision outcome

**Chosen:** localStorage with no backend. It keeps settings across reloads with no server to build, host or secure, and the app deploys as static files.

## Consequences

**Positive**
- No backend, no database, no migrations, and no hosting cost.
- A single adapter module (`src/storage/settings.ts`) is the only code touching storage.

**Negative**
- Settings don't sync across browsers or devices, and clearing site data wipes them.

**Neutral**
- A schema change is handled by a version field plus a read-time upgrade. Adding a backend later (for example for history sync) would need a new ADR and would only replace the storage adapter.

## Links

- Idea brief: [[../idea-brief.md]] §5, §7
- Architecture map: [[../architecture-map.md]] §Datastores, §Conventions (Persistence)
- Related ADR: [[0004-ci-with-github-actions-deploy-to-github-pages]]
