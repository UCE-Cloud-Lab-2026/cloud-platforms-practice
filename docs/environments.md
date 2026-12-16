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
| DigitalOcean App Platform | Joel | | | | | |
| Railway | Joel | | | | | |
| Vercel | Steven | | | | | |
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
