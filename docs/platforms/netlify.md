# Netlify

| Field | Value |
|---|---|
| Owner | Steven |
| Cross-reviewer | Julián |
| Research date | 2026-12-15 |
| Status | Deployed to QA and PROD (2026-12-16); update test 1.0.0 → 1.0.1 done (2026-12-17) |

> Copy every fact from the official documentation or pricing page and link it with the date you read it.
> Write "Not verified" instead of guessing. Never paste keys, tokens, passwords or card data.

**How to read this page.** Part A comes from the official Netlify documentation and pricing pages, read on 2026-12-15. Sources are numbered and listed in [A8](#a8-references). Part B records what was done.

## Part A · Research (no repository needed)

### A1. What it is
- **Service model:** web hosting platform for static sites and frontends on a global CDN, with serverless and edge functions [1].
- **What it runs:** a build command from the repository, then publishes a folder of static files; optional functions.
- **Typical use:** static sites and frontend apps that deploy on every push, with branch deploys and deploy previews.
- **For our app:** static hosting of `public/` after `npm run build`, as agreed for the static platforms.

### A2. Plans and prices
Netlify moved new accounts to **credit-based plans** on 2025-09-04; accounts created since then use them [2][3].

| Plan | Price | What it includes | Limits that matter here | Source (link, date) |
|---|---|---|---|---|
| Free | USD 0 | 300 credits per month, deploys from Git, unlimited deploy previews, custom domains with HTTPS | 1 team owner; 1 concurrent build; free and unlimited Git contributors on public repositories | [1][4][5], 2026-12-15 |
| Personal | USD 9 per month | 1,000 credits per month | 1 team owner | [3], 2026-12-15 |
| Pro | USD 20 per member per month | From 3,000 credits per month (higher options) | Team members | [3][6], 2026-12-15 |

- **How credits are spent:** each **production deploy costs 15 credits**; preview and branch deploys are **free** [3]. 300 credits are about 20 production deploys a month, before traffic.
- **QA + PROD:** QA is a branch deploy (free) and PROD a production deploy (15 credits each). The practice needs about three production deploys. Practice cost expected: USD 0. Monthly cost if both stayed on: USD 0 within 300 credits.

### A3. Requirements to start
- **Account type, credit card, student benefit:**
  - Sign-up with GitHub; only read access to the e-mail address is asked for the login (checked on 2026-12-15). No card.
  - Student benefit: *Not verified*.
- **GitHub permissions it asks for:**
  - Netlify reads the repository through the **Netlify GitHub App**, which asks for read access to code and metadata, and read and write access to checks, commit statuses, issues and pull requests, limited to this repository (shown by GitHub on 2026-12-16). On an organization, a member who is not an owner can only request it; an organization owner (Julián) approves it, limited to this repository.
- **Restrictions on private repositories or team members:** Free has one team owner; public repositories have free and unlimited Git contributors [5].

### A4. How a deployment works
- **Build:** build command `npm run build`, publish directory `public`, set in the project settings or in `netlify.toml` (`[build] command`, `publish`) [7].
- **Run:** static files from the CDN; `server.js` is not used. The page shows "Static hosting".
- **Variables set by Netlify:** `NETLIFY`, `CONTEXT` (`production`, `deploy-preview`, `branch-deploy`), `BRANCH`, `COMMIT_REF` [7][8]. `src/build-info.js` already reads them: the platform shows "Netlify", and `CONTEXT=production` sets the PROD environment.
- **Configuration file:** none needed; the project settings are enough, as preferred by the [platform isolation rules](../platform-isolation.md).

### A5. Environments
- **PROD:** production branch `main` (deploy context `production`) [8].
- **QA:** a **branch deploy** of `test`. Branch deploys are off by default; they are turned on for the branch `test` only in *Project configuration → Build & deploy → Branches and deploy contexts* [9].
- `APP_ENV=qa` is set as an environment variable for the **branch deploy** context of `test` (or a `[context.test.environment]` block if a file were used) [7]. Without it, `test` would show `qa` anyway, because `src/build-info.js` maps the branch `test` to QA.
- Deploy previews for pull requests stay on; they are not used as QA.

### A6. HTTPS and domains
- Production URL `https://<project>.netlify.app`; branch deploy URL `https://test--<project>.netlify.app`, both with HTTPS [9].
- Custom domain: possible on Free; not needed for the practice.

### A7. Limits, risks and open questions
- **Sleep when idle:** no; static files are always served.
- **Build minutes, bandwidth, credits:** 300 credits per month; only production deploys and traffic use them.
- **What could block the demo:** the GitHub App request not approved by the organization owner; running out of the 300 monthly credits (what happens to the project then on the Free plan: *Not verified*).
- **Questions for the team:** none.

### A8. References
1. Netlify pricing — https://www.netlify.com/pricing/ (read 2026-12-15)
2. Billing FAQ for credit-based plans — https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/billing-faq-for-credit-based-plans/ (read 2026-12-15)
3. Pricing update: credit-based plans — https://www.netlify.com/changelog/netlify-pricing-update-introducing-credit-based-plans/ (read 2026-12-15)
4. How credits work — https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/ (read 2026-12-15)
5. Pro vs Free — https://www.netlify.com/pricing/pro-vs-free/ (read 2026-12-15)
6. Credit-based pricing plans — https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/credit-based-pricing-plans/ (read 2026-12-15)
7. File-based configuration (`netlify.toml`) — https://docs.netlify.com/build/configure-builds/file-based-configuration/ (read 2026-12-15)
8. Deploy overview — https://docs.netlify.com/deploy/deploy-overview (read 2026-12-15)
9. Branch deploys — https://docs.netlify.com/deploy/deploy-types/branch-deploys/ (read 2026-12-15)

## Part B · Implementation (needs the shared app)

### B1. Result
| Environment | Branch | URL | HTTPS | Auto-deploy |
|---|---|---|---|---|
| QA | `test` | https://test--cloud-platforms-practice.netlify.app | Yes, automatic certificate | Yes, branch deploy of `test` |
| PROD | `main` | https://cloud-platforms-practice.netlify.app | Yes, automatic certificate | Yes, production branch `main` |

Both pages show "Static hosting": Netlify serves `public/` from its CDN. Checked on 2026-12-16 with commit `5f9e0cf` (version 0.1.0, the code on `test` and `main` that day). The free plan adds a "Powered by Netlify" badge to the pages.

### B2. Steps followed
1. 2026-12-15: Netlify account created with GitHub on the **Free** plan, no card.
2. 2026-12-15: requested the Netlify GitHub App on `UCE-Cloud-Lab-2026`, **only** for `cloud-platforms-practice`, with the permissions listed in A3. Approved by the organization owner on 2026-12-16; the Netlify account was then linked to GitHub with "Connect".
3. 2026-12-16: imported the repository with "Configure manually": branch to publish `main`, build command `npm run build`, publish directory `public`. No `netlify.toml` was needed.
4. Branch deploys turned on for `test` only (allowed branches `main` and `test`), then a build of `test` was started.
5. Added `APP_ENV=production` (production) and `APP_ENV=qa` (branch deploy `test`). The free plan does not allow choosing the scopes of a variable, so it applies to every scope. The first production deploy ran before the variable existed and already shows `production`, because the app reads Netlify's `CONTEXT=production`.
6. Visitor access: new projects were **Private** (visitors had to sign in to the Netlify team, HTTP 401). Production and Deploy Preview visibility were changed to **Public**.
7. Opened both URLs and `/build-info.json` without a Netlify session, and saved the evidence.
8. Credits used: one production deploy (15 of the 300 monthly credits); branch deploys are free.
9. 2026-12-17: turned off Deploy Previews for pull requests, because only `test` and `main` are environments. Before it, pull requests into `dev` and `test` also made previews.

### B3. Environment variables
| Name | QA | PROD | Secret? |
|---|---|---|---|
| `APP_ENV` | `qa` (branch deploy `test`) | `production` | No |
| `PLATFORM_NAME` | Not needed (`NETLIFY` is detected) | Not needed | No |

### B4. Update test (1.0.0 → 1.0.1)
| Step | Commit | QA (`test`) | PROD (`main`) |
|---|---|---|---|
| 1.0.0 promoted (merge of #25 into `test`, 2026-12-16 23:15:59 UTC) | `b0ad5b0` | Ready at 23:16:15 UTC, built by the Git integration with no manual step | Not changed |
| 1.0.0 promoted (merge of #30 into `main`, 2026-12-16 23:53:14 UTC) | `1afdc62` | Not changed | Live at 23:53:26 UTC, built by the Git integration with no manual step |
| 1.0.1 promoted (merge of #38 into `test`, 2026-12-17 01:26:44 UTC) | `0468ccc` | Ready at 01:26:58 UTC, built by the Git integration with no manual step | Not changed (still `1.0.0`) |
| 1.0.1 promoted (merge of #39 into `main`, 2026-12-17 01:41:27 UTC) | `1be052d` | Not changed | Live at 01:41:38 UTC, built by the Git integration with no manual step |

Checked with `/build-info.json` on 2026-12-17: QA shows `1.0.0`, `qa`, `b0ad5b0` and PROD shows `1.0.0`, `production`, `1afdc62`. QA changed while PROD stayed on the old commit until its own promotion. After the `1.0.1` promotions, QA shows `1.0.1`, `qa`, `0468ccc` and PROD shows `1.0.1`, `production`, `1be052d` (checked on 2026-12-17). The times come from the deployment log of the platform.

### B5. Evidence
Files in `evidence/netlify/` (see `evidence/README.md`); the URL is written above each screenshot.

| # | File |
|---|---|
| 1 | `qa-home-20261216.png`, `prod-home-20261216.png` |
| 2, 3 | `deployments-20261216.png`: branch deploy of `test` (Preview) and production deploy of `main` (Live) |
| 4 | The B4 table, from the deployment log of the platform and `/build-info.json` |
| 5 | `qa-build-info-20261216.png`, `prod-build-info-20261216.png` |

### B6. Cost and clean-up
- Cost during the practice: USD 0 (Free plan, no card).
- After the evaluation: delete the Netlify project (Project configuration → General → Delete project) and remove the repository from the Netlify GitHub App.

### B7. Cross-review
| Reviewer | Date | Result |
|---|---|---|
| Julián | 2026-12-16 | Approved Part A. Asked for the exact GitHub permissions in A3 and B2, and optionally no Deploy Previews for pull requests, and a merge of `dev` when `docs/costs.md` conflicts. All done (A3, B2, merge of `dev` on 2026-12-17). |
| Joel | 2026-12-16 | Checked both URLs, `build-info.json` and the tables; asked for the missing evidence, now in `evidence/netlify/`. |
