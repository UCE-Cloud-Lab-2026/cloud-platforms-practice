# Platform comparison

Same criteria for every platform. The data comes from the page of each platform in [`docs/platforms/`](platforms/), where every price and limit has its official link and the date it was read. An empty cell needs a reason ("not applicable", "not verified").

State on 2026-12-16 after the promotion of version `1.0.0` to `test` (QA) and `main` (PROD). Six platforms run the app in QA and PROD. Supabase runs a small database demo in QA and PROD, because it cannot host the page. Heroku was researched and tested on a computer with its official builder, but not deployed.

## How to read it

There are two ways to publish the same app, and that explains most of the differences:
- **Static:** the platform runs `npm run build` and publishes the files of `public/` from a CDN. There is no server of ours.
- **Node.js server:** the platform keeps `npm start` running, so `/health` and `/api/info` answer.

## General

| Platform | Service model | What it runs here | Free option or credits | Card required | Best fit for |
|---|---|---|---|---|---|
| [AWS Amplify Hosting](platforms/amplify.md) | Managed hosting for web front ends | Static files | AWS Academy lab credits; the Basic plan (USD 0) does not apply to the lab console | No in the lab; not verified for an own account | Front ends of teams that already use AWS |
| [AWS Elastic Beanstalk](platforms/elastic-beanstalk.md) | PaaS on EC2 instances of your own account | Node.js server | AWS Academy lab credits | No in the lab; not verified for an own account | Back ends that need control of the server and other AWS services |
| [DigitalOcean App Platform](platforms/digitalocean.md) | PaaS | Node.js server | Free only for static sites; the account has a USD 5 sign-up credit | Yes, a payment method | Small APIs with a fixed monthly price |
| [Railway](platforms/railway.md) | PaaS | Node.js server | Trial: USD 5 of credit for 30 days | No for the trial | Prototypes with a server and a database |
| [Vercel](platforms/vercel.md) | Front-end cloud with serverless functions | Static files | Hobby, USD 0, only personal and non-commercial use | No | Front ends, with a preview of every branch |
| [Netlify](platforms/netlify.md) | Hosting for static sites with serverless functions | Static files | Free, 300 credits a month | No | Static sites and landing pages |
| [Heroku](platforms/heroku.md) (local test) | PaaS | Node.js server, only on a computer | None; student credit of USD 13 a month | Yes, even for the student credit | Server apps of teams that accept a fixed price for simplicity |
| [Supabase](platforms/supabase.md) | BaaS (backend as a service) | A version table read through its REST API; it cannot host the page | Free, two active projects | No | Database, users and API of an app hosted elsewhere |

## Environments and delivery

| Platform | GitHub integration | How QA and PROD are separated | Automatic HTTPS | Sleeps or pauses when idle |
|---|---|---|---|---|
| Amplify | Native (GitHub App) | One app, one connected branch per environment | Yes | No |
| Elastic Beanstalk | None built in; each instance checks its branch every 2 minutes | Two environments of one application | **No**: a single instance without a certificate | No, but the lab stops the instances when its session ends |
| DigitalOcean | Native (GitHub App) | Two apps | Yes | No; it is optional and off |
| Railway | Native (GitHub App), after CI passes | One project, two environments | Yes | No during the trial; yes on the Free plan, after 5–10 minutes |
| Vercel | Native (GitHub App) | Production branch `main`; QA is the preview of `test` | Yes | No |
| Netlify | Native (GitHub App) | Production branch `main`; QA is the branch deploy of `test` | Yes | No |
| Heroku (not deployed) | Native (OAuth); needs admin access to the repository | Planned: two apps in one pipeline | Yes | Eco after 30 minutes; Basic no |
| Supabase | Native, for migrations and functions; not connected in the demo | Two projects, each with its own database | Yes, for its API | Free: paused after 1 week of low activity |

## Measured time and cost

