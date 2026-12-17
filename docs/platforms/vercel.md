# Vercel

| Field | Value |
|---|---|
| Owner | Steven |
| Cross-reviewer | Julián |
| Research date | 2026-12-15 |
| Status | Deployed to QA and PROD (2026-12-16); update test 1.0.0 → 1.0.1 done (2026-12-17) |

> Copy every fact from the official documentation or pricing page and link it with the date you read it.
> Write "Not verified" instead of guessing. Never paste keys, tokens, passwords or card data.

**How to read this page.** Part A comes from the official Vercel documentation, read on 2026-12-15. Sources are numbered and listed in [A8](#a8-references). Part B records what was done.

## Part A · Research (no repository needed)

### A1. What it is
- **Service model:** frontend cloud / serverless platform. It serves static files from its CDN and runs server code as Vercel Functions [1][6].
- **What it runs:** static sites, frontend frameworks and, since 2026, backends such as Express detected with zero configuration, each one as a single Vercel Function on Fluid compute [6].
- **Typical use:** frontend and full-stack web apps that deploy on every push, with a preview URL for every branch.
- **For our app:** static hosting of `public/` after `npm run build`, as agreed for the static platforms.

### A2. Plans and prices
| Plan | Price | What it includes | Limits that matter here | Source (link, date) |
|---|---|---|---|---|
| Hobby | USD 0 | Git import, automatic CI/CD, CDN, preview deployments | Personal, non-commercial use only; 100 GB Fast Data Transfer and 1M Edge Requests per month; 100 deployments per day; 200 projects; when a limit is exceeded the feature waits up to 30 days | [1][2][3][4], 2026-12-15 |
| Pro | USD 20 per user per month, with USD 20 of usage credit | Team collaboration, custom environments, higher limits | Not needed for the practice | [2][5], 2026-12-15 |
| Enterprise | Custom | Custom limits and security | Not needed | [2], 2026-12-15 |

- **QA + PROD:** both fit in the Hobby plan. Practice cost expected: USD 0. Monthly cost if both stayed on: USD 0 within the Hobby limits.

### A3. Requirements to start
- **Account type, credit card, student benefit:**
  - Sign-up with GitHub on the Hobby plan; no card is asked. The sign-up offers a Pro trial by default ("commercial projects"); **personal projects** must be chosen to stay on Hobby (checked on 2026-12-15).
  - Student benefit: *Not verified*.
- **GitHub permissions it asks for:**
  - Vercel imports a repository through the **Vercel GitHub App**, which asks for read access to actions, members and metadata, and read and write access to administration, checks, code, commit statuses, deployments, issues, pull requests, repository hooks and workflows, limited to the repositories it is installed on (shown by GitHub on 2026-12-15 and again on 2026-12-17). It also asks each user for read access to their e-mail address.
  - On an organization, a member who is not an owner can only **request** the app. Checked on 2026-12-15: the request for `UCE-Cloud-Lab-2026`, limited to this repository, needs an organization owner (Julián) to approve it.
- **Restrictions on private repositories or team members:** on Hobby, a project belongs to one person; team collaboration needs Pro [2]. This repository is public, so contributors do not need Vercel seats.

### A4. How a deployment works
- **Build:** framework preset, build command and output directory are project settings, or `vercel.json` [7].
- **Risk for this repository:** Vercel detects an Express app with zero configuration when a file such as `server.js` at the root imports `express`, and then runs it as a Vercel Function instead of publishing static files [6]. Our `server.js` imports Express.
- **Decision:** in the project settings use the framework preset **Other**, build command `npm run build` and output directory `public`, so Vercel publishes the static files. A `vercel.json` with the same three values is added only if the settings alone still create a function (to be checked on the first deployment).
- **Run:** static files from the CDN; no Node.js server. The page shows "Static hosting".
- **Variables set by Vercel:** `VERCEL`, `VERCEL_ENV`, `VERCEL_GIT_COMMIT_SHA`, `VERCEL_GIT_COMMIT_REF` [8]. `src/build-info.js` already reads them, so the page shows "Vercel", the commit and the branch without extra settings.

### A5. Environments
- Vercel has three default environments: Local, Preview and Production. Pushes to the **production branch** create production deployments; any other branch creates preview deployments [9].
- **Custom environments** (for example `qa`) are only on Pro and Enterprise [9][10].
- **Plan on Hobby** (the "preview branch for staging" workflow, available on all plans [10]):
  - PROD: production branch `main`, `APP_ENV=production`.
  - QA: preview deployments of branch `test`, with `APP_ENV=qa` set as a **Preview** variable for the branch `test` only [11]. The branch URL always points to the latest deployment of `test` [9].
- Preview deployments of other branches and pull requests also appear; they are not used as QA.

### A6. HTTPS and domains
- Every deployment gets a `*.vercel.app` URL with HTTPS. The production domain follows `main`; the branch URL follows `test` [9].
- Custom domain: possible on Hobby; not needed for the practice.
- **Deployment Protection:** Vercel can require a Vercel login to open preview URLs; if it is on, it must be turned off for the QA branch URL to be public (checked on the first deployment) [12].

### A7. Limits, risks and open questions
- **Sleep when idle:** no; static files are always served.
- **Build minutes, bandwidth, credits:** within the Hobby allowances above. The update test needs about four deployments.
- **What could block the demo:**
  - The GitHub App request not approved by the organization owner (no automatic deployments).
  - Express detection turning `server.js` into a function (avoided with the preset **Other** and `public`).
  - Deployment Protection on the QA URL.
- **Questions for the team:** none.

### A8. References
1. Vercel Hobby plan — https://vercel.com/docs/plans/hobby (read 2026-12-15)
2. Vercel pricing — https://vercel.com/pricing (read 2026-12-15)
3. Vercel limits — https://vercel.com/docs/limits (read 2026-12-15)
4. Fair use guidelines, commercial usage — https://vercel.com/docs/limits/fair-use-guidelines (read 2026-12-15)
5. Vercel Pro plan — https://vercel.com/docs/plans/pro-plan (read 2026-12-15)
6. Express on Vercel — https://vercel.com/docs/frameworks/backend/express (read 2026-12-15)
7. Project configuration (`vercel.json`) — https://vercel.com/docs/project-configuration (read 2026-12-15)
8. System environment variables — https://vercel.com/docs/environment-variables/system-environment-variables (read 2026-12-15)
9. Environments — https://vercel.com/docs/deployments/environments (read 2026-12-15)
10. Custom environments and staging workflows — https://vercel.com/docs/deployments/custom-environments (read 2026-12-15)
11. Environment variables, Preview variables per branch — https://vercel.com/docs/environment-variables (read 2026-12-15)
12. Deployment Protection — https://vercel.com/docs/deployment-protection (read 2026-12-15)

## Part B · Implementation (needs the shared app)

### B1. Result
| Environment | Branch | URL | HTTPS | Auto-deploy |
|---|---|---|---|---|
| QA | `test` | https://cloud-platforms-practice-git-test-steven-morales.vercel.app | Yes, automatic certificate | Yes, Git integration (Preview deployments of `test`) |
| PROD | `main` | https://cloud-platforms-practice.vercel.app | Yes, automatic certificate | Yes, Git integration (production branch `main`) |

Both pages show "Static hosting": Vercel serves `public/` from its CDN and runs no function. Checked on 2026-12-16 with commit `5f9e0cf` (version 0.1.0, the code on `test` and `main` that day).

### B2. Steps followed
1. 2026-12-15: Vercel account created with GitHub on the **Hobby** plan (personal projects), no card.
2. 2026-12-15: requested the Vercel GitHub App on `UCE-Cloud-Lab-2026`, **only** for `cloud-platforms-practice`. Approved by the organization owner on 2026-12-16.
3. 2026-12-16: imported the repository. Vercel detected the preset **Express** (the risk noted in A4), so it was changed to **Other**. With Other the defaults are already build command `npm run build` and output directory `public`, so no override and no `vercel.json` were needed. Vercel asked for an e-mail verification code before the first deployment.
4. The first deployment came from `dev`, the default branch of the repository, and was marked Production. The production branch of the project is `main`, so production was redeployed from `main` and QA was deployed from `test`.
5. Added `APP_ENV=production` (Production) and `APP_ENV=qa` (Preview, branch `test` only).
6. Deployment Protection: the default Vercel Authentication protected every URL except the production domains, so the QA branch URL asked for a Vercel login. It was turned off for this project, so the QA URL is public like the PROD one.
7. Opened both URLs and `/build-info.json`, and saved the evidence.
8. 2026-12-17: added an **Ignored Build Step** (Project Settings → Git), so only `test` and `main` build: `if [ "$VERCEL_GIT_COMMIT_REF" = "main" ] || [ "$VERCEL_GIT_COMMIT_REF" = "test" ]; then exit 1; else exit 0; fi`. Before it, every push to `dev` or a feature branch also made a preview.

### B3. Environment variables
| Name | QA | PROD | Secret? |
|---|---|---|---|
| `APP_ENV` | `qa` (Preview, branch `test`) | `production` | No |
| `PLATFORM_NAME` | Not needed (`VERCEL` is detected) | Not needed | No |

### B4. Update test (1.0.0 → 1.0.1)
| Step | Commit | QA (`test`) | PROD (`main`) |
|---|---|---|---|
| 1.0.0 promoted (merge of #25 into `test`, 2026-12-16 23:15:59 UTC) | `b0ad5b0` | Ready at 23:16:09 UTC, built by the Git integration with no manual step | Not changed |
| 1.0.0 promoted (merge of #30 into `main`, 2026-12-16 23:53:14 UTC) | `1afdc62` | Not changed | Live at 23:53:23 UTC, built by the Git integration with no manual step |
| 1.0.1 promoted (merge of #38 into `test`, 2026-12-17 01:26:44 UTC) | `0468ccc` | Ready at 01:26:53 UTC, built by the Git integration with no manual step | Not changed (still `1.0.0`) |
| 1.0.1 promoted (merge of #39 into `main`, 2026-12-17 01:41:27 UTC) | `1be052d` | Not changed | Ready at 01:41:35 UTC, built by the Git integration with no manual step |

Checked with `/build-info.json` on 2026-12-17: QA shows `1.0.0`, `qa`, `b0ad5b0` and PROD shows `1.0.0`, `production`, `1afdc62`. QA changed while PROD stayed on the old commit until its own promotion. After the `1.0.1` promotions, QA shows `1.0.1`, `qa`, `0468ccc` and PROD shows `1.0.1`, `production`, `1be052d` (checked on 2026-12-17). The times come from the deployment log of the platform.

### B5. Evidence
Files in `evidence/vercel/` (see `evidence/README.md`); the URL is written above each screenshot.

| # | File |
|---|---|
| 1 | `qa-home-20261216.png`, `prod-home-20261216.png` |
| 2, 3 | `deployments-20261216.png`: Preview from `test` and Production from `main`, both Ready |
| 4 | The B4 table, from the deployment log of the platform and `/build-info.json` |
| 5 | `qa-build-info-20261216.png`, `prod-build-info-20261216.png` |

### B6. Cost and clean-up
- Cost during the practice: USD 0 (Hobby plan, no card).
- After the evaluation: delete the Vercel project (Settings → Advanced → Delete Project) and remove the repository from the Vercel GitHub App.

### B7. Cross-review
| Reviewer | Date | Result |
|---|---|---|
| Julián | 2026-12-16 | Approved Part A. Asked for the exact GitHub permissions in A3, an Ignored Build Step so only `test` and `main` build, Deployment Protection off for the QA URL, and a merge of `dev` when `docs/costs.md` conflicts. All done (A3, B2, merge of `dev` on 2026-12-17). |
| Joel | 2026-12-16 | Approved after checking both URLs, `build-info.json`, the tables and the evidence. |
