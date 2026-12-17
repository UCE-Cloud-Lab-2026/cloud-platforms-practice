# AWS Amplify Hosting

| Field | Value |
|---|---|
| Owner | Julián |
| Cross-reviewer | Joel |
| Research date | 2026-12-13 |
| Status | Done: QA and PROD deployed; update test 1.0.0 → 1.0.1 passed on 2026-12-16 (B4) |

> Copy every fact from the official documentation or pricing page and link it with the date you read it.
> Write "Not verified" instead of guessing. Never paste keys, tokens, passwords or card data.

**How to read this page.** Part A is theory taken from the official AWS documentation, read on 2026-12-13. Part B is the practical evidence of the deployment done on 2026-12-13; the update test (B4) is added when versions 1.0.0 and 1.0.1 are promoted. Every item in Part A marked *Planned* is a design decision, not a result. Sources are numbered and listed in [A12](#a12-references).

## Part A · Research (no repository needed)

### A1. What it is

**What it is.** AWS Amplify builds, hosts and scales web apps on AWS. It detects frameworks such as Next.js, Nuxt or Astro, and it deploys the app to the AWS global content delivery network (CDN) [1][2].

**What it is for.** It publishes a web front end straight from a Git repository. A push builds the site and puts it online with an HTTPS URL, with no server to manage [1].

**What problem it solves.** It removes the work of setting up a build server, a storage bucket, a CDN and certificates for each environment. You connect a branch and Amplify does the rest [1][2].

**Type of cloud service.** Fully managed hosting: you do not manage servers or operating systems. In cloud-model terms it is a platform service (PaaS-style) for web front ends:
- static files and single-page apps are served from the CDN;
- server-side rendering code runs in the AWS Region of the app [1][2].

For our app it works as static hosting behind a CDN.

**Internal architecture** (as described by AWS):
1. A push to a connected Git repository starts a deployment [1].
2. Amplify runs the install and build commands. Builds use the plan's compute allowance, measured in vCPU-hours [7][10]. Details of the build image (operating system, preinstalled tools): *Not verified*.
3. The build output is published to the AWS global CDN [2].
4. Each successful build is a **deployment**. An environment URL points to one deployment, and Amplify keeps the last 50 successful deployments per environment [11].
5. Server-side code, when a framework has it, runs in the app's Region [1]. Our app has none.

### A2. Plans and prices
| Plan | Price | What it includes | Limits that matter here | Source (link, date) |
|---|---|---|---|---|
| Basic | USD 0 per month | 5 vCPU-hours of compute (builds and SSR share it), 400 GB-hours of memory, 1M CDN requests, 100 GB data transfer | "Amplify never bills you on Basic". At an allowance the app pauses until next month: new builds are blocked, and at 1M requests or 100 GB the site stops being served. Up to 10 Basic plans per AWS organization | [9][10], 2026-12-13 |
| Pro | USD 20 per month | Higher allowances | Overage is off by default | [9][10], 2026-12-13 |
| Pro Plus | USD 45 per month | Higher allowances | Overage is off by default | [9][10], 2026-12-13 |

- Amplify subscribes the account to the free Basic plan by default [10].
- Amplify charges appear on the AWS bill, and AWS Free Tier credits can be applied to them [9].
- An older pay-as-you-go price table (build minutes, GB stored, GB served) is still online [17]. It conflicts with the plan model above. *Check in the console which model the account shows before deploying.*

### A3. Requirements to start
- **Account type, credit card, student benefit:**
  - An AWS account.
  - Whether the Basic plan itself needs a payment method: *Not verified*. The AWS Free Tier FAQ says most new customers can sign up without one [16].
  - No student benefit found.
- **GitHub permissions it asks for (personal account, organization, admin):**
  - Amplify connects to a repository on github.com or gitlab.com [1].
  - The exact GitHub App and its permissions: *Not verified*.
  - For an organization repository, an organization owner normally has to approve the connection: *Not verified*.
- **Restrictions on private repositories or team members:** none found. This repository is public.

### A4. How a deployment works
- **How it receives the code from GitHub:**
  - The repository is connected once.
  - After that, each push to a tracked branch triggers a build and a deployment [1][6].
- **How it identifies the technology:**
  - Amplify detects known frameworks [1][3].
  - A framework's static output deploys without an adapter. An adapter is needed only to run a framework's server-side rendering code [3].
  - Plain Express is not in the list of supported frameworks [3].
- **How it installs dependencies:** the install command follows the lock file. With a lock file it runs `npm ci`; without one it uses `npm install` [5].
- **Build:** the build command is set in the console or in `amplify.jsonc`, for example `npm run build` [4][5].
- **Configuration file, if any:**
  - `amplify.jsonc` in the app root. Its keys are `name`, `deploy` (`install`, `build`, `output_directory`), `env` (variables per environment), `routes`, `spa_fallback` and `cache_key` [5].
  - The CLI command is `aws amplifygen3` [4].
- **Run, static files or Node.js server:**
  - Static output is served from the CDN [2].
  - Running an arbitrary Node.js server (`server.js` with `npm start`) is not described in the official pages read, so it is treated as *not supported* [3].

### A5. Environments
- **Built-in environments:**
  - Every app starts with a `production` and a `preview` environment [1].
  - `production` builds and deploys only on pushes to `main`. The source branch can be changed [6].
  - `preview` builds and deploys every push to a branch other than `main`, by default [6].
  - The `preview` environment is created automatically and cannot be removed [12].
- **Custom environments:**
  - You can add a custom environment, for example `qa`, with optional branch tracking [12].
  - Example tracking rules are `*`, `!main` and `feature/*` [12].
  - "Any merge or update to the tracked branch automatically generates a deployment to that environment" [6].
- **Environment URLs** [13]:
  - `production`: `https://<app-name>.amplify.app`.
  - Other environments: `https://preview-<id>--<app-name>.amplify.app`.
- **Promotion and rollback:**
  - A deployment can be promoted to an environment.
  - Automatic promotion of the latest deployment can be turned off [11].

### A6. HTTPS and domains
- **Default domain:** `amplify.app` subdomains served over HTTPS [13].
- **Certificate and custom domains:** *Not verified* (custom domains are not used in this practice).

### A7. Limits, risks and open questions
- **Sleep or pause when idle:**
  - No sleep when idle.
  - On Basic, the app pauses when it reaches an allowance, until the next month [10].
- **Build minutes, bandwidth, credits:**
  - 5 vCPU-hours of compute per month on Basic, shared by every build of the app [9].
  - Builds of `dev` and `feature/*` pushes in `preview` would spend that allowance.
- **Other limitations:**
  - Custom response headers cannot be set on a static site that does not use a supported framework [15].
  - Up to 4 KB of variables per environment [7].
- **What could block the demo:**
  - Reaching the Basic compute allowance.
  - A GitHub connection that needs an organization owner's approval.
  - The open question about `preview` below.
- **Questions for the team or the instructor:**
  - Can the `preview` environment be stopped from building `dev` and `feature/*`? The documentation read does not say. *Check in the console (Settings > Environments) before connecting the repository.*
  - Which variables does Amplify set at build time for the branch and the commit? The current variables page lists only backend variables (`AMPLIFY_APP_URL` and others), not `AWS_BRANCH` or `AWS_COMMIT_ID` [7]. **Answered in B3:** the Amplify Hosting console used in the lab sets `AWS_APP_ID`, `AWS_BRANCH` and `AWS_COMMIT_ID` at build time; the deployed page showed the platform, the branch and the commit from them.

### A8. Operations
- **Scaling:**
  - Static content is served by the AWS CDN, so there are no servers or instance counts to scale [2].
  - Backend capacity, when an app has a backend, scales automatically within a plan maximum [14]. Our app has no backend.
- **Environment variables:**
  - Each variable belongs to one environment, so the same name can have different values in `qa` and `production` [7].
  - Variables are available at build and at run time through `process.env` [7].
  - They are set in the console, with `aws amplifygen3 var set NAME value --env production`, or in the `env` block of `amplify.jsonc` [5][7].
- **Logs:**
  - Build logs are on each deployment page, or available with `aws amplifygen3 logs get --log-type build --deployment-id <id>` [8].
  - Access logs go to CloudWatch Logs, in the group `/aws/amplifygen3/<app-name>/<environment-name>/access-logs`.
  - In `production` access logs are on by default at 5% sampling and kept one week; other environments have them off until enabled [18].
- **Rollback:**
  - Promoting a previous deployment is an instant rollback. It does not rebuild [11].
  - The CLI command is `aws amplifygen3 deployment promote --id <id> --env production` [11].
- **Deleting the app:**
  - `aws amplifygen3 app delete --app <name> --yes`, or from the console. The environment URLs stop working with the app [19].
  - Amplify does not delete integrated resources, and it keeps the log groups under `/aws/amplifygen3/<app-name>/` [19].

### A9. Advantages and disadvantages
- **Advantages:**
  - A push publishes the site, with no server to manage [1].
  - HTTPS URLs and a global CDN out of the box [2][13].
  - Environments per branch, and instant rollback by promotion [6][11].
  - A Basic plan that does not bill [10].
- **Disadvantages:**
  - It is built for front ends and frameworks. A plain Express server is not a supported target [3].
  - Control over the build image and response headers is limited [15].
  - The `preview` environment cannot be removed [12].
  - The documentation has changed recently, and two price models are still online [9][17].

### A10. Real use cases
These are the uses AWS describes [1][2][3]:
- marketing and documentation sites built with static generators (Hugo, Jekyll, Eleventy, Gatsby);
- single-page apps (React, Angular, Vue);
- full-stack framework apps (Next.js, Nuxt, Astro, SvelteKit) with server-side rendering in the app's Region.

### A11. How it applies to our Hello World app (planned before implementing; the result is in Part B)
- **Mode:**
  - Amplify serves the app in **static mode**: `npm run build` writes `public/build-info.json`, and Amplify publishes `public/`.
  - The Express mode of the same app is shown on Elastic Beanstalk instead. The two platforms show two service models with one codebase.
- **Planned `amplify.jsonc`** (to be added in the implementation pull request):
  - `deploy.install`: `npm ci`
  - `deploy.build`: `npm run build`
  - `deploy.output_directory`: `public`
- **Environments:**

  | Environment | Branch | `APP_ENV` | `GIT_BRANCH` | `PLATFORM_NAME` |
  |---|---|---|---|---|
  | `qa` (custom, tracks the branch) | `test` | `qa` | `test` | `AWS Amplify` |
  | `production` | `main` | `production` | `main` | `AWS Amplify` |

  - `PLATFORM_NAME` and `GIT_BRANCH` are set by hand because the variables `AWS_APP_ID` and `AWS_BRANCH`, which the app looks for, are not in the current Amplify documentation.
  - **Result (B3):** not needed. Amplify sets `AWS_APP_ID`, `AWS_BRANCH` and `AWS_COMMIT_ID`, so only `APP_ENV` is set per branch.
- **Region:** `us-east-1`, in an AWS account used only for this practice's resources.
- **Verification:** the page shows the version, environment, branch and commit from `build-info.json`.
  - The commit comes from `git rev-parse HEAD` if the build has the Git history. **Result (B3):** it comes from `AWS_COMMIT_ID`; a build started by hand needs `--commit-id` (B2, step 5).
  - It is checked against the **Commit** field of the Amplify deployment [13] and against `git log` on GitHub.
- **Automatic update test:** merge a change into `test`, confirm that a QA deployment starts on its own and that PROD does not change, then promote to `main`.

### A12. References
All read on 2026-12-13.
1. Welcome to AWS Amplify, https://docs.aws.amazon.com/amplify/latest/userguide/welcome.html
2. Amplify Hosting user guide, https://docs.aws.amazon.com/amplify/hosting/userguide/welcome.html
3. Frameworks, https://docs.aws.amazon.com/amplify/latest/userguide/ssr-deployment-specification.html
4. Configure build settings, https://docs.aws.amazon.com/amplify/latest/userguide/build-settings.html
5. Configuration reference (`amplify.jsonc`), https://docs.aws.amazon.com/amplify/latest/userguide/yml-specification-syntax.html
6. Environments, https://docs.aws.amazon.com/amplify/latest/userguide/multi-environments.html
7. Environment variables, https://docs.aws.amazon.com/amplify/latest/userguide/environment-variables.html
8. Build logs, https://docs.aws.amazon.com/amplify/latest/userguide/deploy-your-app-build-logs.html
9. Amplify pricing, https://aws.amazon.com/amplify/pricing/
10. Plans and pricing (docs), https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html
11. Promote a deployment, https://docs.aws.amazon.com/amplify/latest/userguide/deploy-your-app-promote.html
12. Create an environment, https://docs.aws.amazon.com/amplify/latest/userguide/deploy-your-app-create-environment.html
13. Serving traffic, https://docs.aws.amazon.com/amplify/latest/userguide/deploy-your-app-serving-traffic.html
14. Backend capacity, https://docs.aws.amazon.com/amplify/latest/userguide/backend-capacity.html
15. Custom headers, https://docs.aws.amazon.com/amplify/latest/userguide/custom-headers.html
16. AWS Free Tier FAQs, https://aws.amazon.com/free/free-tier-faqs/
17. Amplify Hosting (pay-as-you-go table), https://aws.amazon.com/amplify/amplifyhosting/
18. Access logs, https://docs.aws.amazon.com/amplify/latest/userguide/using-access-logs.html
19. Delete an app, https://docs.aws.amazon.com/amplify/latest/userguide/deploy-your-app-delete-app.html

## Part B · Implementation (needs the shared app)

> Done on 2026-12-13 in the AWS Academy Learner Lab (course 201435, Region `us-east-1`; the account ID is left out of this page and of the screenshots). The automatic update test is still pending (B4).

### B0. What changed from the plan in A11
- **Account.** There is no account of our own; the app runs in the Learner Lab. The lab README does not list Amplify, but the session role is allowed to create Amplify apps and branches (checked with `aws iam simulate-principal-policy`, then confirmed by creating the app).
- **Console.** The lab opens the **Amplify Hosting** console (the one with branches and `amplify.yml`), not the newer console with `amplify.jsonc` and the fixed `production`/`preview` environments described in A4–A5. Each environment is a connected **branch**; there is no `preview` environment, so `dev` and `feature/*` never build.
- **Pricing.** No Basic plan applies to this console in the lab: it is billed **per use** (A2 table for Amplify Hosting [17]).
- **No `amplify.yml` in the repository.** The build settings live in the Amplify app (console), so no platform file is committed.

### B1. Result
| Environment | Branch | URL | HTTPS | Auto-deploy |
|---|---|---|---|---|
| QA | `test` | https://test.dtxz8fuo44vmc.amplifyapp.com | Yes (Amplify certificate) | Yes: branch auto-build on push (to be shown in B4) |
| PROD | `main` | https://main.dtxz8fuo44vmc.amplifyapp.com | Yes (Amplify certificate) | Yes: branch auto-build on push (to be shown in B4) |

Amplify keeps serving both URLs when the lab session is stopped (static files on its CDN), unlike Elastic Beanstalk.

### B2. Steps followed
1. **GitHub connection.** Amplify console > Create app > GitHub. The organization owner installed the AWS Amplify GitHub App on `UCE-Cloud-Lab-2026` with access to **only** `cloud-platforms-practice`; the repository list showed only that repository.
2. **App.** Name `cloud-practice-hello` (app ID `dtxz8fuo44vmc`), first branch `main`, no SSR, no service role, standard build instance, Amazon Linux 2023 build image.
3. **Build settings** (stored in the app):

   ```yaml
   version: 1
   frontend:
     phases:
       preBuild:
         commands:
           - 'npm ci --cache .npm --prefer-offline'
       build:
         commands:
           - 'npm run build'
     artifacts:
       baseDirectory: public
       files:
         - '**/*'
     cache:
       paths:
         - '.npm/**/*'
   ```

4. **Branches** (AWS CLI from CloudShell):

   | Branch | Stage | Auto-build | Pull request previews | Variables |
   |---|---|---|---|---|
   | `main` | `PRODUCTION` | on | off | `APP_ENV=production` |
   | `test` | `BETA` | on | off | `APP_ENV=qa` |

   Automatic branch creation is off, so no other branch is connected.
5. **First builds.** The first `main` build, started by the console, had no commit ID (the page showed `HEAD`). It was rebuilt with `aws amplify start-job --job-type RELEASE --commit-id <sha>`; the `test` build was started the same way. Builds started by a push carry the commit by themselves.
6. **Check.** Both URLs answered with HTTP 200 about 45 seconds after the builds started.

### B3. Environment variables
| Name | QA | PROD | Secret? |
|---|---|---|---|
| `APP_ENV` | `qa` | `production` | No |
| `PLATFORM_NAME` | not needed | not needed | No |

The platform, branch and commit come from the build variables Amplify sets (`AWS_APP_ID`, `AWS_BRANCH`, `AWS_COMMIT_ID`), which the app already reads. They were confirmed in the result: `platform: AWS Amplify`, `branch: test` / `main`, `commit: 5f9e0cf…`.

### B4. Update test (1.0.0 → 1.0.1)
No step was done by hand: each promotion started an Amplify job through the Git webhook. Times are in Ecuador time (UTC-5) on 2026-12-16. "Seen" is the first check of a monitor that read `/build-info.json` of the twelve environments in rounds of about 25 seconds.

| Step | Merge | Amplify job (UTC) | Seen on the page | Time |
|---|---|---|---|---|
| 1.0.0 to QA (#25) | 18:16:00 | `test` job 2, `b0ad5b0`, 23:16:03 → 23:17:02 | 18:17:26 | 1 min 26 s |
| 1.0.0 to PROD (#30) | 18:53:15 | `main` job 3, `1afdc62`, 23:53:18 → 23:54:18 | 18:54:32 | 1 min 17 s |
| 1.0.1 to QA (#38) | 20:26:44 | `test` job 3, `0468ccc`, 01:26:47 → 01:28:05 | 20:28:24 | 1 min 40 s |
| 1.0.1 to PROD (#39) | 20:41:28 | `main` job 4, `1be052d`, 01:41:30 → 01:42:56 | 20:42:59 | 1 min 31 s |

- The job starts 2–3 seconds after the merge; the build and the deployment take about 1.5 minutes.
- While QA showed `1.0.1` (from 20:28:24), PROD kept `1.0.0` until the promotion to `main` at 20:41:28.
- Amplify does not wait for the GitHub checks: it builds as soon as the branch changes. Here that is safe, because `test` and `main` change only through pull requests whose checks already passed.

### B5. Evidence
Files in `evidence/amplify/`:

| File | Shows |
|---|---|
| `qa-home-20261213.jpg` | QA page: AWS Amplify, `QA · qa`, branch `test`, `v0.1.0`, commit `5f9e0cf`, static hosting |
| `prod-home-20261213.jpg` | PROD page: `PROD · production`, branch `main`, same commit |
| `qa-build-info-20261213.json`, `prod-build-info-20261213.json` | `build-info.json` served by each branch |
| `console-branches-20261213.png` | Both branches with a successful deployment |
| `qa-home-address-bar-20261215.png` | QA page in a browser window with the address bar: `https://test.dtxz8fuo44vmc.amplifyapp.com`, AWS Amplify, `QA · qa`, branch `test`, `v0.1.0`, commit `5f9e0cf` |
| `prod-home-address-bar-20261215.png` | PROD page with the address bar: `https://main.dtxz8fuo44vmc.amplifyapp.com`, `PROD · production`, branch `main`, same commit |
| `qa-home-1.0.1-20261216.jpg` | QA page at 20:31: `v1.0.1`, commit `0468ccc`, branch `test` |
| `prod-home-1.0.0-during-qa-1.0.1-20261216.jpg` | PROD page at the same time: still `v1.0.0`, commit `1afdc62` |
| `jobs-test-auto-20261216.png` | `aws amplify list-jobs` for `test` and `main`: one job per promotion, each with its commit |

The 2026-12-13 page captures were taken without the address bar; the 2026-12-15 captures show it (clean browser profile, no personal data).

### B6. Cost and clean-up
- **Prices** (Amplify Hosting, pay per use [17], read on 2026-12-13): build USD 0.01 per minute (standard instance), storage USD 0.023 per GB-month, data transfer out USD 0.15 per GB. The free allowances on that page may not apply to a lab account, so they are not counted.
- **Estimate:** three builds of about one minute (about USD 0.03), a site of a few hundred KB (under USD 0.01 per month), almost no traffic. The whole practice, including the update test, stays under **USD 0.10**, far below the USD 5 limit.
- **Recorded:** the Learner Lab panel showed "Used $0 of $50" after the first builds (the panel updates with a delay).
- **Clean-up after the evaluation:** delete the app `cloud-practice-hello` (Amplify console > App settings > General > Delete app), then remove the AWS Amplify GitHub App from the organization if no other app uses it.

### B7. Cross-review
Reviewer, date and comments.
