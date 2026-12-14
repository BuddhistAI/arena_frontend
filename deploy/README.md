# Frontend release guide

This repository produces a static React application. The checked-in container
serves it on port **8080**, with a fallback to `index.html` for routes such as
`/find`, `/evaluate`, `/leaderboards`, `/studio`, `/resources`, and `/callback`.
It does not deploy infrastructure or modify a hosting account.

## Verified Render deployment

The project owner confirmed the **Indrajala** Render workspace. A read-only
inspection of the connected Render account on 14 December 2026 established the
following existing services. These are observed settings, not changes applied
by this guide.

| Item | Verified value |
| --- | --- |
| Workspace | `Indrajala` — `tea-cil996lph6eg6kfrnkvg` |
| Frontend service | `srv-d28sno6r433s73bu53mg` — Node web service, Starter, one instance, Singapore |
| Backend service | `srv-d21j707gi27c73e03p5g` — native Python web service, Singapore |
| Deployment branch | `main` for both services; automatic deployment enabled |
| Frontend repository stored in Render | `https://github.com/OpenPecha/openpecha_evalai_frontend` |
| Frontend live commit at inspection | `89cdb75513d18ca635baa2476e1f6ede315db574` |
| Frontend build command at inspection | `npm install; npm run build` |
| Frontend start command at inspection | `npm run preview` |
| Frontend port | `10000`; `vite.config.ts` reads Render's `PORT` value |

