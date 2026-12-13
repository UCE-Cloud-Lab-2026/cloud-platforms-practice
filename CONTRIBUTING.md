# Contributing

How the four members of the team work in this repository. Everything in the repository (code, docs, commits, pull requests, issues) is written in English.

## 1. One-time set-up

1. Install [Node.js](https://nodejs.org/) 22 or later and [Git](https://git-scm.com/).
2. Tell Git who you are, with the e-mail address verified on your GitHub account (some platforms check the commit author). You can use the private address GitHub gives you in *Settings → Emails*:

   ```bash
   git config --global user.name "Your Name"
   git config --global user.email "ID+username@users.noreply.github.com"
   ```

3. Clone the repository and install the dependencies:

   ```bash
   git clone https://github.com/UCE-Cloud-Lab-2026/cloud-platforms-practice.git
   cd cloud-platforms-practice
   git switch dev
   npm ci
   ```

`npm ci` installs exactly the versions in `package-lock.json`. Do not run `npm install <package>` unless the team agreed to add that dependency (see section 7).

## 2. Run and check the app

| Command | What it does |
|---|---|
| `npm test` | Runs the tests in `test/` |
| `npm run build` | Writes `public/build-info.json` |
| `npm run check:static` | Checks that `public/` can be published as a static site (run it after the build) |
| `npm start` | Starts the server on <http://localhost:3000> (or on `PORT`) |
| `npm run dev` | Same, restarting when a file changes |

Static mode, the way Amplify, Vercel and Netlify publish the app:

```bash
npm run build
npm run check:static
python -m http.server 3100 --directory public
```

Open <http://localhost:3100>: the server tile says "Static hosting". With `npm start` it says "Running".

Optional local settings: copy `.env.example` to `.env` and start with `node --env-file=.env server.js`. The `.env` file is ignored by Git and must never be committed.

## 3. Daily workflow

### Find your task

The same work appears in three places; it is one task, never two:

| Where | What it is for |
|---|---|
| [Jira, epic GPW-177](https://proyectosuce.atlassian.net/browse/GPW-177) (Sprint 4 of the GPW board) | Official plan: owner, estimate, due date, acceptance criteria and **time logging** |
| [GitHub issues](https://github.com/UCE-Cloud-Lab-2026/cloud-platforms-practice/issues?q=is%3Aopen+assignee%3A%40me) (CB-00 to CB-13) | Technical work: activities, pull requests, evidence. The *Jira References* section of each issue links to its GPW tickets |
| [GitHub Project](https://github.com/orgs/UCE-Cloud-Lab-2026/projects/1) | Progress of every issue at a glance |

Use the GPW key of your Jira task (for example `GPW-186`) in your branch, commits and pull request.

### Update `dev` before you start

```bash
git switch dev
git pull
```

### Create a branch

Branch names: `feature/GPW-<number>-<short-description>` (also `docs/GPW-…` or `fix/GPW-…`), with the key of your Jira task and a lowercase description with hyphens.

```bash
git switch -c feature/GPW-186-vercel-deployment
```

### Work on your platform

1. Research first: fill Part A of `docs/platforms/<platform>.md` with facts from the official documentation, each with its link and the date you read it.
2. Implement: connect the platform to this repository, with QA deploying from `test` and PROD from `main`. Configure the variables in the platform settings, not in the code.
3. Add your platform's configuration file only if the platform needs it and you tested it (see [docs/platform-isolation.md](docs/platform-isolation.md)). Never add an empty or untested configuration file.
4. Fill Part B of your platform file and your row in `docs/environments.md`.
5. Save the screenshots in `evidence/<platform>/` (see [evidence/README.md](evidence/README.md)).

### Files you can change

| Who | Files |
|---|---|
| Every member | `docs/platforms/<your platform>.md`, `evidence/<your platform>/`, your row in `docs/environments.md` |
| Platform owner | The configuration files and the deploy workflow of their platform, listed in [docs/platform-isolation.md](docs/platform-isolation.md) |
| Jhon | `docs/comparison.md`, `docs/costs.md` (others add their own facts through a pull request) |
| Shared, by agreement | `server.js`, `src/`, `scripts/`, `public/`, `test/`, `package.json`, `package-lock.json`, `.github/workflows/ci.yml`, `README.md`, `CONTRIBUTING.md` |

A change to a shared file needs a pull request of its own, a short explanation of why every platform needs it, and a review from Julián (environments) and Steven (shared app).

### Commit

Small commits whose message starts with the Jira key and then says, in English and in the imperative, what the commit does.

```bash
git add docs/platforms/vercel.md evidence/vercel/
git commit -m "GPW-186 Configure Vercel QA and production deployments"
```

Check with `git status` that you are not adding `.env`, `node_modules/` or screenshots with private data.

### Open a pull request

```bash
git push -u origin feature/GPW-186-vercel-deployment
```

Then, on GitHub, open a pull request **to `dev`** (it is the default branch):

- Title: `GPW-<number> | <what it does>`, for example `GPW-186 | Research and deploy Hello World on Vercel`.
- Fill in the template, with the Jira key and `Closes #<issue>` (for example `Closes #8`).

### Ask for a review

[`.github/CODEOWNERS`](.github/CODEOWNERS) requests your cross-reviewer automatically when the pull request touches your platform's files. If nobody was requested (for example the reviewer has not joined the organization yet), choose them in the *Reviewers* box. Tell them in the team channel. The reviewer checks the template's checklist, runs the steps under "How to review" and approves or asks for changes. Never approve your own pull request. The author merges after the approval and after CI is green, and deletes the branch.

### Fix review comments

1. Make the changes on the same branch, commit (`GPW-186 Fix the QA environment variable`) and push: the pull request updates itself and CI runs again.
2. Answer each comment and mark the conversation as resolved when it is fixed. Promotions to `test` and `main` cannot be merged with open conversations.
3. Select *Re-request review* next to the reviewer's name.

### Update the project and log your time

| When | GitHub Project (status of your issue) | Jira |
|---|---|---|
| You start | In Progress | Move the task to *En curso* |
| You open the pull request | In Review | — |
| Merged and reviewed, every acceptance criterion met with evidence | Done (closing the issue does it) | Move the task to *Finalizada* |

Log the hours you actually worked **only in Jira** (*Log work* on your GPW task), never in GitHub. Do not close an issue while an acceptance criterion is still open.

### Resolve conflicts

If GitHub says the branch has conflicts with `dev`:

```bash
git switch dev
git pull
git switch feature/GPW-186-vercel-deployment
git merge dev
# edit the files marked with <<<<<<< and >>>>>>>, keep both changes where it makes sense
git add <files>
git commit
git push
```

Most conflicts here come from shared tables (`docs/environments.md`, `README.md`): keep every row and change only yours. If the conflict is in a shared file you do not understand, ask the person who changed it before choosing.

## 4. QA and PROD: promotions

Nobody pushes directly to `test` or `main`; both only receive pull requests.

1. **`dev` → `test` (QA):** when `dev` has changes ready, Julián opens a pull request from `dev` to `test` titled `chore: promote dev to test`. After one approval and green CI it is merged with **Create a merge commit** (never squash a promotion, so the branches keep the same history). Every platform's QA environment then deploys from `test`.
2. **Check QA:** each owner opens their QA URL and checks the version and the commit shown on the page.
3. **`test` → `main` (PROD):** once QA is checked, Julián opens a pull request from `test` to `main` titled `chore: promote test to main`, with one approval, green CI and a merge commit. Every PROD environment deploys from `main`.

The update test of each platform uses the same shared change (version `1.0.0` → `1.0.1`), promoted once for everybody at a time agreed in the team channel. Details: [docs/workflow.md](docs/workflow.md).

## 5. Evidence

- Save screenshots in `evidence/<platform>/` as `<env>-<what>-<yyyymmdd>.png`, for example `qa-home-20261214.png`.
- Show the address bar, the page with the version and the commit, the build log and the branch settings.
- Link them in your platform file (Part B5) and in the issue.

## 6. Research of each platform

Use the sections of `docs/platforms/_template.md` (already copied into each platform file): what it is, plans and prices, requirements, how a deployment works, environments, HTTPS, limits and risks. Rules:

- Every price or limit comes from the official page, with the link and the date you read it.
- Write "Not verified" instead of guessing.
- Note anything that needs a credit card or could cost money **before** you do it, and tell the team.

## 7. Keep secrets and private data out

- Never commit keys, tokens, passwords, `.env` files, certificates or database URLs with credentials.
- Configure variables in the platform settings, separately for QA and PROD.
- A deploy workflow that needs a token uses a GitHub Secret that the repository admin adds; never paste it in the workflow, an issue or a pull request.
- If you committed a secret by mistake, do not just delete the file: tell Julián at once, revoke the key in the platform and create a new one.
- Do not add dependencies, change `engines` or add files that several platforms read (`Procfile`, `.nvmrc`, `.node-version`) without agreeing it in the team channel: they change every platform's build.

## 8. Avoid unnecessary costs

- Use the free plan or the student credit of each platform; read its limits before creating anything and record them in your platform file.
- Do not enter a credit card, start a paid plan or a trial that turns into a paid plan without the team's agreement in the team channel.
- Create only what the practice needs: one QA and one PROD environment, the smallest size available.
- Where the platform offers spending limits or budget alerts, turn them on.
- After the evaluation, stop or delete every resource (including databases, IP addresses and snapshots) and record it in [docs/costs.md](docs/costs.md).
