# DigitalOcean App Platform

| Field | Value |
|---|---|
| Owner | Joel |
| Cross-reviewer | Jhon |
| Research date | 2026-12-14 |
| Implementation date | 2026-12-16 |
| Status | Deployed to QA and PROD; update test (`1.0.0` and `1.0.1`) done on 2026-12-16 |

> Copy every fact from the official documentation or pricing page and link it with the date you read it.
> Write "Not verified" instead of guessing. Never paste keys, tokens, passwords or card data.

**How to read this page.** Part A comes from the official DigitalOcean documentation, read on 2026-12-14. Part B records the deployment of 2026-12-16 and its evidence. Sources are numbered and listed in [A8](#a8-references).

## Part A · Research (no repository needed)

### A1. What it is
- **Service model:** platform as a service (PaaS). You connect a Git repository, and App Platform builds and runs the code. There are no servers or operating systems to manage [1][3].
- **What it runs:** static sites, web services (an HTTP server such as our `server.js`), workers and jobs [1].
- **Typical use:** small and medium web apps and APIs that should deploy on every push without managing infrastructure.
- **For our app:** a **web service** that runs the Node.js server, because `/health` and the "Running" status need `server.js` [3].

### A2. Plans and prices
| Plan | Price | What it includes | Limits that matter here | Source (link, date) |
|---|---|---|---|---|
| Free | USD 0 | Up to 3 apps that contain only static site components; 1 GiB outbound transfer per app | No services: it cannot run `server.js` | [1], 2026-12-14 |
| Shared container `apps-s-1vcpu-0.5gb` | USD 5.00 per month per container | 1 shared vCPU, 512 MiB RAM, 50 GiB outbound transfer | Cheapest plan for a Node.js web service | [1], 2026-12-14 |
| Extra transfer | USD 0.02 per GiB | — | The allowance is pooled per team | [1], 2026-12-14 |

- **Billing:** "Apps are billed by the second, with a one-minute minimum" [1].
- **QA + PROD:** two web services at USD 5.00 each, so USD 10.00 per month if both stay on all month. One day of practice costs about USD 0.33.
- Entering a card does not charge it; charges happen at the end of the billing cycle or when a threshold is reached [2].

### A3. Requirements to start
- **Account type, credit card, student benefit:**
  - A DigitalOcean account with a payment method, since a web service is paid. Whether an account can be created without a card: *Not verified*.
  - A credit for new accounts or for the GitHub Student Developer Pack: *Not verified*. No official page read today states the current offer.
- **GitHub permissions it asks for:**
  - "You must have an **Owner** or **Maintainer** permissions-role in any GitHub repository that you want to access from App Platform" [3].
  - Today Joel has only read access to this repository, so a **Maintainer role** (or the organization owner connecting the app) is needed before the deployment.
  - Whether installing the DigitalOcean GitHub App on an organization needs an organization owner: *Not verified*.
- **Restrictions on private repositories or team members:** none found. This repository is public.

### A4. How a deployment works
- **Build:**
  - The Node.js buildpack runs `npm ci` to install the dependencies, and setting `USE_NPM_INSTALL=true` switches it to `npm install` [4].
  - "By default, the `build` script in `package.json` is used to build the application" [4]. In our app it is `npm run build`, which writes the build information.
  - The Node.js version comes from `engines.node` in `package.json`; without it the default is Node.js 22.x [4]. Ours is `>=22`, an open range, so the build installed the newest version, Node.js 26.13.1 (see [B2](#b2-steps-followed)).
- **Run:**
  - "If no run command is specified, the default run command for your app's language is used, such as `npm start` for a Node.js app" [3]. That is the shared start command, so no `Procfile` is needed.
  - "Your application must listen on the port specified by the `PORT` environment variable" [4]. `server.js` already does.
- **Configuration file:** none needed. The settings live in the app (control panel). An app spec file (`.do/app.yaml`) is optional [5], and the [platform isolation rules](../platform-isolation.md) prefer the control panel.

### A5. Environments
- **Planned:** two apps, `cloud-practice-qa` and `cloud-practice-prod`, each with one web service.
- Each component has a `github` block with `repo`, `branch` and `deploy_on_push` [5]:
  - QA: branch `test`, deploy on push on, `APP_ENV=qa`.
  - PROD: branch `main`, deploy on push on, `APP_ENV=production`.
- **Variables:**
  - The app cannot detect DigitalOcean by itself (see `src/build-info.js`), so each app sets `PLATFORM_NAME=DigitalOcean App Platform`.
  - App Platform does not set a commit variable of its own, but the bindable variable `${_self.COMMIT_HASH}` is the "`git` commit hash used for this build" [6]. Setting `COMMIT_SHA=${_self.COMMIT_HASH}` shows the commit on the page.
  - A branch variable: none found. The page gets the environment from `APP_ENV`; to show the branch too, each app sets `GIT_BRANCH` (see [B3](#b3-environment-variables)).

### A6. HTTPS and domains
- "After a successful deployment, App Platform assigns a starter domain on `ondigitalocean.app`" [7].
- HTTPS is automatic, and HTTP requests are upgraded to HTTPS [2][8].
- Custom domains can be added from the Networking tab with nameservers or a CNAME record; DNS can take up to 72 hours [7]. Not needed for this practice.

### A7. Limits, risks and open questions
- **Sleep or pause when idle:** a "Scale to Zero (Inactivity Sleep)" option exists [8]; it is off unless enabled. The paid service runs all the time.
- **Build minutes, bandwidth, credits:** no build-minute quota found; a build times out after 1 hour [8]. 50 GiB of transfer per month is included [1].
- **What could block the demo:**
  - the GitHub role (Owner or Maintainer) on the organization repository;
  - the payment method, since the cost needs the team's approval first.
- **Questions for the team or the instructor:**
  - Does Julián (organization owner) give Joel the Maintainer role, or connect the repository himself? *Answered:* Julián installed the GitHub App and gave Joel the Maintainer role.
  - Is USD 0.33 per day (both apps) approved? The apps are deleted right after the evaluation. *Answered:* Joel approved it and pays with his own account.

### A8. References
All read on 2026-12-14.

1. App Platform pricing (docs): https://docs.digitalocean.com/products/app-platform/details/pricing/
2. App Platform pricing (website and FAQ): https://www.digitalocean.com/pricing/app-platform
3. Create apps: https://docs.digitalocean.com/products/app-platform/how-to/create-apps/
4. Node.js buildpack: https://docs.digitalocean.com/products/app-platform/reference/buildpacks/nodejs/
5. App spec reference: https://docs.digitalocean.com/products/app-platform/reference/app-spec/
6. Environment variables and bindable variables: https://docs.digitalocean.com/products/app-platform/how-to/use-environment-variables/
7. Manage domains: https://docs.digitalocean.com/products/app-platform/how-to/manage-domains/
8. Limits: https://docs.digitalocean.com/products/app-platform/details/limits/

## Part B · Implementation (needs the shared app)

### B1. Result
| Environment | App | Branch | URL | HTTPS | Auto-deploy |
|---|---|---|---|---|---|
| QA | `cloud-practice-qa` | `test` | https://cloud-practice-qa-uaj32.ondigitalocean.app | Yes, automatic certificate; `http://` answers `301` to `https://` | On push to `test` |
| PROD | `cloud-practice-prod` | `main` | https://cloud-practice-prod-q2s6h.ondigitalocean.app | Yes, automatic certificate; `http://` answers `301` to `https://` | On push to `main` |

Checked on 2026-12-16 with `curl`:
- `/health` answers `{"status":"ok"}` on both apps.
- `/build-info.json` shows platform `DigitalOcean App Platform`, environment `qa` / `production`, branch `test` / `main`, version `0.1.0` and commit `5f9e0cf` (the head of `test` and `main` that day).

### B2. Steps followed
1. The organization owner installed the DigitalOcean GitHub App on `UCE-Cloud-Lab-2026` and gave Joel the Maintainer role on the repository, which App Platform needs to connect it.
2. Create → App Platform → GitHub → `UCE-Cloud-Lab-2026/cloud-platforms-practice`, branch `main`, **Autodeploy** on.
3. Resource type **Web Service**. The Node.js buildpack was detected without any configuration file. Run command `npm start`, public HTTP port 8080.
4. Size: Shared CPU, USD 5.00 per month (512 MB RAM, 1 shared vCPU, 1 container). The default was 2 containers of 1 GB (USD 24 per month), so it was changed before creating the app.
5. Environment variables of the component (see [B3](#b3-environment-variables)), region ATL1, name `cloud-practice-prod` → Create App.
6. The same steps for QA: branch `test`, `APP_ENV=qa`, name `cloud-practice-qa`.
7. After creating each app: Settings → component → **Health Checks** → readiness check of type HTTP on `/health`, every 10 seconds. The create screen does not offer this setting.
8. `GIT_BRANCH` was added later, because App Platform has no branch variable and the page showed `branch: unknown`. Saving the variables redeploys the app; it took about 40 seconds.

Build and run, from the QA build log of 2026-12-16:
- Buildpacks detected: `digitalocean/nodejs-appdetect v0.1.2` and `heroku/nodejs v0.380.5`.
- `engines.node` is `>=22`, so the buildpack installed **Node.js 26.13.1** and npm 11.20.0. It warns that the range is wide and recommends a major range such as `26.x`.
- It installed the dependencies and ran the `build` script: `build-info.json written: DigitalOcean App Platform / qa / v0.1.0 / 5f9e0cf`.
- The first build took 1 min 14 s (11 s billable). The image is stored in the DigitalOcean Container Registry (DOCR) of the app.

### B3. Environment variables
All are set on the web service component, with the scope "Run and build time".

| Name | QA | PROD | Secret? |
|---|---|---|---|
| `APP_ENV` | `qa` | `production` | No |
| `PLATFORM_NAME` | `DigitalOcean App Platform` | `DigitalOcean App Platform` | No |
| `COMMIT_SHA` | `${_self.COMMIT_HASH}` | `${_self.COMMIT_HASH}` | No |
| `GIT_BRANCH` | `test` | `main` | No |
| `PORT` | Set by App Platform (8080) | Set by App Platform (8080) | No |

### B4. Update test (1.0.0 → 1.0.1)
Times are Ecuador time (UTC-5), 2026-12-16. The merge times come from GitHub; the start, build and "listening" times come from each deployment's page in the App Platform console (Activity → deployment → Deploy logs); the QA "first check" is Julián's 15-second check recorded in #30. In both apps the deployment starts as soon as the commit reaches the branch: App Platform does not wait for the GitHub Actions CI.

| Step | Merge time | Version visible in QA | Version visible in PROD |
|---|---|---|---|
| `1.0.0` promoted to `test` (#25) | 18:16:00 | Deployment of `b0ad5b0` started 18:16:03, build 46 s, new container listening 18:17:12; first check showing `1.0.0` at 18:17:26 (about 1 min 26 s after the merge) | still `0.1.0` (expected) |
| `1.0.0` promoted to `main` (#30) | 18:53:15 | stays `1.0.0` / `b0ad5b0` | Deployment of `1afdc62` started 18:53:18, build 47 s, new container listening 18:54:25 (about 1 min 10 s after the merge); `/build-info.json` checked at 19:05: `1.0.0`, `production`, `main`, `1afdc62` |
| `1.0.1` promoted to `test` (#38) | 20:26:44 | Deployment of `0468ccc` started 20:26:47, build 41 s, new container listening 20:27:46 (about 1 min 2 s after the merge) | still `1.0.0` / `1afdc62`, checked at 20:36:10 (expected) |
| `1.0.1` promoted to `main` (#39) | 20:41:28 | stays `1.0.1` / `0468ccc` | Deployment of `1be052d` started 20:41:30, build 35 s, new container listening 20:42:22 (about 54 s after the merge); first 12-second check showing `1.0.1` at 20:42:25 |

### B5. Evidence
Files in [`evidence/digitalocean/`](../../evidence/digitalocean/), taken on 2026-12-16:

| # | Evidence | QA | PROD |
|---|---|---|---|
| 1 | Page at its public URL | `qa-home-20261216.png` | `prod-home-20261216.png` |
| 2 | Branch settings (Source: branch, Autodeploy) | `qa-branch-settings-20261216.png` | `prod-branch-settings-20261216.png` |
| 3 | Build log | `qa-build-log-20261216.png` | `prod-build-log-20261216.png` |
| 4 | Update test, `1.0.0` promotion (deployment page with start time and deploy log) | `qa-update-1.0.0-20261216.png` | `prod-update-1.0.0-20261216.png` |
| 4b | Update test, `1.0.1` promotion | `qa-update-1.0.1-20261216.png` | `prod-update-1.0.1-20261216.png` |
| 5 | `/build-info.json` | `qa-build-info-20261216.png` | `prod-build-info-20261216.png` |

### B6. Cost and clean-up
- Price: USD 5.00 per month per app, billed by the second [1]. Both apps cost about USD 0.33 per day.
- Practice cost: the account has a USD 5 sign-up credit (expires 2027-03-15). Whether App Platform usage is taken from that credit is *Not verified*: usage appears on the billing page one day later.
- Both apps keep charging until they are destroyed.
- After the evaluation: each app → Settings → **Destroy**. **Archive** also stops billing and keeps the configuration. Record the date in [`docs/costs.md`](../costs.md).

### B7. Cross-review
Reviewer, date and comments.
