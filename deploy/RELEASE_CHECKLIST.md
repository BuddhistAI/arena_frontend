# Frontend release checklist

Target: the existing Indrajala Render service `srv-d28sno6r433s73bu53mg`,
Singapore, linked to `main` with automatic deployment enabled. The verified
live baseline is `89cdb75513d18ca635baa2476e1f6ede315db574`.

This is an operator checklist. Unchecked items are not claims that an action
has run. Record test results in the release record; do not add credentials.
See [README.md](README.md) for the verified settings and commands.

## Before merging to main

- [ ] Verify Render's stored `OpenPecha/openpecha_evalai_frontend` integration resolves to the intended `BuddhistAI/arena_frontend` repository and release commit.
- [ ] Record the exact backend/frontend release commits and previous Render deploy IDs for rollback.
- [ ] Pass TypeScript, unit tests, production build, and desktop/mobile Playwright checks on an authorized runner.
- [ ] Set the reviewed native build command to `npm ci --include=dev && npm run typecheck && npm test && npm run build`, using Node.js 24.
- [ ] Verify public `VITE_` build values, API URL, Auth0 callback/origin settings, and matching API CORS configuration.
- [ ] Confirm the backend release is migrated and serves `/platform/options`, `/platform/evaluations`, `/platform/resources`, and `/platform/support`.
- [ ] Confirm the backend uses one Uvicorn worker per process and its replica count is recorded; account for legacy request-local work during restarts.
- [ ] Confirm every backend replica runs the privacy-aware release before the separately enabled private-study import.
- [ ] Coordinate the merge/deploy order: both services currently auto-deploy from `main`.

## After the frontend deployment

- [ ] Record the actual Render deploy ID, frontend commit, time, and outcome.
- [ ] Verify public Find AI, Evaluate AI, Leaderboards, Resources and Support pages, including empty/error states.
- [ ] Verify direct `/find`, `/studio`, and `/callback` navigation, plus a missing asset returning 404.
- [ ] Verify sign-in, contributor draft/case submission, owner review, team access and sign-out without exposing private data.
- [ ] Verify Human voting, AI voting and Script scoring remain separate; any paid test has an explicit approved cap.
- [ ] Keep the preceding artifact/deploy available; coordinate any backend rollback with its database plan.

## Release record

| Field | Value |
| --- | --- |
| Frontend release commit | Pending |
| Matching backend commit | Pending |
| CI/test evidence | Pending |
| Render deploy ID | Pending |
| Release time and outcome | Pending |
| Rollback deploy/artifact | Pending |