Version `1.0.0`, measured by Julián on 2026-12-16 (Ecuador time). `test` was merged at 18:16:00 ([#25](https://github.com/UCE-Cloud-Lab-2026/cloud-platforms-practice/pull/25)) and `main` at 18:53:15 ([#30](https://github.com/UCE-Cloud-Lab-2026/cloud-platforms-practice/pull/30)). Each time is the first check that saw the new version. The monitor waits 15 seconds between rounds, but a round of 12 requests took about 27 seconds, so each time can be up to about 30 seconds high.

| Platform | QA: seen at | QA: time | PROD: seen at | PROD: time | Monthly cost of QA + PROD |
|---|---|---|---|---|---|
| Vercel | 18:16:30 | 30 s | 18:53:35 | 20 s | USD 0 within the Hobby limits |
| Netlify | 18:16:30 | 30 s | 18:53:35 | 20 s | USD 0 within 300 credits |
| Railway | 18:16:58 | 58 s (it waits for CI) | 18:54:32 | 1 min 17 s | Not verified: it depends on the real use |
| Amplify | 18:17:26 | 1 min 26 s | 18:54:32 | 1 min 17 s | Under USD 0.10 |
| DigitalOcean | 18:17:26 | 1 min 26 s | 18:54:32 | 1 min 17 s | USD 10 |
| Elastic Beanstalk | 18:20:14 | 4 min 14 s, **not comparable** | 18:55:43 | 2 min 28 s, **not comparable** | About USD 24 with the lab session always on; about USD 9 with it stopped |
| Heroku | Not deployed | Not applicable | Not deployed | Not applicable | USD 14 with Basic; USD 5 with Eco, which sleeps |
| Supabase | No Git trigger | Not comparable: the SQL was run by hand | No Git trigger | Not comparable | USD 0 with two Free projects; about USD 35 on Pro |

- The Elastic Beanstalk times include the one-time manual installation of the sync on each instance.
- After the promotion to `test`, every PROD stayed on `0.1.0`. This is the expected result: PROD changes only after the promotion to `main`.
- At 18:59 the six platforms showed `1.0.0` in QA (`b0ad5b0`) and in PROD (`1afdc62`).

Version `1.0.1`, measured the same night from another computer. `test` was merged at 20:26:44 ([#38](https://github.com/UCE-Cloud-Lab-2026/cloud-platforms-practice/pull/38)) and `main` at 20:41:28 ([#39](https://github.com/UCE-Cloud-Lab-2026/cloud-platforms-practice/pull/39)). The monitor asked every 10 seconds in QA and every 20 seconds in PROD.

| Platform | QA: seen at | QA: time | PROD: seen at | PROD: time |
|---|---|---|---|---|
| Vercel | 20:27:00 | 16 s | 20:41:36 (*) | 8 s (*) |
| Netlify | 20:27:00 | 16 s | 20:41:47 | 19 s |
| Railway | 20:27:30 | 46 s | 20:42:47 | 1 min 19 s |
| DigitalOcean | 20:28:10 | 1 min 26 s | 20:42:47 | 1 min 19 s |
| Amplify | 20:28:10 | 1 min 26 s | 20:43:07 | 1 min 39 s |
| Elastic Beanstalk | 20:28:00 | 1 min 16 s | 20:44:07 | 2 min 39 s |

- (*) Time of the deployment status in GitHub. Vercel blocked the requests of the monitor for a few minutes, so this value is not measured in the same way.
- Nothing was installed by hand this time, so Elastic Beanstalk can be compared. It was the slowest in PROD because each instance waits for CI and checks its branch every 2 minutes.
- QA was on `1.0.1` (`0468ccc`) while the six PRODs stayed on `1.0.0`, until the promotion to `main` (`1be052d`).
- Each platform has one measurement for each version and environment, so the tables show the order of magnitude, not an average. Section B4 of each page has the details of its owner; a few seconds of difference come from how often each monitor asked.

Sources and dates of the costs: [costs.md](costs.md).

## Ease of set-up

From 1 (hard) to 5 (easy). It is an opinion of the team, based on the steps written by each owner.

| Platform | Score | Reason |
|---|---|---|
| Railway | 5 | It detected Node.js, the start command, the branch and the commit; only `APP_ENV` was added |
| Netlify | 4 | Two build settings; branch deploys had to be turned on and the site made public |
| Vercel | 4 | It took the app for Express, so the preset was changed to *Other*; the login on the QA URL was turned off |
| Amplify | 4 | Simple in the console; the first build did not show the commit and was repeated |
| DigitalOcean | 3 | The default size costs USD 24 a month and must be changed; the branch, the commit and the health check are set by hand |
| Elastic Beanstalk | 2 | No Git trigger and no HTTPS; the lab denies the usual pipelines, so the team wrote its own sync |
| Heroku | Not scored | Not deployed. In the local test its builder needed no configuration file |
| Supabase | Not scored | It has another purpose. The table and its API were ready in minutes, with no card, but the access rules must be written in SQL |

## WordPress (additional activity)

| Criterion | Value |
|---|---|
| Where it runs | Railway: https://wordpress-production-bd72c415.up.railway.app |
| Components (server, database, storage) | Official `wordpress` image (Apache and PHP), MySQL, and one volume for each |
| HTTPS | Yes, automatic; `http://` redirects to `https://` |
| Persistence | The test post survived a redeploy of WordPress and a restart of MySQL |
| Monthly cost | Not verified. During the practice, USD 0 from the trial credit |
| How it was deleted after the evaluation | Pending: Project Settings → Danger → Delete project |

Details: [wordpress.md](platforms/wordpress.md).

## Conclusions

- **Easiest for a static site:** Netlify. It published `public/` with two settings, at USD 0 and in about 30 seconds. Vercel gives the same time and price, but its free plan is only for personal and non-commercial use.
- **Easiest for a Node.js server:** Railway. It needed one variable, no card and no configuration file, and it waits for CI before it deploys.
- **Cheapest for two environments:**
  - Static: Vercel and Netlify, USD 0.
  - Server, always on, with a known price: DigitalOcean, USD 10. Heroku Eco costs USD 5 but it sleeps. Railway could cost less, but its monthly cost was not verified.
- **What we would choose for the Live Auctions project, and why:** AWS, with Elastic Beanstalk for a server that the team does not configure by itself.
  - Live Auctions needs a server that is always on, with WebSocket connections for the bids, and a PostgreSQL database. The static platforms do not cover that by themselves.
  - The project already runs on AWS (EC2, plus Elastic Beanstalk for the API), in an account where we control the network and the permissions.
  - The price of that control is more work: HTTPS and the delivery pipeline are ours to build. For a small project without those needs, we would choose Railway.
- **Supabase does not compete with them.** It gives an app its data and its API, so it would be used together with one of the other platforms.
- **What the practice shows:** the code was the same on the six platforms that host the page. What changed was who manages the server, how the branch becomes an environment, and what it costs to keep it on.
