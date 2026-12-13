# How the app works

The app has one job: show which platform, environment, version and commit are running, so every deployment can be checked at a glance. It has no database, no secrets and one runtime dependency (Express).

## Two ways to run

| Mode | Used by | What runs | Where the page gets its data |
|---|---|---|---|
| Static | Amplify Hosting, Vercel, Netlify (and any static host) | Nothing: the platform's CDN serves the files in `public/` | `build-info.json`, written during the build |
| Server | Elastic Beanstalk, Heroku, Railway, DigitalOcean App Platform | `npm start` → `server.js` on the port in `PORT` | `build-info.json` first, then `/api/info` for the runtime data |

Both modes use the same two commands, which every platform understands: `npm run build` and `npm start`.

## Files

| File | What it does |
|---|---|
| `package.json` | Name, version (shown on the page), Node.js version (`engines`) and the scripts `build`, `start`, `dev`, `test`, `check:static`. The only dependency is Express. |
| `package-lock.json` | Exact versions of every dependency, so `npm ci` installs the same thing on every platform and in CI. |
| `src/build-info.js` | Collects the data shown on the page: platform, environment, branch, commit, short commit, version and build time. It reads the variables each platform sets (see below) and falls back to Git when they are missing. |
| `scripts/build-info.js` | `npm run build`. Calls `src/build-info.js` and writes `public/build-info.json`. Static platforms need this step; for server platforms it is optional. |
| `scripts/check-static.js` | `npm run check:static`. Checks that `public/` can be published as it is: every file exists, `build-info.json` has every field and the page uses relative paths. |
| `server.js` | Express server for the server mode. Serves `public/`, answers `/build-info.json` (from the file, or from memory if the build did not run), `/api/info` (build data plus runtime data) and `/health`, and adds the `X-App-Mode: server` header to every response. Listens on `PORT` (3000 by default). |
| `public/index.html` | The page: Hello World, two badges (platform and environment) and six tiles. Uses only relative paths, so it works at any URL. |
| `public/js/app.js` | Loads `build-info.json`. If the response has the `X-App-Mode: server` header it also loads `/api/info`; otherwise it shows "Static hosting". Fills the tiles and the browser tab title. |
| `public/css/styles.css` | Responsive layout (the grid wraps on phones) and light and dark colours that follow the device setting (`prefers-color-scheme`). |
| `test/app.test.js` | Tests with Node's built-in runner: the endpoints, the 404, the environment and platform detection, the detached-checkout case and the static check. |
| `.github/workflows/ci.yml` | Runs the tests and checks both modes on Node.js 22 and 24. It never deploys. |
| `.env.example` | Optional variables for local use; documentation only, no secrets. |

## Endpoints (server mode)

| Path | Answer |
|---|---|
| `/` | The page |
| `/build-info.json` | Build data (file or computed at start-up) |
| `/api/info` | Build data plus `mode: "server"` and `server: { status, node, startedAt }`; `PLATFORM_NAME` and `APP_ENV` read at run time win over the build values |
| `/health` | `{"status":"ok","uptimeSeconds":…}` for the platform health checks |
| anything else | `404 {"error":"Not found"}` |

## How the environment is detected

`src/build-info.js` decides each value in this order; the first one found wins.

| Value | Order |
|---|---|
| Platform | `PLATFORM_NAME` → `VERCEL` → `NETLIFY` → `AWS_APP_ID` (Amplify) → `RAILWAY_ENVIRONMENT_NAME` → `DYNO` (Heroku) → `GITHUB_ACTIONS` → `Local` |
| Branch | `GIT_BRANCH` → `VERCEL_GIT_COMMIT_REF` → `BRANCH` (Netlify) → `AWS_BRANCH` (Amplify) → `RAILWAY_GIT_BRANCH` → `GITHUB_REF_NAME` → `git rev-parse --abbrev-ref HEAD` (a detached checkout, `HEAD`, counts as unknown) |
| Environment | `APP_ENV` → `VERCEL_ENV=production` → Netlify `CONTEXT=production` → the branch: `main` = production, `test` = qa, `dev` = development → development |
| Commit | `COMMIT_SHA` → `VERCEL_GIT_COMMIT_SHA` → `COMMIT_REF` (Netlify) → `AWS_COMMIT_ID` (Amplify) → `RAILWAY_GIT_COMMIT_SHA` → `SOURCE_VERSION` / `HEROKU_SLUG_COMMIT` (Heroku) → `GITHUB_SHA` → `git rev-parse HEAD` |
| Version | `APP_VERSION` → `version` in `package.json` |
| Build time | The moment `npm run build` ran (or the server started, without a build) |

So each platform needs at most two variables in its settings:

- `APP_ENV` = `qa` for the QA environment and `production` for PROD, when the platform does not build from a branch with those names.
- `PLATFORM_NAME`, on platforms that expose no variable of their own (Elastic Beanstalk, DigitalOcean).

`COMMIT_SHA` and `GIT_BRANCH` are only needed where the platform builds without Git data. Each owner checks these variable names against the platform's documentation and records the result in their platform file.
