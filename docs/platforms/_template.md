# <Platform name>

| Field | Value |
|---|---|
| Owner | <name> |
| Cross-reviewer | <name> |
| Research date | YYYY-MM-DD |
| Status | Research / Implementation / Done / Blocked |

> Copy every fact from the official documentation or pricing page and link it with the date you read it.
> Write "Not verified" instead of guessing. Never paste keys, tokens, passwords or card data.

## Part A · Research (no repository needed)

### A1. What it is
Service model (static hosting, PaaS, BaaS, IaaS), what it runs and what it is usually used for.

### A2. Plans and prices
| Plan | Price | What it includes | Limits that matter here | Source (link, date) |
|---|---|---|---|---|
| | | | | |

### A3. Requirements to start
- Account type, credit card, student benefit:
- GitHub permissions it asks for (personal account, organization, admin):
- Restrictions on private repositories or team members:

### A4. How a deployment works
- Build: command, runtime, detected framework or buildpack:
- Run: static files or Node.js server (`npm start`, `PORT`):
- Configuration file, if any (`amplify.yml`, `netlify.toml`, `vercel.json`, `Procfile`, `.do/app.yaml`, `railway.json`, workflow):

### A5. Environments
How QA (`test` branch) and PROD (`main` branch) are separated: branches, environments, pipelines, projects.

### A6. HTTPS and domains
Default domain, automatic certificate or not, custom domain.

### A7. Limits, risks and open questions
- Sleep or pause when idle:
- Build minutes, bandwidth, credits:
- What could block the demo:
- Questions for the team or the instructor:

## Part B · Implementation (needs the shared app)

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
