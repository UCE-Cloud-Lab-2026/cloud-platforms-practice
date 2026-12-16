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
| URL | Pending | Pending |
| Status | Research done | Implementation pending |

- PaaS that runs the Node.js server from the repository.
- Research and costs in `docs/platforms/digitalocean.md`.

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
| URL | Pending (GitHub App approval) | Pending (GitHub App approval) |
| Plan | Hobby, USD 0, no card | Hobby |
| Deploy | Preview branch `test`, `APP_ENV=qa` | Production branch `main` |

- Static hosting of `public/` with the preset **Other**: Vercel would otherwise run `server.js` (Express) as a function.
- Custom environments need Pro, so QA is the `test` preview branch.

---

# Netlify · Steven

| | QA (`test`) | PROD (`main`) |
|---|---|---|
| URL | Pending (GitHub App approval) | Pending (GitHub App approval) |
| Plan | Free, 300 credits per month, no card | Free |
| Deploy | Branch deploy of `test` (free) | Production branch `main` (15 credits each) |

- Static hosting of `public/`; `CONTEXT`, `BRANCH` and `COMMIT_REF` fill the page.
- Branch deploys are off by default; turned on for `test` only.

---

# Heroku · Jhon

| | QA (`test`) | PROD (`main`) |
|---|---|---|
| URL | Pending | Pending |
| Status | Research done | Waits for two decisions (A7) |

- PaaS with dynos; no free plan, so the cost decision comes before any resource.
- Research and costs in `docs/platforms/heroku.md`.

---

# Supabase · Jhon (provisional)

| | QA | PROD |
|---|---|---|
| Set-up | Project `qa` | Project `prod` |
| Status | Scope awaiting the instructor's confirmation | |

- Backend as a service (PostgreSQL, auth, storage); it does not host the Hello World page.
- Two separate projects instead of branches.

---

# WordPress on Railway · Joel (additional)

| | Single environment |
|---|---|
| URL | https://wordpress-production-bd72c415.up.railway.app |
| Set-up | Official `wordpress` image + Railway MySQL, a volume on each |
| Test | A post survived a redeploy and a database restart |

- Not part of the branch flow: deployed from a Docker image.

---

# Results and next steps

- Same app, same branch model, nine platforms compared with the same criteria (`docs/comparison.md`, `docs/costs.md`).
- Update test: version **1.0.1** must reach QA after the promotion to `test` and PROD only after the promotion to `main`; the time is recorded per platform.
- After the evaluation: delete every resource and record it in `docs/costs.md`.
