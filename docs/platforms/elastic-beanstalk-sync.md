# Elastic Beanstalk: pull-based sync from GitHub

| Field | Value |
|---|---|
| Owner | Julián |
| Jira | GPW-181 |
| Files | `.platform/sync/eb-sync.sh`, `.platform/hooks/postdeploy/50_ebsync.sh` (read only by Elastic Beanstalk) |
| Status | Code under review; tested from AWS CloudShell on 2026-12-13; not active on the instances yet |

## What it is

The QA and PROD environments run in an AWS Academy Learner Lab. The usual push-based options do not work there (see section A11 of [elastic-beanstalk.md](elastic-beanstalk.md)): the lab does not allow IAM roles for OIDC, CodePipeline cannot connect to GitHub because CodeConnections and CodeBuild are denied, and the lab's temporary keys are not stored in GitHub.

So each environment **pulls** instead of being pushed to. This is **automatic synchronization by polling**:

1. A systemd timer on the environment's own instance runs `eb-sync.sh` every 2 minutes, as the unprivileged system user `ebsync`.
2. The script reads which commit its branch points to (`git ls-remote`, public repository, no token).
3. If that commit is already running, it stops.
4. Otherwise it asks the GitHub API whether the required checks `verify (node 22)` and `verify (node 24)` finished with success for that commit. If they are still running it waits for the next round; if one failed it never deploys that commit.
5. It downloads that exact commit, writes `build-info.json` (platform, environment, branch, commit), zips the server files, uploads the zip to the Elastic Beanstalk bucket, creates the application version and updates its own environment.
6. It waits for the environment to be `Ready` on the new version, checks `/health` and that `/api/info` shows the commit. If that fails, it goes back to the last version that worked.

| Environment | Property `SYNC_BRANCH` | Deploys |
|---|---|---|
| `cloud-practice-qa` | `test` | Only commits on `test` |
| `cloud-practice-prod` | `main` | Only commits on `main` |

## Safeguards

| Requirement | How |
|---|---|
| One branch per environment | `SYNC_BRANCH` comes from the environment's own properties; the script accepts only `test` with `APP_ENV=qa` and `main` with `APP_ENV=production` |
| No code from pull requests, forks or feature branches | It reads only `refs/heads/test` or `refs/heads/main`. Those branches change only through reviewed pull requests with green CI (repository rulesets) |
| CI must pass | Latest run of each required check must be `completed` and `success` |
| Deploy only a new commit, never the same one twice | The running version's description holds the full commit; equal commit means no action |
| No parallel deployments | `flock` lock, and the timer starts the next run 2 minutes after the previous one **ends** (`OnUnitInactiveSec`); it also waits while the environment is not `Ready` |
| No infinite loops | A deployment creates no commit, and the same commit is never deployed again |
| Limited retries | At most 3 attempts per commit; a commit whose CI failed is never deployed |
| Check after deploying | Environment `Ready` on the new version and not `Red`, `/health` = `ok`, `/api/info` shows the commit |
| Rollback | Back to the last version that passed (kept in `/var/lib/ebsync/last-good`). Every version stays in the application for a manual rollback from the console |
| No secrets | No keys anywhere: the AWS CLI uses the instance profile through the instance metadata service (IMDSv2). The GitHub calls need no token |
| Not root | systemd service with `User=ebsync`, `NoNewPrivileges`, `ProtectSystem=strict`, `ProtectHome`, `PrivateTmp`; it can write only to `/var/lib/ebsync`. Only the install hook runs as root, because Elastic Beanstalk runs hooks as root |
| Least privilege | **Limited by the lab:** the instance profile is the lab's `LabRole`, which is broader than needed, and the lab does not allow creating a narrower role. In an account of our own the role would allow only `elasticbeanstalk:CreateApplicationVersion`, `UpdateEnvironment`, `Describe*` on this application and `s3:PutObject` on its prefix |
| QA and PROD independent | Separate instances, separate timers, separate branch; one failing does not touch the other |

## Polling compared with GitHub Actions

| | Polling (this) | GitHub Actions push |
|---|---|---|
| Who starts the deployment | The environment, every 2 minutes | GitHub, on the push event |
| Time from merge to live | CI time + up to 2 minutes + about 1 minute to deploy | CI time + about 1 minute |
| Credentials | None stored (instance profile) | Needs AWS access from GitHub: OIDC role or stored keys |
| Works in the Learner Lab | Yes | Only with lab keys stored in GitHub (not allowed here) |
| Where to see the history | Elastic Beanstalk events and application versions; `journalctl -u ebsync` on the instance | The workflow runs in GitHub |
| Runs when the lab session is stopped | No (the instances are stopped) | The workflow runs, but the deployment fails because the environment is stopped |
| Cost | Nothing extra (runs on the environment's instance); 30 `git ls-remote` calls per hour | Nothing extra on public repositories |

**Advantages:** no credentials leave AWS; it works inside the lab's limits; it deploys only what passed CI; it needs no extra server.
**Limitations:** up to 2 minutes of delay; it depends on the lab session (the instances stop when it ends); an environment that is replaced (new instance) installs the sync again on its first deployment; the GitHub REST API allows 60 unauthenticated calls per hour per IP address, so the script calls it only when there is a new commit.

## Bootstrap

The sync is installed by the `postdeploy` hook, so an environment gets it the first time it runs a version that contains `.platform/`. That version reaches `test` and `main` only through the normal reviewed promotions. The first deployment of that commit to each environment is started once by hand (the same script, run from AWS CloudShell); from then on every new commit on the branch is deployed automatically.

## Tests done (2026-12-13, from AWS CloudShell, lab session)

| Test | Result |
|---|---|
| Normal run, QA already on the branch commit | `up to date at 5f9e0cf`, no deployment |
| Forced dry run (`FORCE=1 DRY_RUN=1`) | Read the branch, CI `success`, built `build-info.json`, stopped before uploading |
| Wrong pair (`test` with `APP_ENV=production`) | Refused, exit code 1 |
| Forced real run on QA (`FORCE=1`) | Uploaded, created `test-5f9e0cf-20261214033040`, updated QA (Elastic Beanstalk events 03:30:45 → 03:31:06 UTC), `/health` ok, commit matched; 30 seconds in total |

Still to test on the instances after the review: the install hook, the timer, the `ebsync` user, and the update test `1.0.0` → `1.0.1`.

## How to check it on an instance

```bash
systemctl list-timers ebsync.timer
journalctl -u ebsync --since "1 hour ago"
```
