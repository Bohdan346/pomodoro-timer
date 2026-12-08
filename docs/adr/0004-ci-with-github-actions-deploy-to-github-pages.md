---
status: Accepted
owner: "Богдан Желіба"
reviewers: []
updated_at: "2026-12-08"
feature_size: "n/a (foundation)"
ticket: ""
---

# 0004 — Run CI with GitHub Actions and deploy to GitHub Pages

- **Status:** Accepted
- **Date:** 2026-12-08
- **Deciders:** Богдан Желіба (owner), during `/sdd:survey` (greenfield foundation)

## Context

The project counts as a success only once it has gone through the full lifecycle, including deployment (idea brief §7, interview Q6). The app is static files (ADR-0003), so any static host works. A CI pipeline is also needed to run lint, tests and the build on every push.

## Decision drivers

- Deployment is part of the success criteria.
- Learning value: writing CI/CD configuration by hand.
- Free for a personal project, with as few third-party accounts as possible.

## Considered options

1. **GitHub Actions + GitHub Pages**: one workflow tests, builds and publishes on `main`.
2. **GitHub Actions for CI + Netlify/Vercel**: the host deploys from the repo, with per-PR previews.
3. **GitHub Actions + Cloudflare Pages**: a global CDN and previews, but an extra account and API token.
4. **Decide later**: CI only, with hosting left open.

## Decision outcome

**Chosen:** GitHub Actions + GitHub Pages. Everything stays in one place, it costs nothing, and the whole CI/CD flow is explicit, hand-written config, which matches the learning goal.

## Consequences

**Positive**
- One platform and no extra accounts. The pipeline is fully visible in `.github/workflows/`.
- Lint, unit, e2e and build gates run before every deploy.

**Negative**
- No automatic per-PR preview URLs.
- The site is served from `/pomodoro-timer/`, so Vite's `base` must match the repo name and assets break if the repo is renamed.

**Neutral**
- The owner must create the GitHub repo and set Pages → Source to "GitHub Actions" before the first deploy. Switching hosts later only touches the deploy job and `base`.

## Links

- Idea brief: [[../idea-brief.md]] §7
- Architecture map: [[../architecture-map.md]] §Stack, §Constraints
- Related ADR: [[0003-store-settings-in-localstorage-without-a-backend]]
