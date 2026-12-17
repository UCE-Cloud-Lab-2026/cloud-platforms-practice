# Cloud Platforms Practice

A small **Hello World** app that the team deploys to several cloud platforms, each with a **QA** environment (branch `test`) and a **PROD** environment (branch `main`). The same code works on platforms that only serve static files and on platforms that run a Node.js server, so every platform can be compared with the same app.

Academic activity of the Cloud Computing course, Universidad Central del Ecuador (2026).

The page shows:

| Item | Static platforms | Node.js platforms |
|---|---|---|
| Hello World | ✔ | ✔ |
| Platform name | ✔ | ✔ |
| Environment (DEV, QA, PROD) | ✔ | ✔ |
| Version | ✔ | ✔ |
| Commit | ✔ | ✔ |
| Build date | ✔ | ✔ |
| Server status | "Static hosting" | "Running", Node.js version and start time |

It adapts to phones and desktops and follows the light or dark mode of the device.

> **Status:** version `1.0.1`, the shared update test: it changes only the version, so every platform must show `1.0.1` in QA first and in PROD only after the promotion to `main` (see [docs/workflow.md](docs/workflow.md#versions)). Version `1.0.0` was approved by Steven after his review of the shared app (GPW-182).

## Quick start

Requirements: [Node.js](https://nodejs.org/) 22 or later and Git.

```bash
git clone https://github.com/UCE-Cloud-Lab-2026/cloud-platforms-practice.git
cd cloud-platforms-practice
git switch dev
npm ci              # installs the exact versions in package-lock.json
npm test            # 9 tests
npm run build       # writes public/build-info.json
npm start           # http://localhost:3000
```

Check the static mode (what Amplify, Vercel and Netlify publish):

```bash
npm run build
npm run check:static
python -m http.server 3100 --directory public    # http://localhost:3100 shows "Static hosting"
```

## How it works

```
npm run build ──► scripts/build-info.js ──► public/build-info.json
                                              │
  static platform ─── publishes public/ ──────┤  the page reads build-info.json
  Node.js platform ── npm start ── server.js ─┘  the page also reads /api/info (adds runtime data)
                                                 /health answers health checks
```

The build collects the platform, environment, version, commit and build time from the variables each platform sets. On a Node.js platform the server adds the runtime values. Full explanation, file by file: [docs/how-it-works.md](docs/how-it-works.md).

## Repository structure

```
cloud-platforms-practice/
├─ server.js                 Express server: static files, /build-info.json, /api/info, /health
├─ src/build-info.js         Detects platform, environment, version, commit and build time
├─ scripts/build-info.js     npm run build: writes public/build-info.json
├─ scripts/check-static.js   npm run check:static: checks that public/ works as a static site
├─ public/                   The page (index.html, css/, js/): works with or without the server
├─ test/                     Tests with node:test (no test framework needed)
├─ docs/
│  ├─ how-it-works.md        Technical explanation of every file and of the environment detection
│  ├─ workflow.md            Branches, pull requests, promotions, conflicts
│  ├─ environments.md        QA and PROD per platform, variables, URLs
│  ├─ platform-isolation.md  Shared files, files owned by each platform, rules
│  ├─ comparison.md          Comparison table (same criteria for every platform)
│  ├─ costs.md               Costs and clean-up record
│  └─ platforms/             One research and implementation file per platform
├─ evidence/                 One folder per platform for screenshots
├─ .github/                  CI workflow, pull request and issue templates
├─ .env.example              Optional variables for local use (no secrets)
└─ package.json
```

## Branches and environments

`feature/*` → `dev` → `test` (QA) → `main` (PROD). Every platform deploys its QA environment from `test` and its PROD environment from `main`. Details: [docs/workflow.md](docs/workflow.md) and [docs/environments.md](docs/environments.md).

## Platforms and owners

| Platform | Owner | Cross-reviewer | Research and implementation |
|---|---|---|---|
| AWS Amplify Hosting | Julián | Joel | [docs/platforms/amplify.md](docs/platforms/amplify.md) |
| AWS Elastic Beanstalk | Julián | Joel | [docs/platforms/elastic-beanstalk.md](docs/platforms/elastic-beanstalk.md) |
| DigitalOcean App Platform | Joel | Jhon | [docs/platforms/digitalocean.md](docs/platforms/digitalocean.md) |
| Railway | Joel | Jhon | [docs/platforms/railway.md](docs/platforms/railway.md) |
| WordPress (additional) | Joel | Julián | [docs/platforms/wordpress.md](docs/platforms/wordpress.md) |
| Vercel | Steven | Julián | [docs/platforms/vercel.md](docs/platforms/vercel.md) |
| Netlify | Steven | Julián | [docs/platforms/netlify.md](docs/platforms/netlify.md) |
| Heroku | Jhon | Steven | [docs/platforms/heroku.md](docs/platforms/heroku.md) |
| Supabase (provisional, pending the instructor) | Jhon | Steven | [docs/platforms/supabase.md](docs/platforms/supabase.md) |

Other responsibilities: Julián, branch and environment strategy; Steven, review of the shared app and the visual material; Jhon, comparison table, costs and the final delivery package.

The work is planned in Jira under the epic [GPW-177](https://proyectosuce.atlassian.net/browse/GPW-177) (owners, estimates, due dates and time logging) and tracked technically in the [issues](https://github.com/UCE-Cloud-Lab-2026/cloud-platforms-practice/issues) and the GitHub Project [Cloud Platforms Research and Deployment](https://github.com/orgs/UCE-Cloud-Lab-2026/projects/1). Each issue links to its Jira tickets; they are the same work, counted once.

## How to contribute

Read [CONTRIBUTING.md](CONTRIBUTING.md) before your first change. In short: branch from `dev` as `feature/GPW-<number>-<description>`, change only the files of your platform, open a pull request to `dev`, and let your cross-reviewer review it. Log time only in Jira.

## Security rules

- No secrets in this repository: keys and tokens go only in the platform settings or in GitHub Secrets.
- Never commit a `.env` file; only `.env.example`, which has no real values.
- Screenshots in `evidence/` must not show keys, passwords, e-mail addresses, phone numbers or card data.
- Stop or delete paid resources after the evaluation and record it in [docs/costs.md](docs/costs.md).

## License

No license has been chosen yet. Until the team adds one, the authors keep all rights to the code.
