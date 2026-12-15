# Keeping the platforms independent

Nine implementations share one repository. A file that one platform reads can change how another platform builds or runs the app, so every file has an owner and some files are not allowed at all without an agreement.

## The shared contract

Every platform uses the same two commands and nothing else:

- **Build:** `npm run build` (static platforms publish the `public/` folder afterwards).
- **Start:** `npm start` (server platforms; the app listens on `PORT`).

Elastic Beanstalk, Heroku, Railway and DigitalOcean App Platform all run `npm start` by default when the repository has no `Procfile`, and Amplify, Vercel and Netlify can all be told to run `npm run build` and publish `public/`. Each owner confirms this default in the official documentation during the research.

## Shared files

Changes need their own pull request, a reason that applies to every platform, and a review from Julián and Steven.

| File | Why it is shared |
|---|---|
| `server.js`, `src/`, `scripts/`, `public/`, `test/` | The app itself |
| `package.json`, `package-lock.json` | Every platform reads `scripts`, `engines` and the dependencies |
| `.github/workflows/ci.yml` | The required check of every promotion |
| `.gitignore`, `.gitattributes`, `.env.example` | Affect every clone |
| `README.md`, `CONTRIBUTING.md`, `docs/workflow.md`, `docs/how-it-works.md`, this file | Team documentation |
| `docs/environments.md` | Shared table: each owner edits only their row |

## Files owned by each platform

Created only by the owner, only when the platform needs them, and only after testing them. **Never commit an empty or placeholder configuration file**: several platforms detect these files and an empty one can break the build.

| Platform | Owner | Files it may add | Who else reads them | Prefer |
|---|---|---|---|---|
| AWS Amplify Hosting | Julián | `amplify.yml` (root) | Only Amplify | The build settings in the Amplify console if no file is needed |
| AWS Elastic Beanstalk | Julián | `.ebextensions/`, `.platform/`, `.ebignore`, `.github/workflows/deploy-elastic-beanstalk.yml` | Only Elastic Beanstalk (and its CLI) | Defaults: Node.js platform running `npm start` |
| DigitalOcean App Platform | Joel | `.do/app.yaml`, `.github/workflows/deploy-digitalocean.yml` | Only DigitalOcean | The app settings in the control panel |
| Railway | Joel | `railway.json` or `railway.toml` | Only Railway | Service settings, or the config file path setting pointing to the file |
| WordPress (additional) | Joel | Documentation and evidence only | — | WordPress runs outside this repository |
| Vercel | Steven | `vercel.json` | Only Vercel | Project settings: build `npm run build`, output `public` |
| Netlify | Steven | `netlify.toml` | Only Netlify | Site settings: build `npm run build`, publish `public` |
| Heroku | Jhon | `app.json` only if needed | Only Heroku | No `Procfile` (see below) |
| Supabase (provisional) | Jhon | `supabase/` (config and migrations) | Only the Supabase CLI | — |

Every owner also owns `docs/platforms/<platform>.md` and `evidence/<platform>/`.

## Files that affect several platforms

Do not add these without agreeing it in the team channel and through a shared pull request:

| File | Why it is risky |
|---|---|
| `Procfile` | Heroku, Elastic Beanstalk, DigitalOcean App Platform and possibly Railway read it. One platform's start command would change all of them. `npm start` already works everywhere. |
| `.nvmrc`, `.node-version` | Several builders (for example Netlify and Amplify build images) read them to choose the Node.js version. The shared choice is `engines` in `package.json`. |
| New `package.json` scripts or dependencies | Run on every platform's build. A platform-only script must be named `<platform>:<task>` and must not change `build` or `start`. |
| Any file in the repository root that a builder detects (`Dockerfile`, `docker-compose.yml`, `index.js`, `api/`, `functions/`) | Builders choose their strategy from these files; a `Dockerfile` makes several of them build a container instead of the Node.js app. |
| `vercel.json` with rewrites to `server.js` | Vercel can run Express as a function; the agreed Vercel set-up is static (`public/`). Steven checks how Vercel detects this repository and records it. |

## Workflows

- `ci.yml` is shared and only verifies the app; it never deploys.
- A platform that deploys from GitHub Actions gets its own file, `deploy-<platform>.yml`, triggered only by pushes to `test` and `main`, using a GitHub environment (`qa`, `prod`) and its own secrets, added by the repository admin. A failing deploy workflow must not block the others or the CI.
- Platforms that connect to GitHub directly (Amplify, Vercel, Netlify, Railway, DigitalOcean, Heroku) need no workflow: each one watches the `test` and `main` branches through its own GitHub app.

## Variables

- Set in the platform settings, separately for QA and PROD: `APP_ENV`, `PLATFORM_NAME`, and `COMMIT_SHA` / `GIT_BRANCH` only if needed.
- Never in the code, a committed `.env` or a workflow file.

## Review rule

A pull request that touches files of another owner, or a shared file, must be reviewed by that owner. [`.github/CODEOWNERS`](../.github/CODEOWNERS) requests the cross-reviewer of each path automatically; reviewers who have not joined the organization yet are listed there in comments and are requested by hand until they join.
