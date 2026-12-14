# Railway

| Field | Value |
|---|---|
| Owner | Joel |
| Cross-reviewer | Jhon |
| Research date | 2026-12-14 |
| Status | Research done, implementation pending |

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
  - Whether installing the Railway GitHub App on an organization needs an organization owner: *Not verified*.
- **Restrictions on private repositories or team members:** none found. This repository is public.

### A4. How a deployment works
- **Build (Railpack, Node.js provider):**
  - It runs the `build` script of `package.json` when it is defined [5]. Ours is `npm run build`.
  - Node.js version order: `RAILPACK_NODE_VERSION`, `devEngines.runtime`, `engines.node`, `.nvmrc`, `.node-version`, `mise.toml`; the default is LTS [5]. Ours comes from `engines.node` (`>=22`).
  - Whether it installs with `npm ci` when `package-lock.json` exists: *Not verified*.
- **Run:**
  - The start command is "the `start` script in `package.json`", then the `main` field, then an `index.js` file [5]. Ours is `npm start`, so no `Procfile` is needed.
  - The app listens on `PORT`; that Railway sets `PORT` is *Not verified* on the pages read today, and is checked in the deploy log.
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
| QA | `test` | | | |
| PROD | `main` | | | |

### B2. Steps followed
1.
2.

### B3. Environment variables
| Name | QA | PROD | Secret? |
|---|---|---|---|
| `APP_ENV` | `qa` | `production` | No |
| `PLATFORM_NAME` | Not needed (detected) | Not needed (detected) | No |

### B4. Update test (1.0.0 → 1.0.1)
What changed, how long the new version took to appear in QA and in PROD, and the evidence file names.

### B5. Evidence
Files in `evidence/<platform>/` (see `evidence/README.md`).

### B6. Cost and clean-up
- Cost during the practice:
- Resources to delete or stop after the evaluation, and how:

### B7. Cross-review
Reviewer, date and comments.
