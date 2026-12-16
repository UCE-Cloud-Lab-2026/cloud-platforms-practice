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
| AWS Amplify Hosting | Julián | | | | | |
| AWS Elastic Beanstalk | Julián | | | | | |
| DigitalOcean App Platform | Joel | | | | | |
| Railway | Joel | | | | | |
| Vercel | Steven | Production branch `main`; QA = Preview deployments of `test` with `APP_ENV=qa` scoped to that branch | https://cloud-platforms-practice-git-test-steven-morales.vercel.app | https://cloud-platforms-practice.vercel.app | Yes | Hobby plan; static from `public/` |
| Netlify | Steven | | | | | |
| Heroku | Jhon | | | | | |
| Supabase (provisional) | Jhon | Two projects (`qa`, `prod`) | n/a | n/a | | |
| WordPress (additional) | Joel | One environment | | | | |

## Variables

| Name | Purpose | Where it is set |
|---|---|---|
| `PORT` | Port of the Node.js server | The platform sets it |
| `APP_ENV` | Environment shown on the page | Platform settings, per environment |
| `PLATFORM_NAME` | Platform shown on the page when it cannot be detected | Platform settings |
| `COMMIT_SHA`, `GIT_BRANCH` | Commit and branch when the platform does not expose them | Build settings or workflow |

The app has no secrets. Platform tokens or keys used by a workflow go only in GitHub Secrets or in the platform, never in this repository.
