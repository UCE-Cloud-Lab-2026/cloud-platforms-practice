# Workflow: branches, pull requests and promotions

## Branch model

```
feature/*, docs/*, fix/*  ──PR──►  dev  ──PR──►  test  ──PR──►  main
                                    │              │              │
                              integration         QA            PROD
```

| Branch | Purpose | Deploys to | How it changes | Protection |
|---|---|---|---|---|
| `dev` | Integration of every member's work (default branch) | Nothing, or optional preview deployments | Pull requests from work branches | Pull request (no approval required yet), no force push, no deletion |
| `test` | QA | The QA environment of every platform | Pull request from `dev` only | Pull request, 1 approval, CI green, no force push, no deletion |
| `main` | PROD | The PROD environment of every platform | Pull request from `test` only | Pull request, 1 approval, CI green, no force push, no deletion |

`dev` is the default branch, so new pull requests target it automatically and the code on `test` and `main` only changes through promotions.

## Work branches

- Start from an up-to-date `dev`; one branch per Jira task (epic GPW-177) and its GitHub issue.
- Names: `feature/GPW-<number>-<description>` (also `docs/GPW-…`, `fix/GPW-…`), for example `feature/GPW-186-vercel-deployment`.
- Commits: `GPW-<number> <summary>`, for example `GPW-186 Configure Vercel QA and production deployments`.
- Pull request to `dev` titled `GPW-<number> | <summary>`, with the template filled in and `Closes #<issue>`.
- `CODEOWNERS` requests the cross-reviewer; one approval, CI green, then the author merges (squash is fine here) and deletes the branch.

## Promotions

| Step | Who opens it | Title | Merge method | After the merge |
|---|---|---|---|---|
| `dev` → `test` | Julián (environment strategy) | `chore: promote dev to test` | Create a merge commit | Every QA environment redeploys; owners check their QA URL |
| `test` → `main` | Julián | `chore: promote test to main` | Create a merge commit | Every PROD environment redeploys; owners check their PROD URL |

Rules:

- Never squash or rebase a promotion: it would give `test` and `main` a different history from `dev` and cause conflicts in the next promotion.
- Promote to `main` only what was checked in QA.
- If something breaks in QA or PROD, fix it on a branch from `dev` and promote again. Do not commit directly to `test` or `main`.
- Agree the time of each promotion in the team channel: it redeploys every platform at once.

## Versions

| Version | When |
|---|---|
| `0.1.0` | Starting point published on all three branches |
| `1.0.0` | After Steven's review of the shared app, promoted to `test` and `main` |
| `1.0.1` | Shared update test: one change to `package.json`, promoted once; each owner records how long their platform took to show it |

## Required checks

The CI workflow (`.github/workflows/ci.yml`) runs on every push and pull request to `dev`, `test` and `main`. It installs the dependencies with `npm ci`, runs the tests, builds, checks the static site, serves `public/` as a static host and starts the Node.js server. The jobs `verify (node 22)` and `verify (node 24)` must pass before a promotion can be merged.

## Protections and the free plan

The repository is public, so its rules are available on the GitHub Free plan for organizations. They are set as repository rulesets:

- `main` and `test`: pull request required, one approval, CI required, every conversation resolved, merge commit only, no force push, no deletion.
- `dev`: pull request required (no approval required for now), no force push, no deletion.
- `.github/CODEOWNERS` requests the cross-reviewer of each path automatically; its approval is not required by the rules, so a reviewer who has not joined yet never blocks the team.
- Organization owners can bypass the pull request rule only through a pull request. This lets the repository admin merge while the other members are not yet in the organization; after they join, every pull request gets a real review.

Limits of the free plan that matter here: rules and the required reviews depend on the repository being public; private repositories in a free organization do not get them. GitHub Actions minutes are free and unlimited for public repositories on standard runners.
