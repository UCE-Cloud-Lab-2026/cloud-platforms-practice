# DigitalOcean App Platform

| Field | Value |
|---|---|
| Owner | Joel |
| Cross-reviewer | Jhon |
| Research date | 2026-12-14 |
| Status | Research done, implementation pending |

> Copy every fact from the official documentation or pricing page and link it with the date you read it.
> Write "Not verified" instead of guessing. Never paste keys, tokens, passwords or card data.

**How to read this page.** Part A comes from the official DigitalOcean documentation, read on 2026-12-14. Part B will hold the evidence once the app is deployed. Sources are numbered and listed in [A8](#a8-references).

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
  - The Node.js version comes from `engines.node` in `package.json`; without it the default is Node.js 22.x [4]. Ours is `>=22`.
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
  - A branch variable: *Not verified*. The page gets the environment from `APP_ENV`, so none is needed.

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
  - Does Julián (organization owner) give Joel the Maintainer role, or connect the repository himself?
  - Is USD 0.33 per day (both apps) approved? The apps are deleted right after the evaluation.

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
| `PLATFORM_NAME` | `DigitalOcean App Platform` | `DigitalOcean App Platform` | No |
| `COMMIT_SHA` | `${_self.COMMIT_HASH}` | `${_self.COMMIT_HASH}` | No |

### B4. Update test (1.0.0 → 1.0.1)
What changed, how long the new version took to appear in QA and in PROD, and the evidence file names.

### B5. Evidence
Files in `evidence/<platform>/` (see `evidence/README.md`).

### B6. Cost and clean-up
- Cost during the practice:
- Resources to delete or stop after the evaluation, and how:

### B7. Cross-review
Reviewer, date and comments.
