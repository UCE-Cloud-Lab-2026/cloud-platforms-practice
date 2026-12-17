---
marp: true
theme: default
paginate: true
size: 16:9
---

# Cloud Platforms Practice

**One Hello World app, deployed to several cloud platforms, each with a QA and a PROD environment**

Cloud Computing · Universidad Central del Ecuador · 2026

Julián Guevara · Joel Paredes · Jhon Avila · Steven Morales

---

# Shared flow

![w:1150](deployment-flow.png)

`feature/GPW-*` → `dev` → `test` (QA) → `main` (PROD). Every platform builds the same commit; the page shows platform, environment, version and commit.

---

# AWS Amplify Hosting · Julián

| | QA (`test`) | PROD (`main`) |
|---|---|---|
| URL | https://test.dtxz8fuo44vmc.amplifyapp.com | https://main.dtxz8fuo44vmc.amplifyapp.com |
| HTTPS | Yes (Amplify certificate) | Yes |
| Deploy | Build on every push to the branch | Build on every push to the branch |

- Static hosting of `public/`; one Amplify app, one connected branch per environment.
- Keeps serving when the AWS Academy lab session is stopped (CDN).

---

# AWS Elastic Beanstalk · Julián

| | QA (`test`) | PROD (`main`) |
|---|---|---|
| URL | http://cloud-practice-qa-2590.us-east-1.elasticbeanstalk.com | http://cloud-practice-prod-2590.us-east-1.elasticbeanstalk.com |
| HTTPS | No (single instance, no certificate) | No |
| Deploy | Pull-based sync every 2 minutes (GPW-181) | Pull-based sync every 2 minutes |

- Node.js server (`npm start`), one instance per environment.
- No credentials in GitHub: each instance polls its branch, deploys only commits with green CI, checks `/health` and rolls back on failure.

---

# DigitalOcean App Platform · Joel

| | QA (`test`) | PROD (`main`) |
|---|---|---|
| URL | https://cloud-practice-qa-uaj32.ondigitalocean.app | https://cloud-practice-prod-q2s6h.ondigitalocean.app |
| HTTPS | Yes; `http://` redirects (301) | Yes |
| Deploy | On push to `test` | On push to `main` |

- PaaS that runs the Node.js server (`npm start`); two apps, one per environment.
- Shared container at USD 5 a month per app, so USD 10 for QA + PROD.

---

# Railway · Joel

| | QA (`test`) | PROD (`main`) |
|---|---|---|
| URL | https://cloud-platforms-practice-qa.up.railway.app | https://cloud-platforms-practice-production.up.railway.app |
| HTTPS | Yes; `http://` redirects (301) | Yes |
| Deploy | On push to `test`, after CI passes | On push to `main`, after CI passes |

- One project, two environments (`qa`, `production`), each tracking its branch.
- Railpack detects Node.js; Railway sets `PORT`.

---

# Vercel · Steven

| | QA (`test`) | PROD (`main`) |
|---|---|---|
| URL | https://cloud-platforms-practice-git-test-steven-morales.vercel.app | https://cloud-platforms-practice.vercel.app |
| HTTPS | Yes (automatic certificate) | Yes |
| Deploy | Preview of branch `test`, `APP_ENV=qa` | Production branch `main` |

- Static hosting of `public/` with the preset **Other**: Vercel would otherwise run `server.js` (Express) as a function.
- Custom environments need Pro, so QA is the `test` preview branch; an Ignored Build Step builds only `test` and `main`.
- Hobby plan, USD 0, no card; the QA URL had a Vercel login, which was turned off.

---

# Netlify · Steven

| | QA (`test`) | PROD (`main`) |
|---|---|---|
| URL | https://test--cloud-platforms-practice.netlify.app | https://cloud-platforms-practice.netlify.app |
| HTTPS | Yes (automatic certificate) | Yes |
| Deploy | Branch deploy of `test` (free) | Production branch `main` (15 credits each) |

- Static hosting of `public/`; `CONTEXT`, `BRANCH` and `COMMIT_REF` fill the page.
- Branch deploys are off by default; turned on for `test` only. The project started as Private and was made Public.
- Free plan: 300 credits a month, no card.

