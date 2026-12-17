# AWS Elastic Beanstalk

| Field | Value |
|---|---|
| Owner | Julián |
| Cross-reviewer | Joel |
| Research date | 2026-12-13 |
| Status | Done: QA and PROD deployed; sync agent active on both; update test 1.0.0 → 1.0.1 passed on 2026-12-16 (B4) |

> Copy every fact from the official documentation or pricing page and link it with the date you read it.
> Write "Not verified" instead of guessing. Never paste keys, tokens, passwords or card data.

**How to read this page.**
- Part A is theory taken from the official AWS documentation and pricing pages, read on 2026-12-13.
- Part B holds the practical evidence: the first deployment done on 2026-12-13 and the automatic sync. The update test (B4) is added when versions 1.0.0 and 1.0.1 are promoted.
- In Part A, items marked *Planned* are design decisions, not results.
- Sources are numbered and listed in [A13](#a13-references).

## Part A · Research (no repository needed)

### A1. What it is

**What it is.** AWS Elastic Beanstalk runs web applications on AWS resources that it creates and manages for you. You upload an application version, and Elastic Beanstalk launches an **environment** to run it [1].

**What it is for.** You can run a server application, such as Node.js with Express, without setting up servers, proxies, scaling or monitoring by hand [1][2].

**What problem it solves.** It removes the manual work of preparing servers: launching instances, installing the runtime, configuring the reverse proxy, health checks, scaling and log collection. You still keep access to the underlying resources [1][5].

**Type of cloud service.** Platform as a Service (PaaS). You choose a platform, for example Node.js, and give Elastic Beanstalk your code. It runs the code on Amazon EC2 instances in your account [1][5].

**Internal architecture** [1][5][9]:
- **Application.** A logical group of environments, versions and saved configurations.
- **Application version.** Points to an Amazon S3 object with the deployable code. Elastic Beanstalk keeps these objects in a bucket named `elasticbeanstalk-<region>-<account-id>`.
- **Environment.** A collection of AWS resources that runs one application version at a time.
- **Web server tier.** EC2 instances that answer HTTP requests. A worker tier also exists for background jobs; it is not used here.
- **Single-instance environment.** One EC2 instance with an Elastic IP address and no load balancer.
- **Load-balanced environment.** Adds Elastic Load Balancing and EC2 Auto Scaling.
- **On each instance.** A proxy server (NGINX by default) receives traffic and forwards it to the Node.js process. An agent reports health [2][7].
- **Not verified.** Whether the environment's resources are created through an AWS CloudFormation stack.

### A2. Plans and prices
| Item | Price | Notes | Source (link, date) |
|---|---|---|---|
| Elastic Beanstalk | No extra charge | You pay for the resources it creates | [14], 2026-12-13 |
| EC2 `t3.micro` (Linux, us-east-1) | USD 0.0104 per hour | Billed per second, 60-second minimum | [20], 2026-12-13 |
| Public IPv4 address (in use or idle) | USD 0.005 per hour | About USD 3.60 per month | [21], 2026-12-13 |
| EBS gp3 | About USD 0.08 per GB-month | Rate from the worked example; the price table did not load | [22], 2026-12-13 |
| Example from AWS, single instance | About USD 12 per month | `t3.micro` about USD 7.50, 8 GB gp3 about USD 0.64, IPv4 about USD 3.60 | [14], 2026-12-13 |
| Example from AWS, load balanced | About USD 29 per month | The Application Load Balancer alone is about USD 16–18 plus capacity units | [14], 2026-12-13 |
| Data transfer out | First 100 GB per month free | Shared across all services and Regions | [23], 2026-12-13 |

- The Free Tier offer for Elastic Beanstalk covers **Standard mode only** [14].
- Free Tier credits can offset the EC2, EBS and IPv4 costs [14][24]. They do not guarantee that nothing is billed.

### A3. Requirements to start
- **Account type, credit card, student benefit:**
  - Any AWS account.
  - No student benefit found.
- **IAM roles:**
  - The console offers to create the service role `aws-elasticbeanstalk-service-role` [11].
  - The console creates a default instance profile when the first environment is created [12].
- **GitHub permissions it asks for (personal account, organization, admin):**
  - Elastic Beanstalk itself does not connect to GitHub.
  - The GitHub link comes from the delivery tool; see [A5](#a5-environments) and [A11](#a11-automatic-delivery-from-github-options-compared).
- **Restrictions on private repositories or team members:** none found. This repository is public.

### A4. How a deployment works
- **How it receives the code:**
  - An application version (a ZIP source bundle) is uploaded to S3 and deployed to an environment [1][9].
  - The upload can come from the console, the EB CLI (`eb create`, `eb deploy`), the AWS CLI, AWS CodePipeline or a CI workflow [13][15].
- **How it identifies the technology:**
  - It does not detect it. You choose the platform branch, for example **Node.js 22 running on 64-bit Amazon Linux 2023** [4].
  - Each Node.js platform version on Amazon Linux 2023 supports one Node.js version, so `engines` in `package.json` is ignored [3][4].
- **How it installs dependencies:**
  - If the bundle has a `package.json` and no `node_modules`, Elastic Beanstalk runs `npm install`. It does not run `npm ci` and it does not support Yarn [3].
  - npm uses `package-lock.json` if present.
  - Dev dependencies are skipped unless `NPM_USE_PRODUCTION` is `false`.
  - To use `npm ci`, install the dependencies before the deployment and include `node_modules` in the bundle [3].
- **Build:**
  - Elastic Beanstalk installs dependencies and starts the app.
  - Whether it also runs a `build` script: *Not verified*. A build step, if needed, runs before the upload (for example in AWS CodeBuild).
- **Run:**
  - A `Procfile` sets the start command.
  - Without one, Elastic Beanstalk runs `npm start` from `package.json`.
  - Without either, it looks for `app.js` and then `server.js` [2].
  - The platform sets `PORT` to the port the proxy forwards to [2].
- **Configuration files:**
  - `.ebextensions/*.config` for option settings [2][6].
  - Platform hooks (`.platform/`) and `.ebignore`: *Not verified* in the pages read.

### A5. Environments
- **One application, two environments.** One application can hold several environments. Each environment runs one version, has its own URL and has its own **environment properties** [1][6]. QA and PROD are two environments of the same application, each fed from its own branch.
- **Automatic deployments.** Elastic Beanstalk has no built-in trigger on a Git push. Automation comes from AWS CodePipeline, which has a GitHub source and an Elastic Beanstalk deploy action, or from a CI workflow [15][16][19]. Options are compared in [A11](#a11-automatic-delivery-from-github-options-compared).

### A6. HTTPS and domains
- **Default domain:** each environment gets an Elastic Beanstalk subdomain URL. The exact format is *Not verified*.
- **HTTPS:** on a single-instance environment, HTTPS needs a certificate configured on the instance; a load balancer is the usual place for it. The steps are *Not verified* and out of scope: this practice uses the HTTP URL.

### A7. Limits, risks and open questions
- **Sleep or pause when idle:**
  - It does not sleep; the instance runs and bills every hour.
  - Setting the minimum and maximum instances to 0 pauses an environment [5].
- **Build minutes, bandwidth, credits:**
  - There are no build minutes in Elastic Beanstalk itself.
  - CodePipeline and CodeBuild have their own free allowances; see A11.
- **What could block the demo:**
  - Account limits or no credit.
  - Waiting for the IAM roles to be created.
  - The GitHub connection needing an organization owner's approval.
- **Open questions:**
  - Whether the default health check of a single-instance environment can point to `/health`. The pages read cover health check URLs only for load-balanced environments [7].
  - The exact `eb logs` syntax (*Not verified*).

### A8. Operations
- **Scaling** [5]:
  - A single-instance environment keeps one instance.
  - A load-balanced environment uses EC2 Auto Scaling behind Elastic Load Balancing.
  - The type is changed in **Configuration > Capacity**.
- **Environment variables** [6]:
  - Called **environment properties**.
  - Set in **Configuration > Updates, monitoring, and logging**, or in `.ebextensions` under `aws:elasticbeanstalk:application:environment`.
  - Up to 4,096 bytes in total. Node.js reads them through `process.env`.
- **Health** [7]:
  - Enhanced health reporting is on by default when the console creates the first environment.
  - The agent reports every 10 seconds; basic health reports every five minutes.
  - Enhanced health costs money only if its metrics are published to CloudWatch.
- **Logs** [8]:
  - Tail logs (last 100 lines) and bundle logs (full) are requested from the console or the EB CLI.
  - Their copies in S3 are deleted after 15 minutes.
  - Instance logs can be streamed to CloudWatch Logs with `aws:elasticbeanstalk:cloudwatch:logs` (`StreamLogs`, `DeleteOnTerminate`, `RetentionInDays`).
- **Rollback:** deploy any application version already uploaded to the application [1].
- **Deletion** [9][10]:
  - Terminate each environment.
  - Delete the application and choose to delete its versions from S3.
  - The `elasticbeanstalk-<region>-<account-id>` bucket stays. Its policy prevents deletion, and AWS recommends deleting objects rather than the bucket.

### A9. Advantages and disadvantages
- **Advantages:**
  - It runs a real Node.js server (Express) with `npm start` and `PORT` [2].
  - QA and PROD as separate environments with their own properties [1][6].
  - Health, logs and rollback to a previous version are included [1][7][8].
  - No charge for the service itself [14].
- **Disadvantages:**
  - It bills every hour the instance runs, even with no traffic [14][20].
  - It has no built-in Git trigger, so a pipeline is needed [15].
  - HTTPS takes extra work without a load balancer.
  - It runs `npm install`, not `npm ci` [3].

### A10. Limitations and use cases
- **Limitations:**
  - One Node.js version per platform version [3].
  - Environment properties are limited to 4 KB [6].
  - A single-instance environment has no load balancer, so there is no instance replacement behind one URL [5].
- **Use cases AWS describes** [1][5]:
  - web applications and APIs on a managed platform;
  - background processing with the worker tier.

### A11. Automatic delivery from GitHub: options compared
The environments run in an **AWS Academy Learner Lab** account (course 201435; the account ID is left out of this page and of the screenshots), not in an account of our own. The lab decides which options are possible. Checked on 2026-12-13 in the lab with `aws iam simulate-principal-policy` on the session role `voclabs`, plus the lab README:

| Action | Result in the lab |
|---|---|
| `elasticbeanstalk:CreateEnvironment` | allowed |
| `codepipeline:CreatePipeline` | allowed |
| `codebuild:CreateProject` | **explicit deny** |
| `codeconnections:CreateConnection` | **explicit deny** |
| Create IAM roles, users or identity providers | not allowed (README: "You cannot create roles") |

| Option | Works in the lab? | Credentials | Automatic sync | Decision |
|---|---|---|---|---|
| 1. GitHub Actions with OIDC | **No**: needs an IAM identity provider and a role | None stored | Yes | Not possible |
| 2. CodePipeline with a GitHub connection | **No**: CodeConnections and CodeBuild are denied | None stored | Yes | Not possible |
| 3. GitHub Actions with the lab's temporary keys as environment secrets | Technically yes; keys expire with every 4-hour session | Lab keys stored in GitHub | Yes, while the keys are valid | **Not authorized**: no AWS Academy rule found that allows storing lab credentials in a third-party service |
| 4. Self-hosted GitHub Actions runner on a lab EC2 instance | Yes | Instance profile, nothing stored | Yes | **Not authorized**: GitHub advises against self-hosted runners on public repositories |
| 5. Local sync on the owner's computer (poll `test` and `main`, deploy with AWS CLI) | Yes | Lab keys only in the owner's `~/.aws/credentials` | Yes, while the computer is on and the session is active | Not chosen: it depends on one person's computer being on, and it keeps lab keys on that computer |
| 6. In-environment sync (a timer on each instance polls its branch and deploys through `LabInstanceProfile`) | Yes: first version run against QA from CloudShell on 2026-12-13; on the instances after the promotion | Instance profile, nothing stored | Yes, while the session is active | **Chosen** ([elastic-beanstalk-sync.md](elastic-beanstalk-sync.md), PR #19) |
| 7. Manual deployment (CloudShell script or `eb deploy`) | Yes | Lab session | **No** | Used only for the first test |

**Decision: option 6.** It is the only option that deploys automatically without storing lab credentials anywhere and without depending on a person's computer. Its limits (up to 2 minutes of delay, and it runs only while the lab session runs) are recorded in the sync document.

### A12. How it applies to our Hello World app (first version done, see Part B)
- **Mode.** Express mode: `npm start` runs `server.js`. It serves the page and `/health`, and `/api/info` reports the runtime details. This is the server counterpart of the static deployment on Amplify.
- **Platform and Region.** Node.js 22 on Amazon Linux 2023, Region `us-east-1`. Only this practice's resources live there.
- **Application and environments.** Application `cloud-practice-hello`, two **single-instance** `t3.micro` environments, no load balancer:

  | Environment | Branch | `APP_ENV` | `GIT_BRANCH` | `PLATFORM_NAME` |
  |---|---|---|---|---|
  | `cloud-practice-qa` | `test` | `qa` | `test` | `AWS Elastic Beanstalk` |
  | `cloud-practice-prod` | `main` | `production` | `main` | `AWS Elastic Beanstalk` |

- **Delivery.** Only `test` deploys to QA and only `main` to PROD; `dev`, `feature/*` and pull requests deploy nothing. The mechanism is one of the candidates in A11 (5 or 6), still to be decided and tested.
- **Build.** The deploy step writes `public/build-info.json` with the commit and branch before zipping, because `server.js` serves that file and `/api/info` from it.
- **Verification.**
  - The page and `/api/info` show the version, environment, branch and commit.
  - These are checked against the commit shown in the pipeline execution and the running version in the environment.
  - `/health` answers `ok`.
- **Automatic update test.** Merge a change into `test`. Confirm that only QA changes and that PROD keeps the old version. Then promote to `main`.
- **Clean-up.** See B6.

### A13. References
All read on 2026-12-13.
1. Elastic Beanstalk concepts, https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/concepts.html
2. Using the Node.js platform, https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/create_deploy_nodejs.container.html
3. Node.js dependencies, https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/nodejs-platform-dependencies.html
4. Supported platforms (Node.js), https://docs.aws.amazon.com/elasticbeanstalk/latest/platforms/platforms-supported.html#platforms-supported.nodejs
5. Environment types, https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/using-features-managing-env-types.html
6. Environment properties, https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/environments-cfg-softwaresettings.html
7. Enhanced health reporting, https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/health-enhanced.html
8. Logs, https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/using-features.logging.html
9. Using Amazon S3 with Elastic Beanstalk, https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/AWSHowTo.S3.html
10. Terminating an environment, https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/using-features.terminating.html
11. Service roles, https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/concepts-roles-service.html
12. Instance profiles, https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/concepts-roles-instance.html
13. EB CLI, https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/eb-cli3.html
14. Elastic Beanstalk pricing, https://aws.amazon.com/elasticbeanstalk/pricing/
15. CodePipeline Elastic Beanstalk deploy action, https://docs.aws.amazon.com/codepipeline/latest/userguide/action-reference-Beanstalk.html
16. CodePipeline GitHub connections, https://docs.aws.amazon.com/codepipeline/latest/userguide/connections-github.html
17. CodePipeline pricing, https://aws.amazon.com/codepipeline/pricing/
18. CodeBuild pricing, https://aws.amazon.com/codebuild/pricing/
19. `aws-actions/configure-aws-credentials`, https://github.com/aws-actions/configure-aws-credentials
20. EC2 T3 instances, https://aws.amazon.com/ec2/instance-types/t3/
21. VPC pricing (public IPv4), https://aws.amazon.com/vpc/pricing/
22. EBS pricing, https://aws.amazon.com/ebs/pricing/
23. EC2 On-Demand pricing (data transfer), https://aws.amazon.com/ec2/pricing/on-demand/
24. AWS Free Tier FAQs, https://aws.amazon.com/free/free-tier-faqs/

## Part B · Implementation (needs the shared app)

> First manual test done on 2026-12-13. The automatic sync chosen in A11 is the pull-based sync described in [elastic-beanstalk-sync.md](elastic-beanstalk-sync.md) (separate pull request). It is not active on the instances until that code is reviewed and promoted, so the Auto-deploy column still says no.

### B1. Result
| Environment | Branch | URL | HTTPS | Auto-deploy |
|---|---|---|---|---|
| QA | `test` | http://cloud-practice-qa-2590.us-east-1.elasticbeanstalk.com | No (single instance, no certificate) | Not yet |
| PROD | `main` | http://cloud-practice-prod-2590.us-east-1.elasticbeanstalk.com | No (single instance, no certificate) | Not yet |

Both environments answer only while a Learner Lab session is running: the lab stops the EC2 instances when the session ends. **For the rehearsal and the evaluation,** Julián starts the lab session at least 10 minutes before, so both instances are up and `Green` when the URLs are opened.

**Known deviation: no HTTPS.** The acceptance criterion asks for HTTPS on both URLs; these environments serve HTTP only. Reason: each environment is a single instance with no load balancer, chosen to keep the cost low (a load balancer costs about USD 16 per month per environment), and HTTPS on a single instance needs a certificate and a domain of our own, which this practice does not have. Putting a CloudFront distribution in front of each environment would add HTTPS on a `cloudfront.net` address, but it adds infrastructure and it was not checked whether the lab allows it, so it is not done. The presentation states this deviation and its reason; the HTTPS requirement is met by the other platforms.

### B2. Steps followed
1. **Account checked.** AWS Academy Learner Lab, course 201435, session role `voclabs`, Region `us-east-1`. This account holds nothing of Subastas en Vivo (that project uses another account).
2. **Permissions checked** with `aws iam simulate-principal-policy` (see A11). `LabRole` may create application versions, update environments and write to S3.
3. **Deploy script.** In AWS CloudShell (it uses the lab session, so no keys are copied anywhere), a script:
   1. clones the public repository at the branch to deploy;
   2. runs `node scripts/build-info.js` with `APP_ENV`, `PLATFORM_NAME`, `GIT_BRANCH` and `COMMIT_SHA`, so the page shows the branch and commit;
   3. zips `package.json`, `package-lock.json`, `server.js`, `src/` and `public/`;
   4. uploads the zip to the bucket `elasticbeanstalk-us-east-1-<account>` and creates the application version `<branch>-<sha7>-<UTC time>`;
   5. creates the environment if it does not exist, otherwise updates it to the new version.
4. **Environment settings** (the same for both, except `APP_ENV`):

   | Setting | Value |
   |---|---|
   | Platform | `64bit Amazon Linux 2023 v6.12.7 running Node.js 22` |
   | Type | Single instance (no load balancer, no NAT gateway) |
   | Instance | `t3.micro`, 8 GB gp3, IMDSv1 disabled |
   | Service role | `LabRole` (the lab does not allow creating roles) |
   | Instance profile | `LabInstanceProfile` |
   | Health reporting | Basic |
   | Tags | `project=cloud-practice`, `owner=julian`, `env=<qa or production>` |

5. **First deployment** (manual test): `test` at `5f9e0cf` to `cloud-practice-qa`, `main` at `5f9e0cf` to `cloud-practice-prod`. Both environments went from `Launching` to `Ready / Green` in about 2.5 minutes; the pages answered about 90 seconds after the command.

### B3. Environment variables
| Name | QA | PROD | Secret? |
|---|---|---|---|
| `APP_ENV` | `qa` | `production` | No |
| `PLATFORM_NAME` | `AWS Elastic Beanstalk` | `AWS Elastic Beanstalk` | No |

Set as environment properties of each environment, not in the repository. `GIT_BRANCH` and `COMMIT_SHA` are only used at build time.

### B4. Update test (1.0.0 → 1.0.1)
Times are in Ecuador time (UTC-5) on 2026-12-16. "Seen" is the first check of a monitor that read `/api/info` of the twelve environments in rounds of about 25 seconds.

1. **Bootstrap of the sync (once per environment).** Done after each 1.0.0 promotion with `eb-bootstrap.sh` from AWS CloudShell, as planned in [Bootstrap](elastic-beanstalk-sync.md#bootstrap).
   - QA: deployed at 23:19Z and Ready at 23:20:14Z; `eb-hooks.log` shows `ebsync: installed for branch test` at 23:19:49Z.
   - PROD: deployed at 23:54:52Z and Ready at 23:56:01Z; `ebsync: installed for branch main` at 23:55:35Z.
   - CloudTrail then shows each instance calling `DescribeEnvironments` and the other read calls about every 2 minutes.
2. **1.0.1, with no manual step:**

| Step | Merge | CI finished | Agent deployment (UTC) | Seen on `/api/info` | Time |
|---|---|---|---|---|---|
| 1.0.0 to QA (#25), bootstrap | 18:16:00 | — | manual, `test-b0ad5b0-20261216231907` | 18:20:14 | 4 min 14 s (not comparable) |
| 1.0.0 to PROD (#30), bootstrap | 18:53:15 | — | manual, `main-1afdc62-20261216235453` | 18:55:43 | 2 min 28 s (not comparable) |
| **1.0.1 to QA (#38)** | 20:26:44 | 20:27:09 | `test-0468ccc-20261217012742`, update 01:27:46 → Ready 01:28:07 | 20:27:59 | **1 min 15 s** |
| **1.0.1 to PROD (#39)** | 20:41:28 | 20:42:13 | `main-1be052d-20261217014340`, update 01:43:43 → Ready 01:44:04 | 20:44:11 | **2 min 43 s** |

- **Who deployed.** After 01:20Z CloudTrail has exactly two `CreateApplicationVersion` and two `UpdateEnvironment` calls. Each one was made by the instance of its own environment: QA `i-02fed04f91ce62f69` at 01:27:44–46Z and PROD `i-0c242c6ac10047ae9` at 01:43:42–43Z. So the agents deployed, not a person.
- **Why PROD took longer.** The agent waits for the CI checks of the commit and polls every 2 minutes. On `main` the CI finished at 20:42:13, and the next round of the agent started the deployment at 20:43:43. That matches the expected "CI time + up to 2 minutes + about 1 minute" of the sync design.
- **QA before PROD.** QA showed `1.0.1` from 20:27:59. PROD kept `1.0.0` until the promotion to `main` at 20:41:28.
- Every environment stayed `Green`. No rollback was needed.

### B5. Evidence
Files in `evidence/elastic-beanstalk/`:

| File | Shows |
|---|---|
| `qa-home-20261213.jpg` | QA page: platform, `QA · qa`, branch `test`, version `v0.1.0`, commit `5f9e0cf` |
| `prod-home-20261213.jpg` | PROD page: `PROD · production`, branch `main`, same commit |
| `qa-api-info-20261213.json`, `prod-api-info-20261213.json` | `/api/info` of each environment |
| `console-environments-20261213.png` | Both environments `Green` in the console |
| `lab-usage-20261213.png` | Learner Lab panel: "Used $0 of $50" after creating both platforms |
| `qa-home-1.0.1-20261216.jpg` | QA page at 20:31: `v1.0.1`, commit `0468ccc`, Node.js server running |
| `prod-home-1.0.0-during-qa-1.0.1-20261216.jpg` | PROD page at the same time: still `v1.0.0`, commit `1afdc62` |
| `qa-agent-update-1.0.1-20261216.png` | AWS CLI: both environments `Ready`/`Green`, the `UpdateEnvironment` call by the QA instance (CloudTrail) and the Elastic Beanstalk events of the QA deployment |
| `cloudtrail-agent-calls-1.0.1-20261216.png` | CloudTrail: the only `CreateApplicationVersion` and `UpdateEnvironment` calls after 01:20Z, each made by its own instance |
| `prod-agent-update-and-amplify-main-job-1.0.1-20261216.png` | AWS CLI: PROD on `main-1be052d-…`, the events of the PROD deployment, and the Amplify job of `main` |

The 2026-12-13 page captures were taken without the address bar; the URL of each one is in B1. They are retaken with the address bar the next time the lab session runs (both URLs need it), together with the update test.

### B6. Cost and clean-up
- **Budget.** Lab budget USD 50; this practice may use at most USD 5. The lab panel showed "Used $0 of $50" right after the deployment (the panel updates with a delay).
- **Estimate**, us-east-1 prices from A2, for both environments together:

  | State | Per hour | Per day |
  |---|---|---|
  | Session running (2 × `t3.micro` + 2 public IPv4 + 16 GB gp3) | about USD 0.033 | — |
  | Session stopped (the two public IPv4 addresses and the disks keep billing) | about USD 0.012 | about USD 0.29 |

  Until Wednesday 16/12 with about 10 session hours: about USD 1.20. Left until the course ends (3/03/2027) they would cost more than USD 20, so they **must be terminated after the evaluation**.
- **Clean-up**, in this order: terminate `cloud-practice-qa` and `cloud-practice-prod`; delete the application `cloud-practice-hello` with its versions; delete only the `cloud-practice-hello/` objects in the Elastic Beanstalk bucket.

### B7. Cross-review
Reviewer, date and comments.
