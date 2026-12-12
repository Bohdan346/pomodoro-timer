---
status: Draft
owner: "Богдан Желіба"
reviewers: []
updated_at: "2026-12-12"
feature_size: "S"
---

# Data model — focus-period

> **Outcome: no schema change.** This slice persists nothing: timer state lives in the open tab only and is lost on reload (spec §3, SAD §2, SAD §8 Persistence). The repo has no database and no migration tool (repo ADR-0003, `architecture-map.md` §Migrations: "none"), so **zero migrations are staged**. This document records the one existing store the feature sits next to and confirms the feature leaves it untouched.

## ER diagram

The only persisted record in the repo is the settings object in `localStorage`. focus-period neither reads nor writes it (SAD §5, the "Settings store" container: "Not used by this slice").

```mermaid
erDiagram
    SETTINGS_V1 {
        int version "always 1"
        int focusMinutes "positive integer, default 25"
        int shortBreakMinutes "positive integer, default 5"
        int longBreakMinutes "positive integer, default 15"
        int longBreakInterval "positive integer, default 4"
    }
```

## Entities

### `pomodoro.settings.v1` (existing, untouched)

One versioned JSON object under one `localStorage` key, owned by `src/storage/settings.ts` (repo ADR-0003). It's shown for context only.

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `version` | number | must equal `1` | A shape change means a new version plus a read-time upgrade. This takes the place of migrations |
| `focusMinutes` | number | positive integer | Default 25. focus-period uses a 25-minute constant in `src/ui/` instead (SAD §2) until `custom-durations` reads it from here |
| `shortBreakMinutes` | number | positive integer | Default 5 |
| `longBreakMinutes` | number | positive integer | Default 15 |
| `longBreakInterval` | number | positive integer | Default 4 |

**Aggregate root:** root (a single record, single user).
**Access patterns:** none in this slice.
**Constraints:** validated on read. Missing, unparseable or invalid data falls back to `DEFAULT_SETTINGS` (`CLAUDE.md` §Errors).

### Focus-period state (in memory only, not persisted)

The settle-first reducer's state (`endsAt`, `lastNow`, `startedAt`, the reset-question flag; ADR-0001) lives in React state in `src/ui/` and is never written to storage. It isn't a stored entity, so it has no schema, no key and no version. If a later feature keeps a running period across reloads, that feature adds a new storage version and its own `data-model` pass.

## Indexes

None. No flow in SAD §6 reads or writes a store (each state note reads "tab memory only, nothing is persisted"), so there's no query to serve. `localStorage` has no indexes in any case.

| Index | Columns | Query it serves |
|---|---|---|
| — | — | No persisted queries in this slice |

## Test fixtures

None added. Core tests build reducer states inline with fixed `now` values (`CLAUDE.md` §Tests). The existing `src/storage/settings.test.ts` already covers the settings record, and this feature doesn't change it.
