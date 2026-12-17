# Environments and branches

## Branch model

```
feature/* ──► dev ──► test ──► main
                       │        │
                       QA       PROD
```

| Branch | Environment | `APP_ENV` | How it changes |
|---|---|---|---|
| `dev` | Development (local, optional previews) | `development` | Pull requests from work branches |
| `test` | QA | `qa` | Promotion pull request from `dev` |
| `main` | PROD | `production` | Promotion pull request from `test` |

Promotions, protections and versions: [workflow.md](workflow.md).

## Environments per platform

Fill in one row per platform when its implementation is done.

| Platform | Owner | How QA and PROD are separated | QA URL | PROD URL | Auto-deploy | Notes |
|---|---|---|---|---|---|---|
| AWS Amplify Hosting | Julián | One Amplify app; one connected branch per environment (`test` → QA, `main` → PROD) with its own `APP_ENV` | https://test.dtxz8fuo44vmc.amplifyapp.com | https://main.dtxz8fuo44vmc.amplifyapp.com | Yes: build on every push to the branch | HTTPS by Amplify; static mode; AWS Academy Learner Lab; keeps serving when the lab session is stopped. [Details](platforms/amplify.md#b1-result) |
| AWS Elastic Beanstalk | Julián | Two environments of one application (`cloud-practice-qa` follows `test`, `cloud-practice-prod` follows `main`), each with its own `APP_ENV` and `SYNC_BRANCH` | http://cloud-practice-qa-2590.us-east-1.elasticbeanstalk.com | http://cloud-practice-prod-2590.us-east-1.elasticbeanstalk.com | Yes, once the sync is bootstrapped: each instance polls its branch every 2 minutes ([sync](platforms/elastic-beanstalk-sync.md)) | HTTP only (known deviation, [B1](platforms/elastic-beanstalk.md#b1-result)); single instance; answers only while the Learner Lab session runs |
| DigitalOcean App Platform | Joel | Two apps (`cloud-practice-qa`, `cloud-practice-prod`), each tracking its own branch | https://cloud-practice-qa-uaj32.ondigitalocean.app | https://cloud-practice-prod-q2s6h.ondigitalocean.app | On push to `test` / `main` | Health check on `/health`; details in [digitalocean.md](platforms/digitalocean.md) |
| Railway | Joel | One project, two environments (`qa`, `production`), each tracking its branch | https://cloud-platforms-practice-qa.up.railway.app | https://cloud-platforms-practice-production.up.railway.app | Yes, on push after CI passes (Wait for CI) | `PLATFORM_NAME` not needed; Railpack, `npm start`, port 8080 |
| Vercel | Steven | Production branch `main`; QA = Preview deployments of `test` with `APP_ENV=qa` scoped to that branch | https://cloud-platforms-practice-git-test-steven-morales.vercel.app | https://cloud-platforms-practice.vercel.app | Yes | Hobby plan; static from `public/` |
| Netlify | Steven | Production branch `main`; QA = branch deploy of `test` with `APP_ENV=qa` for that branch | https://test--cloud-platforms-practice.netlify.app | https://cloud-platforms-practice.netlify.app | Yes | Free plan (credits); static from `public/` |
| Heroku | Jhon | Planned: one pipeline with two apps, QA (`test`) and PROD (`main`) | Not deployed | Not deployed | Planned: on push, after CI | It needs a card and admin access to the repository. Tested only on a computer, with the official Heroku builder. [Details](platforms/heroku.md) |
| Supabase | Jhon | Two projects: `cloud-practice-qa` and `cloud-practice-prod` | [QA API](https://lgznathgggbxeqblkkua.supabase.co/rest/v1/app_info) (needs the publishable key) | [PROD API](https://amocylrwhjgdyeconzbj.supabase.co/rest/v1/app_info) (needs the publishable key) | No: the SQL is run by hand | Basic demo: a table with the version (`1.0.1` in both on 2026-12-16). It does not host the page. [Details](platforms/supabase.md) |
| WordPress (additional) | Joel | One environment (Railway project `WORDPRESS`) | n/a | https://wordpress-production-bd72c415.up.railway.app | No (Docker image, no repository) | Official `wordpress` image + Railway MySQL, a volume on each; port 80 |

## Variables

| Name | Purpose | Where it is set |
|---|---|---|
| `PORT` | Port of the Node.js server | The platform sets it |
| `APP_ENV` | Environment shown on the page | Platform settings, per environment |
| `PLATFORM_NAME` | Platform shown on the page when it cannot be detected | Platform settings |
| `COMMIT_SHA`, `GIT_BRANCH` | Commit and branch when the platform does not expose them | Build settings or workflow |

The app has no secrets. Platform tokens or keys used by a workflow go only in GitHub Secrets or in the platform, never in this repository.
