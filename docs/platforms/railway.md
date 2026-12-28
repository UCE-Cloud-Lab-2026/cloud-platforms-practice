# Railway

| Field | Value |
|---|---|
| Owner | Joel |
| Cross-reviewer | Jhon |
| Research date | 2026-12-14 |
| Status | QA and PROD deployed on 2026-12-15; update test (`1.0.0` and `1.0.1`) done on 2026-12-16 |

> Copy every fact from the official documentation or pricing page and link it with the date you read it.
> Write "Not verified" instead of guessing. Never paste keys, tokens, passwords or card data.

**How to read this page.** Part A comes from the official Railway documentation, read on 2026-12-14. Part B will hold the evidence once the app is deployed. Sources are numbered and listed in [A8](#a8-references).

## Part A · Research (no repository needed)

### A1. What it is
- **Service model:** platform as a service (PaaS). A project holds services (apps, databases), and each service is built from a repository or an image and runs as a container [2][4].
- **What it runs:** web servers, workers, cron jobs and databases. It detects the build and start commands automatically with Railpack, its default builder [4][5].
- **Typical use:** apps and APIs that should deploy on every push, with databases in the same project.
- **For our app:** one service that runs the Node.js server (`npm start`), with `/health` for the health check.

### A2. Plans and prices
| Plan | Price | What it includes | Limits that matter here | Source (link, date) |
|---|---|---|---|---|
| Trial | USD 0 | One-time credit of USD 5, valid 30 days; no credit card | 1 GB RAM and shared vCPU per service; 5 services per project. At the end, running deployments stop | [1][3], 2026-12-14 |
| Free | USD 0 | Continues after the trial | Container services sleep after 5–10 minutes without outbound traffic | [1], 2026-12-14 |
| Hobby | USD 5 per month | Includes USD 5 of usage per month; usage above it is charged | Always on; a card is needed to upgrade | [1][2], 2026-12-14 |

- **Usage price:** memory USD 0.00000386 per GB per second, CPU USD 0.00000772 per vCPU per second, egress USD 0.05 per GB [1].
- **QA + PROD:** two small Node.js services fit in the trial credit for the practice. Practice cost expected: USD 0. Monthly cost if both stayed on: *Not verified* (it depends on the real memory use, read in the usage panel after the deployment).

### A3. Requirements to start
- **Account type, credit card, student benefit:**
  - A Railway account; the trial and the Free plan need no card [1].
  - A verified GitHub account gives the **full trial**. Otherwise the **limited trial** restricts outbound network access and ports. Verification depends on "the age and activity of your GitHub account" [3].
  - Student benefit: *Not verified*.
- **GitHub permissions it asks for:**
  - Autodeploy needs "at least one project member" with "a connected GitHub account with contributor access to the repository", and the Railway GitHub App must have access to the repository [6].
  - Today Joel has only read access, so he needs write access first (accepting the organization invitation).
  - Installing the Railway GitHub App on the organization, or changing its repository access, needs an organization owner. Checked on 2026-12-15: GitHub answered "This action must be performed by an organization owner" to a member. Julián installed it with access to this repository only.
  - Even with the app installed, Railway listed no repository until Joel had write access (team `cloud-team`). Read access to a public repository is not enough.
- **Restrictions on private repositories or team members:** none found. This repository is public.

### A4. How a deployment works
- **Build (Railpack, Node.js provider):**
  - It runs the `build` script of `package.json` when it is defined [5]. Ours is `npm run build`.
  - Node.js version order: `RAILPACK_NODE_VERSION`, `devEngines.runtime`, `engines.node`, `.nvmrc`, `.node-version`, `mise.toml`; the default is LTS [5]. Ours comes from `engines.node` (`>=22`).
  - Whether it installs with `npm ci` when `package-lock.json` exists: *Not verified*.
- **Run:**
  - The start command is "the `start` script in `package.json`", then the `main` field, then an `index.js` file [5]. Ours is `npm start`, so no `Procfile` is needed.
  - The app listens on `PORT`. Checked on 2026-12-15: Railway suggested port 8080 for the domain and the app answered on it, so Railway sets `PORT=8080` (`server.js` would otherwise use 3000).
- **Configuration file:** none needed. Build and start commands can be overridden in the service settings [4]. `railway.json` or `railway.toml` is optional [7], and the [platform isolation rules](../platform-isolation.md) prefer the service settings.

### A5. Environments
- **Planned:** one project, `cloud-practice`, with one service and two persistent environments:
  - `production` (PROD): trigger branch `main`, `APP_ENV=production`;
  - `qa` (QA): trigger branch `test`, `APP_ENV=qa`.
- Railway documents persistent environments that "auto-deploy from" their own branch, and the trigger branch is chosen in the service settings of each environment [8][6].
- PR environments are temporary and deleted when the pull request closes [8]; they stay off.
- **Variables:** Railway sets `RAILWAY_ENVIRONMENT_NAME`, and for GitHub deploys `RAILWAY_GIT_BRANCH` and `RAILWAY_GIT_COMMIT_SHA`, "to all builds and deployments" [9]. `src/build-info.js` already reads them, so the page shows Railway and the commit without extra settings. `APP_ENV` is set per environment anyway, so the page shows `qa` / `production`.

### A6. HTTPS and domains
- "Generate Domain" in Settings → Networking → Public Networking gives a Railway domain such as `example.up.railway.app` [10][9].
- "Free SSL certificates automatically provisioned and renewed" [10].
- Custom domains are possible; not needed for this practice.

### A7. Limits, risks and open questions
- **Sleep or pause when idle:** on the Free plan, container services sleep after 5 to 10 minutes without outbound traffic and wake on the next request [1][11]. During the 30-day trial they run normally.
- **Build minutes, bandwidth, credits:** no build-minute quota found; everything is paid from the USD 5 trial credit [1][3].
- **What could block the demo:**
  - a limited trial if the GitHub account is not verified;
  - the Railway GitHub App not being approved on the organization;
  - the credit or the 30 days ending before the evaluation.
- **Questions for the team or the instructor:** does Julián approve the Railway GitHub App for this repository only?

### A8. References
All read on 2026-12-14.

1. Pricing: https://railway.com/pricing
2. Plans: https://docs.railway.com/reference/pricing/plans
3. Free trial: https://docs.railway.com/reference/pricing/free-trial
4. Build and start commands: https://docs.railway.com/builds/build-and-start-commands
5. Railpack Node.js provider: https://railpack.com/languages/node
6. GitHub autodeploys: https://docs.railway.com/guides/github-autodeploys
7. Config as code: https://docs.railway.com/reference/config-as-code
8. Environments: https://docs.railway.com/reference/environments
9. Variables: https://docs.railway.com/reference/variables
10. Public networking: https://docs.railway.com/guides/public-networking
11. App sleeping: https://docs.railway.com/reference/app-sleeping

## Part B · Implementation (needs the shared app)

### B1. Result
| Environment | Branch | URL | HTTPS | Auto-deploy |
|---|---|---|---|---|
| QA | `test` | https://cloud-platforms-practice-qa.up.railway.app | Yes, automatic certificate; `http://` answers `301` to `https://` | On push to `test`, after CI passes |
| PROD | `main` | https://cloud-platforms-practice-production.up.railway.app | Yes, automatic certificate; `http://` answers `301` to `https://` | On push to `main`, after CI passes |

Checked on 2026-12-15 with `curl`: `/health` answers `{"status":"ok"}` on both, and `/api/info` shows platform `Railway`, environment `qa` / `production`, branch `test` / `main`, version `0.1.0` and commit `5f9e0cf` (the head of `test` and `main` that day). The page shows the server status as Running.

### B2. Steps followed
1. The organization owner installed the Railway GitHub App on `UCE-Cloud-Lab-2026` with access to this repository only, and added Joel to `cloud-team` (write access).
2. Railway → New → GitHub → `UCE-Cloud-Lab-2026/cloud-platforms-practice`. Railway created a project with one service in the `production` environment and built the default branch (`dev`).
3. `production` environment, service settings → Source: branch `main`, auto deploy on, **Wait for CI** on. Variables: `APP_ENV=production`. Deploy.
4. Networking → Generate Domain on port 8080.
5. New environment `qa`, duplicated from `production`. In `qa`: branch `test`, Wait for CI on, `APP_ENV=qa`, its own domain on port 8080. Deploy.
6. No configuration file was added: Railpack detected Node.js and npm (`package-lock.json`) and ran the `start` script.

Build and run, from the build log: Railpack 0.46.1, Node.js v22.23.5 (from `engines.node`), npm, start command `npm start`.

Do not use **Serve as a Website**: it turns the service into an edge-served site and cannot be undone. Do not add the suggested variable `PLATFORM_NAME=Local`: it would override the detected platform.

### B3. Environment variables
| Name | QA | PROD | Secret? |
|---|---|---|---|
| `APP_ENV` | `qa` | `production` | No |
| `PLATFORM_NAME` | Not needed (detected) | Not needed (detected) | No |
| `PORT` | Set by Railway (8080) | Set by Railway (8080) | No |
| `RAILWAY_ENVIRONMENT_NAME`, `RAILWAY_GIT_BRANCH`, `RAILWAY_GIT_COMMIT_SHA` | Set by Railway | Set by Railway | No |

### B4. Update test (1.0.0 → 1.0.1)
Times are Ecuador time (UTC-5), 2026-12-16. The merge and CI times come from GitHub; the build time is the `buildTime` that `/build-info.json` reports; the deployment times are the statuses Railway posts to the GitHub deployments of each environment (`RAILWAY / qa`, `RAILWAY / production`); the QA "first check" is Julián's 15-second check recorded in #30. Railway waits for the CI to pass before it builds ("Wait for CI").

| Step | Merge time | Version visible in QA | Version visible in PROD |
|---|---|---|---|
| `1.0.0` promoted to `test` (#25) | 18:16:00 | CI on `test` passed 18:16:24, build of `b0ad5b0` at 18:16:46; first check showing `1.0.0` at 18:16:58 (about 58 s after the merge). Railway posted the GitHub deployment status at 18:17:08 | still `0.1.0` (expected) |
| `1.0.0` promoted to `main` (#30) | 18:53:15 | stays `1.0.0` / `b0ad5b0` | Deployment of `1afdc62` queued 18:53:20 (waiting for CI), CI on `main` passed 18:53:43, build at 18:54:09, deployment `success` at 18:54:26 (about 1 min 11 s after the merge); `/build-info.json` checked at 19:05: `1.0.0`, `production`, `main`, `1afdc62` |
| `1.0.1` promoted to `test` (#38) | 20:26:44 | Deployment of `0468ccc` queued 20:26:50 (waiting for CI), CI on `test` passed 20:27:09, build at 20:27:22, deployment `success` at 20:27:36 (about 52 s after the merge) | still `1.0.0` / `1afdc62`, checked at 20:36:10 (expected) |
| `1.0.1` promoted to `main` (#39) | 20:41:28 | stays `1.0.1` / `0468ccc` | Deployment of `1be052d` queued 20:41:33 (waiting for CI), CI on `main` passed 20:42:13, build at 20:42:27, first 12-second check showing `1.0.1` at 20:42:37 (about 1 min 9 s after the merge), deployment `success` posted at 20:42:41 |

### B5. Evidence
Files in [`evidence/railway/`](../../evidence/railway/), taken on 2026-12-15:

| # | Evidence | QA | PROD |
|---|---|---|---|
| 1 | Page at its public URL | `qa-home-20261215.png` | `prod-home-20261215.png` |
| 2 | Branch settings | `qa-branch-settings-20261215.png` | `prod-branch-settings-20261215.png` |
| 3 | Build log | `qa-build-log-20261215.png` | `prod-build-log-20261215.png` |
| 4 | Update test, `1.0.0` promotion (GitHub deployments of the environment, taken on 2026-12-16) | `qa-update-1.0.0-20261216.png` | `prod-update-1.0.0-20261216.png` |
| 4b | Update test, `1.0.1` promotion | `qa-update-1.0.1-20261216.png` | `prod-update-1.0.1-20261216.png` |
| 5 | `/api/info` | `qa-api-info-20261215.png` | `prod-api-info-20261215.png` |

### B6. Cost and clean-up
- Cost during the practice: USD 0. Both environments run on Joel's Trial plan (USD 5 one-time credit, 30 days, no card) [1][3].
- Monthly cost if both stayed on: *Not verified* (read it in Usage after one day of running).
- After the evaluation: project settings → Danger → Delete project. This removes both environments and their domains. Record the date in `docs/costs.md`.

### B7. Cross-review
Reviewer, date and comments.