---

# Heroku · Jhon

| | QA (`test`) | PROD (`main`) |
|---|---|---|
| URL | Pending | Pending |
| Status | Research done | Waits for two decisions (A7) |

- PaaS with dynos; no free plan, so the cost decision comes before any resource.
- Research and costs in `docs/platforms/heroku.md`.

---

# Supabase · Jhon (scope pending the instructor)

| | QA | PROD |
|---|---|---|
| Set-up | Project `cloud-practice-qa` | Project `cloud-practice-prod` |
| Demo | A one-row table with the version, read through the REST API | Same |
| Status | Scope pending the instructor's confirmation | |

- Backend as a service (PostgreSQL, auth, storage); it does not host the Hello World page.
- Two separate projects instead of branches; Free plan, USD 0.

---

# WordPress on Railway · Joel (additional)

| | Single environment |
|---|---|
| URL | https://wordpress-production-bd72c415.up.railway.app |
| Set-up | Official `wordpress` image + Railway MySQL, a volume on each |
| Test | A post survived a redeploy and a database restart |

- Not part of the branch flow: deployed from a Docker image.

---

# Update test

| Platform | QA: `1.0.0` seen (merge into `test` at 18:16:00) | PROD: `1.0.0` (merge into `main` at 18:53:15) | QA: `1.0.1` seen (merge into `test` at 20:26:44) | PROD: `1.0.1` seen (merge into `main` at 20:41:28) |
|---|---|---|---|---|
| Vercel | 18:16:30 · `b0ad5b0` | `1afdc62` | 20:27:00 · `0468ccc` | 20:41:36 · `1be052d` |
| Netlify | 18:16:30 · `b0ad5b0` | `1afdc62` | 20:27:00 · `0468ccc` | 20:41:47 · `1be052d` |
| Railway | 18:16:58 · `b0ad5b0` | `1afdc62` | 20:27:30 · `0468ccc` | 20:42:47 · `1be052d` |
| Amplify | 18:17:26 · `b0ad5b0` | `1afdc62` | 20:28:10 · `0468ccc` | 20:43:07 · `1be052d` |
| DigitalOcean | 18:17:26 · `b0ad5b0` | `1afdc62` | 20:28:10 · `0468ccc` | 20:42:47 · `1be052d` |
| Elastic Beanstalk | 18:20:14 · `b0ad5b0` (one-time manual set-up included) | `1afdc62` | 20:28:00 · `0468ccc` | 20:44:07 · `1be052d` |

- Times in Ecuador time, checked every 15 seconds (#30). During the QA test every PROD stayed on the old version.
- At 18:59 the six PRODs showed `1.0.0` and commit `1afdc62`. With `1.0.1`, QA showed the new version while every PROD stayed on `1.0.0` until the promotion to `main` (#38, #39; details in `docs/comparison.md`).

---

# Comparison and cost

| Platform | What it runs | Monthly cost of QA + PROD | Card |
|---|---|---|---|
| Vercel | Static files | USD 0 (Hobby) | No |
| Netlify | Static files | USD 0 (300 credits) | No |
| Amplify | Static files | Under USD 0.10 | No (lab) |
| Railway | Node.js server | Not verified (trial with USD 5 of credit) | No |
| DigitalOcean | Node.js server | USD 10 | Yes |
| Elastic Beanstalk | Node.js server | About USD 24 | No (lab) |
| Heroku (research) | Would run the server | USD 14 with Basic; USD 5 with Eco, which sleeps | Yes |
| Supabase | Database demo | USD 0 (two Free projects) | No |

- Reference: USD 5 a month. Only the static platforms and Supabase stay under it for QA + PROD.
- Details, sources and dates in `docs/comparison.md` and `docs/costs.md`.

---

# Results and next steps

- Same app, same branch model, eight platforms plus WordPress compared with the same criteria (`docs/comparison.md`, `docs/costs.md`).
- Update test done: version **1.0.1** reached QA after the promotion to `test` and PROD only after the promotion to `main` on the six platforms that host the page.
- After the evaluation: delete every resource and record it in `docs/costs.md`.