Find the existing service in the [Render Dashboard](https://dashboard.render.com/)
using its service ID. Render still stores the older OpenPecha repository URL;
verify that the integration follows the intended repository transfer to
`BuddhistAI/arena_frontend` and can read the chosen release commit before changing
the source configuration. A historical URL alone is not evidence of a broken
integration. Record the actual deploy commit from Render's deploy history.

Because automatic deployment is enabled on `main`, a merge or push to that
linked branch is a production release action. Coordinate the backend and
frontend release order before merging. Render documents the trigger behavior
in [Automatic deploys](https://render.com/docs/deploys#automatic-deploys).

At inspection, [buddhistai.org](https://buddhistai.org/) still showed the older
Human Eval / Benchmark Eval navigation, and
[api.buddhistai.org/docs](https://api.buddhistai.org/docs) advertised the existing
API without `/platform` routes. The matching backend release must be ready
before this frontend is made public. The backend was observed with **two
instances**. Its PostgreSQL-backed AI queue and spending admission support
multiple replicas; one Uvicorn worker per process remains the documented
configuration. One replica is an operational simplification while legacy
request-local queues and per-process metrics remain. Coordinate pending legacy
work during restarts, and complete the backend's two-phase private-study import
sequence before introducing private study material.

The checked-in `public/CNAME` still names `eval.pecha.tools`, and repository
metadata reports GitHub Pages enabled. These historical settings do not replace
the verified Render service or authorize DNS changes. No Render setting,
deployment, or domain was changed while preparing this documentation.

Use [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md) to record the actual release.

## Public build configuration

Use Node.js 24, matching the CI workflow, for the build. Vite embeds these values in the downloadable
JavaScript; none may contain a service secret.

| Setting | Purpose |
| --- | --- |
| `VITE_SERVER_URL` | Absolute public origin of the matching API, with no trailing route prefix unless the API is actually mounted there. Required by the container build. |
| `VITE_AUTH0_DOMAIN` | Existing Auth0 tenant domain. |
| `VITE_AUTH0_CLIENT_ID` | Public identifier of the existing Auth0 SPA application. |
| `VITE_AUTH0_AUDIENCE` | API audience, matching the backend's `AUTH0_AUDIENCE`. |
| `VITE_AUTH0_REDIRECT_URI` | Optional explicit callback URL; the app otherwise uses the current origin plus `/callback`. |
| `VITE_USERBACK_ID` | Optional feedback widget configuration. |

Keep OpenRouter keys, AWS secrets, database URLs, Auth0 management secrets and
GitHub App private keys on the backend. Do not put them in a `VITE_` variable.
Changing a build setting requires rebuilding the frontend; setting it only on
an already-built Nginx container does not change the browser application.

The container deliberately requires an absolute API URL. It serves static files
and does not proxy `/api`. A separate reverse proxy can provide that arrangement,
but its routing needs to be configured and tested separately.

## Release through the existing Render service

Keep the existing service and its domains. For the native Node build, replace
the observed build command with this sequence after review:

```bash
npm ci --include=dev && npm run typecheck && npm test && npm run build
```

`npm ci` uses the committed lockfile; the `&&` chain stops a failed installation
or check before publishing an artifact. The explicit development dependencies
provide TypeScript, Vite and the test tools even if the hosting environment
omits them by default. Use Node.js 24, matching CI. Set the public build variables
listed above on this existing service before building, including
`VITE_SERVER_URL=https://api.buddhistai.org` after that API has the matching
release.

The observed native start command is `npm run preview`; it binds the configured
Render port through `vite.config.ts`. This documents the existing deployment
path, not a newly applied hosting configuration. The packaged Nginx container
below provides a dedicated static server. A move to that container or a Render
Static Site is a separate hosting change, and is not required to create a new
service merely to release these application changes.

Before the frontend deploy, verify the backend's migration and `/platform`
endpoints, the selected frontend commit, and Auth0/CORS alignment. After the
deploy, record its Render deploy ID and commit, and check direct visits to
`/find`, `/studio`, and `/callback` on the public domain. Do not mark a release
successful only because its build completed.

## Build and run the container

Set the public build settings above in the shell or the build service, then run:

```bash
docker build \
  --build-arg VITE_SERVER_URL \
  --build-arg VITE_AUTH0_DOMAIN \
  --build-arg VITE_AUTH0_CLIENT_ID \
  --build-arg VITE_AUTH0_AUDIENCE \
  --build-arg VITE_AUTH0_REDIRECT_URI \
  --build-arg VITE_USERBACK_ID \
  --tag buddhistai-frontend:release .
```

Run a local review instance bound only to loopback:

```bash
docker run --rm --name buddhistai-frontend \
  --publish 127.0.0.1:8080:8080 \
  buddhistai-frontend:release
```

Put the container behind the existing HTTPS ingress when an operator deploys it.
For an immutable release, record the built image digest and pin base-image
digests once the build has passed the host's image policy. The Dockerfile uses
the [NGINX unprivileged image](https://github.com/nginx/docker-nginx-unprivileged)
and does not need a privileged port.

The build context excludes local environment files and service key files.
Local `node_modules` and `dist` are also excluded, so an image is built from its
committed source and npm lockfile rather than a previous local build.

## Optional static hosting

The verified frontend currently runs as a Render Node web service. If an
operator later chooses static hosting, a static host can serve `dist/`:

```bash
npm ci
npm run typecheck
npm test
npm run build
```

Set the public build variables in that host before the build. Configure a SPA
rewrite to `/index.html` with HTTP 200 for application routes. The existing
`public/_redirects` covers hosts that recognize that format; other hosts need
their own equivalent. Exclude missing `/assets/*` from the rewrite so an absent
JavaScript file returns a real 404.

For a Render Static Site, set the publish directory to `dist` and configure
rewrites in that site's settings; do not assume `_redirects` is imported.
See [Render Static Sites](https://render.com/docs/static-sites) and
[Vite static deployment](https://vite.dev/guide/static-deploy).

## Authentication and backend alignment

Use the existing Auth0 application. Its allowed callback URLs must include the
release site's `/callback`; allowed web origins and logout URLs must include
the release site origin. On the backend, `ALLOWED_ORIGINS` must include that
same origin. These are operator configuration requirements, not changes made
by this repository.

Before switching traffic, verify that the intended backend advertises
`GET /platform/options`, `GET /platform/evaluations`, `GET /platform/resources`
and `GET /platform/support`. Then test a normal contributor account through
draft creation, case submission, owner review and team access. Use an explicit
small inference cap for a real AI run; cost-estimate requests do not run models.

## Browser validation and CI

`.github/workflows/platform-ci.yml` contains type, unit, build and Playwright
checks. Running the same browser checks on an authorized CI runner requires the
Chromium binary and its operating-system dependencies:

```bash
npm ci
npx playwright install --with-deps chromium
npx playwright test
```

The Playwright configuration launches its own local Vite server with test-only
Auth0 identifiers. The tests route API responses locally; they must not target a
production API or use real credentials. The suite checks both desktop and
mobile views and includes accessibility checks. Inspect `playwright-report/`
and `test-results/` when a check fails.

The development workspace could run TypeScript and unit checks, but did not
have a Docker runtime or a working downloadable Chromium binary. Therefore a
successful container build, container health check and remote browser run must
be recorded on an operator's runner before calling the release verified.

For the container itself, confirm `/healthz`, a direct `/find` request and a
direct `/callback` request all respond successfully, and an unknown
`/assets/missing.js` responds 404. Keep the previously deployed image or static
artifact available for frontend rollback; database rollback is a separate
backend operation.
