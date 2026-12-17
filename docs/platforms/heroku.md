# Heroku

| Field | Value |
|---|---|
| Owner | Jhon |
| Cross-reviewer | Steven |
| Research date | 2026-12-15 |
| Status | Research done; tested locally with the official builder ([Part B](#part-b--local-test-with-the-official-heroku-builder)); not deployed on Heroku, because it needs a card |

> Copy every fact from the official documentation or pricing page and link it with the date you read it.
> Write "Not verified" instead of guessing. Never paste keys, tokens, passwords or card data.

**How to read this page.** Part A comes from the official Heroku pages, read on 2026-12-15. Part B is a local test, not a deployment. Sources are numbered and listed in [A8](#a8-references).

## Part A · Research (no repository needed)

### A1. What it is
- **Service model:** platform as a service (PaaS). Apps run in "lightweight Linux containers called dynos" that Heroku manages [2].
- **What it runs:** web servers, workers and one-off tasks in many languages, plus managed PostgreSQL and Key-Value Store [2]. A buildpack detects the language; a `package.json` in the root selects the Node.js one [5].
- **Typical use:** apps and APIs that deploy from Git without managing a server.
- **For our app:** one web dyno per environment running the Node.js server (`npm start`).
- **State of the platform:** in February 2026 Heroku published an update about its future; the version of 2026-12-04 says it stays available to new customers who pay with a card, with no change in prices or features [3].

### A2. Plans and prices
Heroku has no free plan: every dyno size has a price [1].

| Plan | Price | What it includes | Limits that matter here | Source (link, date) |
|---|---|---|---|---|
| Eco | USD 5 per month, flat | 1000 dyno hours a month, shared by all the Eco apps of the account; 0.5 GB of RAM | Sleeps after 30 minutes without traffic; personal apps only; the full USD 5 is charged even when subscribing mid-month | [1][4], 2026-12-15 |
| Basic | USD 7 per month for each dyno, about USD 0.01 an hour, prorated to the second | Always on; 0.5 GB of RAM | One dyno for each process type | [1][6][7], 2026-12-15 |
| Standard-1X | USD 25 per month for each dyno | Metrics, zero-downtime deploys, several dynos | More than the practice needs | [1][6], 2026-12-15 |
| Student offer | Credit of USD 13 per month for 24 months (USD 312) | Pays for dynos and Heroku data services, not third-party add-ons | GitHub Student Developer Pack, 18 or older, **and a valid card**; usage above USD 13 is charged to the card; not valid for a Heroku Team | [2], 2026-12-15 |

**QA + PROD:**

| Option | Full month | 3 days |
|---|---|---|
| Two Basic dynos | USD 14 | about USD 1.40 (own estimate: 2 × 7 × 3/30) |
| Eco (both apps share the hours) | USD 5 | USD 5, because the fee is flat |

For this practice **Basic is cheaper and does not sleep**, if both apps are deleted after the evaluation. Eco is cheaper from about 11 days on.

### A3. Requirements to start
- **Account type, credit card, student benefit:**
  - A verified account, which means a card on file, is required to create an app, deploy code or use dynos [8].
  - Visa, MasterCard, American Express, Discover and JCB credit cards; debit cards only from Visa, MasterCard and JCB. Heroku makes a temporary hold of USD 1, which is not a charge [8].
  - The student offer also needs the card [2].
  - Without a card, a person can only be a collaborator on the app of someone who has a verified account [8].
- **GitHub permissions it asks for:**
  - Automatic deploys need **admin access to the repository**, because Heroku registers a webhook. In an organization, the account must be a member, not an outside collaborator [9].
  - If the organization restricts third-party apps, an organization admin must approve Heroku [9].
  - It asks for read and write permission on the repositories of the account: it uses OAuth, not a GitHub App limited to one repository [9].
- **Restrictions on private repositories or team members:** none found for this practice; the repository is public.

### A4. How a deployment works
- **Build (Node.js buildpack):**
  - With a `package-lock.json` it installs with `npm ci`, runs the `build` script of `package.json`, then removes the development dependencies [10]. Ours is `npm run build`.
  - The Node.js version comes from `engines.node`. Heroku recommends a range such as `26.x` and advises against open ranges like ours (`>=22`) [11]. The file is shared, so it does not change here; the version installed goes into Part B.
- **Run:**
  - Without a `Procfile`, the `start` script is the web process [5]. Ours is `npm start`, so the shared contract of [platform-isolation.md](../platform-isolation.md) works.
  - The app must listen on `PORT` within 60 seconds [12]. `server.js` already reads `PORT`.
- **Configuration file:** none needed.

### A5. Environments
- **Planned:** one pipeline, `cloud-practice`, with two apps:
  - QA, in the *Staging* stage: automatic deploys from `test`, `APP_ENV=qa`, `GIT_BRANCH=test`;
  - PROD, in the *Production* stage: automatic deploys from `main`, `APP_ENV=production`, `GIT_BRANCH=main`.
- "Wait for CI to pass before deploy" deploys only after every check of the commit passes [9]. On in both apps.
- A pipeline can also **promote** the build of QA to PROD without building again [13]. We do not use it: the practice promotes with the pull request `test` → `main`, so PROD builds from `main` as on the other platforms.
- **Variables:** Heroku gives the commit to the build in `SOURCE_VERSION` [14], which `src/build-info.js` already reads. No variable with the branch was found, so `GIT_BRANCH` is set by hand in each app; without it the page may show `unknown`.

### A6. HTTPS and domains
- Each app gets `<app>-<identifier>.herokuapp.com` [15], with a certificate that Heroku provides [16].
- Custom domains are possible, with automatic certificates from Let's Encrypt [17]; not needed here.
- Whether `http://` redirects to `https://` by itself: *Not verified* (to check in Part B).

### A7. Limits, risks and open questions
- **Sleep or pause when idle:** Eco sleeps after 30 minutes without traffic and wakes "after a short delay" with the next request. If the 1000 hours run out, every Eco app of the account sleeps until the next month [4]. Basic does not sleep [1].
- **Build minutes, bandwidth, credits:** no monthly quota of build minutes found. A build can take up to 25 minutes, and bandwidth has a soft limit of 2 TB per app per month [12].
- **Node.js version:** in the local test the builder took 26.15.0 from our range `>=22`, but the CI checks only Node.js 22 and 24. A real deployment could also get a version that the CI has not checked. Changing `engines` is a decision of the team.
- **What could block the demo:**
  - **The card.** Nothing can be created without one, and our [rules](../../CONTRIBUTING.md#8-avoid-unnecessary-costs) ask for the agreement of the team before entering it.
  - **Admin access.** The owner of this task does not have it on the repository.
  - The student credit can take time to be approved; until then usage goes to the card [2].
- **Questions for the team or the instructor:**
  1. Does the team agree to use a card for Heroku, with two Basic dynos for a few days (about USD 0.47 a day) and both apps deleted after the evaluation?
  2. How do we connect GitHub? (a) Julián gives Jhon the admin role on this repository while the practice lasts; (b) Julián is added as a collaborator of both Heroku apps and connects GitHub himself (*Not verified*); or (c) a workflow `deploy-heroku.yml` with a Heroku token that Julián saves as a GitHub Secret.
  3. If the team does not agree to use a card, is this research enough for the instructor, with the deployment marked as *Blocked*?

### A8. References
All read on 2026-12-15.

1. Pricing: https://www.heroku.com/pricing/
2. Heroku for GitHub Students: https://www.heroku.com/github-students/
3. An Update on Heroku: https://www.heroku.com/blog/an-update-on-heroku/
4. Eco dyno hours: https://devcenter.heroku.com/articles/eco-dyno-hours
5. Node.js behavior: https://devcenter.heroku.com/articles/nodejs-behavior-in-heroku
6. Dyno sizes: https://devcenter.heroku.com/articles/dyno-sizes and dyno tiers: https://devcenter.heroku.com/articles/dyno-tiers
7. Usage and billing: https://devcenter.heroku.com/articles/usage-and-billing
8. Account verification: https://devcenter.heroku.com/articles/account-verification
9. GitHub integration: https://devcenter.heroku.com/articles/github-integration
10. Node.js builds: https://devcenter.heroku.com/articles/nodejs-classic-buildpack-builds
11. Node.js support: https://devcenter.heroku.com/articles/nodejs-support
12. Limits: https://devcenter.heroku.com/articles/limits
13. Pipelines: https://devcenter.heroku.com/articles/pipelines
14. Buildpack API: https://devcenter.heroku.com/articles/buildpack-api
15. Custom domains: https://devcenter.heroku.com/articles/custom-domains
16. HTTP routing: https://devcenter.heroku.com/articles/http-routing
17. Automated Certificate Management: https://devcenter.heroku.com/articles/automated-certificate-management
18. Heroku CNB builder images (read on 2026-12-16): https://github.com/heroku/cnb-builder-images
19. Buildpacks and Heroku generations (read on 2026-12-16): https://devcenter.heroku.com/articles/buildpacks and https://devcenter.heroku.com/articles/generations

## Part B · Local test with the official Heroku builder

**The app is not published on Heroku.** Every app needs an account with a card (A3), and the team did not use one. Instead, on 2026-12-16 the app was built and run on a computer with `heroku/builder:24`, the builder image that Heroku publishes for its Cloud Native Buildpacks [18]. Heroku maintains these buildpacks for all its generations; Fir uses only them, and Cedar also has the classic ones [19].

### B1. Result
| Environment | Branch and commit | Address | Version | Auto-deploy |
|---|---|---|---|---|
| QA | `test`, `b0ad5b0` | `http://127.0.0.1:5101` (local) | `1.0.0` | No |
| PROD | `main`, `1afdc62` | `http://127.0.0.1:5102` (local) | `1.0.0` | No |

The page shows the platform as "Heroku (local test)", so a screenshot cannot be taken for a real deployment.

| Measured | QA | PROD |
|---|---|---|
| Node.js build step | 12.5 s | 13.0 s |
| Complete build, with the download and the export of the images | 159 s | 175 s |
| From the start of the container to the server ready | 1.0 s | 0.6 s |
| Memory in use, with a limit of 512 MB | 44 MB | 44 MB |
| `/health` | 200, `{"status":"ok"}` | 200, `{"status":"ok"}` |

**These times are not comparable with the other platforms:** they depend on the computer, and there was no push, queue or network of Heroku.

### B2. Steps followed
1. Export the code of each branch to its own folder:

   ```bash
   mkdir qa && git archive origin/test | tar -x -C qa
   mkdir prod && git archive origin/main | tar -x -C prod
   ```

2. Build each image with the `pack` tool (image `buildpacksio/pack:latest` of 2026-12-16, which is version 0.41.0 on Docker Hub) and the builder of Heroku:

   ```bash
   pack build cloud-practice-heroku-qa --path qa --builder heroku/builder:24 \
     --env APP_ENV=qa --env GIT_BRANCH=test --env COMMIT_SHA=<commit> \
     --env "PLATFORM_NAME=Heroku (local test)"
   ```

3. Run it with the memory of a Basic dyno and the port in `PORT`, as Heroku does:

   ```bash
   docker run -d --memory 512m -e PORT=5101 -p 127.0.0.1:5101:5101 cloud-practice-heroku-qa
   ```

4. Repeat for PROD with `--path prod`, `APP_ENV=production`, `GIT_BRANCH=main` and port 5102.

**Which Heroku generation this represents.** `heroku/builder:24` uses Cloud Native Buildpacks, so the test is close to a build on Fir, or on Cedar with the `cnb` stack [19]. A classic Cedar build does not use `pack` and can differ in details, such as the Node.js version.

What the test confirmed, without any configuration file:
- The builder detected Node.js and chose version 26.15.0 from our range `>=22`.
- It ran `npm ci`, then `npm run build`, and removed the development dependencies.
- It set `npm start` as the web process, without a `Procfile`.
- With QA stopped, PROD kept answering: they are two separate processes.

What it does **not** prove: HTTPS, the public address, the deploy from GitHub, the pipeline, and the sleep of Eco dynos. Those facts come only from the documentation (Part A).

### B3. Environment variables
| Name | QA | PROD | Secret? |
|---|---|---|---|
| `APP_ENV` | `qa` | `production` | No |
| `GIT_BRANCH` | `test` | `main` | No |
| `COMMIT_SHA` | The commit of `test` | The commit of `main` | No |
| `PLATFORM_NAME` | `Heroku (local test)` | `Heroku (local test)` | No |
| `PORT` | 5101 | 5102 | No |

On Heroku, `PLATFORM_NAME`, `COMMIT_SHA` and `PORT` would not be set by hand (A5).

### B4. Update test (1.0.0 → 1.0.1)
Not applicable: there is no automatic deployment to measure.

### B5. Evidence
In [`evidence/heroku/`](../../evidence/heroku/):
- `local-qa-home-20261216.png` and `local-prod-home-20261216.png`: the page in each environment;
- `local-qa-build-log-20261216.txt` and `local-prod-build-log-20261216.txt`: the logs of the builder;
- `local-run-20261216.txt`: `/health`, `/api/info`, the memory and the test with QA stopped.

### B6. Cost and clean-up
- Cost during the practice: USD 0. No account, card or cloud resource was used.
- Clean-up: delete the two local containers and their images. There is nothing to delete on Heroku.

### B7. Cross-review
Reviewer, date and comments.
