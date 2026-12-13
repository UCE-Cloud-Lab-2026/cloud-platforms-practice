# AWS Elastic Beanstalk

| Field | Value |
|---|---|
| Owner | Julián |
| Cross-reviewer | Joel |
| Research date | 2026-12-13 |
| Status | Research |

> Copy every fact from the official documentation or pricing page and link it with the date you read it.
> Write "Not verified" instead of guessing. Never paste keys, tokens, passwords or card data.

**How to read this page.**
- Part A is theory taken from the official AWS documentation and pricing pages, read on 2026-12-13.
- Part B holds the practical evidence. It is empty because nothing has been deployed yet.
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
| Criterion | 1. GitHub Actions with OIDC | 2. AWS CodePipeline with a GitHub connection (*selected*) | 3. EB CLI `eb deploy` |
|---|---|---|---|
| Cost | About USD 0 in AWS (S3 versions) | V2: USD 0.002 per action-execution minute, 100 free minutes per month. Optional CodeBuild `general1.small`: USD 0.005 per minute, 100 free minutes per month [17][18] | USD 0 |
| Complexity | Medium to high: OIDC identity provider, IAM role, trust policy with the immutable subject (`repo:<org>@<org-id>/<repo>@<repo-id>:ref:refs/heads/<branch>`), workflow [19] | Medium: console wizard; one pipeline per branch; GitHub App connection [16] | Low |
| Time to set up | About 2 h | About 1–1.5 h | About 30 min |
| Security | No long-lived keys | No keys in GitHub; access through the GitHub App [16] | Needs local AWS credentials |
| Permissions needed | Create an IAM identity provider and a role | Install the AWS connector GitHub App on the organization; service roles created by the console | An IAM user or session with deploy rights |
| Automatic sync | Yes, on push | Yes, on push to the pipeline's branch [16] | **No** (manual) |
| Easy to show the instructor | Workflow run in GitHub | Pipeline view in AWS: commit, then build, then deploy | Terminal only |
| Easy to delete | Role and identity provider | Pipelines, connection, CodeBuild project, roles, artifact bucket | Nothing extra |
| Depends on GitHub Actions | **Yes** | No | No |

**Selected: option 2, AWS CodePipeline with a GitHub connection.**
- **Automatic sync.** It meets the instructor's requirement of automatic sync with GitHub branches and environments.
- **Independent of GitHub Actions.** It does not depend on GitHub Actions, which does not start runs on push or pull request in this repository today.
- **No long-lived credentials.** It needs no IAM user and no long-lived keys.
- **Easy to demonstrate.** The pipeline view shows the commit that started each deployment.
- **Costs about nothing.** Its cost fits inside the free allowances for a few runs.

Option 3 alone does not meet the requirement. Option 1 stays as the alternative if GitHub Actions starts working.

### A12. How it applies to our Hello World app (*Planned*, not done)
- **Mode.** Express mode: `npm start` runs `server.js`. It serves the page and `/health`, and `/api/info` reports the runtime details. This is the server counterpart of the static deployment on Amplify.
- **Platform and Region.** Node.js 22 on Amazon Linux 2023, Region `us-east-1`. Only this practice's resources live there.
- **Application and environments.** Application `cloud-practice-hello`, two **single-instance** `t3.micro` environments, no load balancer:

  | Environment | Branch | `APP_ENV` | `GIT_BRANCH` | `PLATFORM_NAME` |
  |---|---|---|---|---|
  | `cloud-practice-qa` | `test` | `qa` | `test` | `AWS Elastic Beanstalk` |
  | `cloud-practice-prod` | `main` | `production` | `main` | `AWS Elastic Beanstalk` |

- **Pipelines.** Two pipelines, one per branch, so a push to `dev` or `feature/*` deploys nothing:
  - `cloud-practice-eb-qa`: Source (GitHub connection, branch `test`), then Build, then Deploy (Elastic Beanstalk, `cloud-practice-qa`).
  - `cloud-practice-eb-prod`: the same with branch `main` and `cloud-practice-prod`.
- **Build stage.** Optional and recommended: CodeBuild runs `npm ci`, `npm test` and `npm run build`, with `COMMIT_SHA` taken from the CodeBuild source version variable (*Not verified*). The page then shows the commit, because `server.js` serves the `build-info.json` written by the build.
- **Verification.**
  - The page and `/api/info` show the version, environment, branch and commit.
  - These are checked against the commit shown in the pipeline execution and the running version in the environment.
  - `/health` answers `ok`.
- **Automatic update test.** Merge a change into `test`. Confirm that only the QA pipeline runs and that PROD keeps the old version. Then promote to `main`.
- **Clean-up.** Delete in this order:
  1. The pipelines.
  2. The CodeBuild project.
  3. The environments, then the application with its versions.
  4. Only this practice's objects in the S3 buckets.
  5. The GitHub connection.
  6. The roles created for this practice.
  7. Its CloudWatch log groups.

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

> Pending. Nothing has been deployed yet. Fill in this part only with real results and evidence.

### B1. Result
| Environment | Branch | URL | HTTPS | Auto-deploy |
|---|---|---|---|---|
| QA | `test` | | | |
| PROD | `main` | | | |

### B2. Steps followed
1.
2.

### B3. Environment variables
| Name | QA | PROD | Secret? |
|---|---|---|---|
| `APP_ENV` | `qa` | `production` | No |
| `PLATFORM_NAME` | | | No |

### B4. Update test (1.0.0 → 1.0.1)
What changed, how long the new version took to appear in QA and in PROD, and the evidence file names.

### B5. Evidence
Files in `evidence/<platform>/` (see `evidence/README.md`).

### B6. Cost and clean-up
- Cost during the practice:
- Resources to delete or stop after the evaluation, and how:

### B7. Cross-review
Reviewer, date and comments.
