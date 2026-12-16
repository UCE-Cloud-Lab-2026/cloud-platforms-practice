# Supabase (provisional)

| Field | Value |
|---|---|
| Owner | Jhon |
| Cross-reviewer | Steven |
| Research date | 2026-12-16 |
| Status | Research done; nothing created, because the instructor has not confirmed the scope (see [A7](#a7-limits-risks-and-open-questions)) |

> Copy every fact from the official documentation or pricing page and link it with the date you read it.
> Write "Not verified" instead of guessing. Never paste keys, tokens, passwords or card data.

**How to read this page.** Part A comes from the official Supabase pages, read on 2026-12-16. Part B stays empty until the instructor confirms what Supabase must show. Sources are numbered and listed in [A8](#a8-references).

## Part A · Research (no repository needed)

### A1. What it is
- **Service model:** backend as a service (BaaS). Each project is a set of ready-made backend tools around its own PostgreSQL database [3].
- **What it runs:**
  - PostgreSQL, the core of the project, and a REST API generated from its tables (PostgREST) [3];
  - Auth (users and tokens), Storage (files) and Realtime (WebSocket) [3];
  - Edge Functions: TypeScript functions on a Deno-compatible runtime [4].
- **Typical use:** the backend of a web or mobile app whose front end is hosted somewhere else.
- **For our app: it cannot host the Hello World page.**
  - It has no service that runs `npm start`, so `server.js` (Express) does not run on it. The server code it runs is Edge Functions [4].
  - "Edge Functions are designed for APIs and data processing, not serving web pages": a `GET` that returns HTML is rewritten to plain text [5]. With a custom domain HTML is served [6], but a custom domain "isn't intended for hosting frontend apps" and is a paid add-on [7].
- **Difference with the other platforms:** Amplify, Vercel, Netlify and the PaaS options publish *the app*. Supabase gives the app *its data and its users*. They complement each other.

### A2. Plans and prices
| Plan | Price | What it includes | Limits that matter here | Source (link, date) |
|---|---|---|---|---|
| Free | USD 0 | 500 MB of database per project, 50,000 monthly active users, 1 GB of files, 5 GB of egress, 500,000 function invocations | 2 active projects; a project is paused after 1 week of inactivity; no automatic backups; no branching | [1][2], 2026-12-16 |
| Pro | From USD 25 per month | USD 10 of compute credit (one Micro instance), 8 GB of disk per project, daily backups kept 7 days | Each additional project from USD 10 per month | [1], 2026-12-16 |
| Team | From USD 599 per month | SOC2, ISO 27001, SSO for the dashboard | More than the practice needs | [1], 2026-12-16 |
| Branch (Pro and Team) | USD 0.01344 per branch per hour | A separate environment | Not included in Free | [1], 2026-12-16 |

**QA + PROD:**

| Option | Monthly cost |
|---|---|
| Two Free projects | USD 0 |
| Two projects on Pro | USD 35 (own estimate: 25 + 2 × 10 of compute − 10 of credit) |
| One Pro project and one persistent branch for QA | About USD 35 (own estimate: 25 + 0.01344 × 730 hours) |

The Free limit of two projects counts every organization where the person is Owner or Administrator; paused projects do not count [2]. QA and PROD use the whole allowance of one person.

### A3. Requirements to start
- **Account type, credit card, student benefit:**
  - A Supabase account and an organization. Each organization has one plan and its own billing [2].
  - Whether the Free plan asks for a card: *Not verified* (no account was created).
  - Student benefit: *Not verified*.
- **GitHub permissions it asks for:**
  - The integration is authorized from Project Settings → Integrations, and then a repository is chosen [9].
  - The exact permissions, and whether an organization owner must approve them: *Not verified*.
- **Restrictions on private repositories or team members:** none found; the Free plan lists unlimited team members [1].

### A4. How a deployment works
What is deployed is not the app: it is the **database schema**, the configuration and the Edge Functions, all versioned in the `supabase/` folder.

- **Build:** none. There is no `npm run build`.
- **Deploy, two options:**
  1. **GitHub integration**, on any plan: a push to the production branch applies the new migrations and deploys the functions and the Storage buckets declared in the configuration file [8][9].
  2. **GitHub Actions with the Supabase CLI:** `supabase link`, then `supabase db push`. It needs an access token, the database password and the project ID, saved as GitHub Secrets [10].
- **Migrations:** SQL files in `supabase/migrations/`. Only the ones not applied yet run [9]. This is what keeps the schema of QA and PROD equal.
- **Configuration file:** `supabase/config.toml` [9]. Only Supabase reads it, so it does not affect the other platforms ([rules](../platform-isolation.md)).

### A5. Environments
| Option | QA (`test`) | PROD (`main`) | Plan | Our choice |
|---|---|---|---|---|
| **Two projects** | Project `qa` | Project `prod` | Free | **Planned.** It is the set-up of the official guide for staging and production [10] |
| Persistent branch | Branch of the PROD project, recommended by Supabase for staging or QA [8] | Base project | Pro | Not chosen: branching is not in Free [1] |

- *Planned, if the scope is confirmed:* each project connected to this repository, with `test` as the production branch of `qa` and `main` as the one of `prod`. Whether two projects can use the same repository: *Not verified*. The alternative is option 2 of A4.
- The two projects have different databases, URLs and keys, so a test in QA cannot change PROD data.

### A6. HTTPS and domains
- Each project has its own API address, `<project-ref>.supabase.co` [7], used over HTTPS. It answers with data, not with a web page.
- **Custom domain:** USD 10 per month, only for projects on a paid plan [1][7]. Not needed here.

### A7. Limits, risks and open questions
- **Sleep or pause when idle:** yes, on Free. Supabase pauses a project with low activity over 7 days, after a warning e-mail. It can be restored from the dashboard for up to 1 year [11]. Paid projects are never paused.
- **Build minutes, bandwidth, credits:** no build minutes; 5 GB of egress per month on Free [1]. An Edge Function has 256 MB of memory and 2 s of CPU time [6].
- **Keys (the main security risk):**
  - The *publishable* key is public: it only reaches what Row Level Security (RLS) allows [12].
  - The *secret* key skips RLS, so it never goes in the browser or in this repository [12].
  - The older `anon` and `service_role` keys are being deprecated in early 2027, so a new project uses the new ones [12].
- **What could block the demo:** the missing confirmation of the scope, and a free project paused for inactivity on the day of the evaluation.
- **Questions for the instructor:**
  1. Supabase does not host web pages. Must it be deployed, or is this comparison enough?
  2. If it must be shown, is a small table with a version row in QA and PROD, read through the REST API, a valid demonstration?

No answer by 2026-12-16, so the implementation is marked as **Blocked: scope not confirmed**.

### A8. References
All read on 2026-12-16.

1. Pricing: https://supabase.com/pricing
2. About billing: https://supabase.com/docs/guides/platform/billing-on-supabase
3. Architecture: https://supabase.com/docs/guides/getting-started/architecture
4. Edge Functions: https://supabase.com/docs/guides/functions
5. Edge Functions, routing: https://supabase.com/docs/guides/functions/http-methods
6. Edge Functions limits: https://supabase.com/docs/guides/functions/limits
7. Custom domains: https://supabase.com/docs/guides/platform/custom-domains
8. Branching: https://supabase.com/docs/guides/deployment/branching
9. GitHub integration: https://supabase.com/docs/guides/deployment/branching/github-integration
10. Managing environments: https://supabase.com/docs/guides/deployment/managing-environments
11. Project pausing: https://supabase.com/docs/guides/platform/free-project-pausing
12. API keys: https://supabase.com/docs/guides/api/api-keys

## Part B · Implementation (blocked: scope not confirmed)

Nothing was created: no account, no project, no keys and no cost. The sections below are filled in only if the instructor confirms what Supabase must show.

### B1. Result
| Environment | Project | API URL | Connected branch |
|---|---|---|---|
| QA | Not created | | `test` |
| PROD | Not created | | `main` |

### B2. Planned steps
1. Create the projects `qa` and `prod` on the Free plan.
2. `supabase init`, and one migration with a small table that holds the version, with RLS on and read-only access.
3. Connect each project to its branch (A4, option 1 or 2).
4. Change the version with a new migration. QA must change after the promotion to `test`, and PROD only after the promotion to `main`.

### B3. Environment variables
| Name | QA | PROD | Secret? |
|---|---|---|---|
| `SUPABASE_PROJECT_ID` | Own value | Own value | No |
| `SUPABASE_DB_PASSWORD` | Own value | Own value | **Yes**, only in GitHub Secrets |
| `SUPABASE_ACCESS_TOKEN` | Same token | Same token | **Yes**, only in GitHub Secrets |

Needed only with option 2 of A4.

### B4. Update test (1.0.0 → 1.0.1)
Not applicable: Supabase does not host the Hello World page.

### B5. Evidence
None: nothing was created.

### B6. Cost and clean-up
- Cost during the practice: USD 0.
- Resources to delete after the evaluation: none. If the projects are created, delete both from the dashboard.

### B7. Cross-review
Reviewer, date and comments.
