# Cost analysis

Rules:
- Prices in USD, from the official pricing page, with the link and the date it was read.
- "Practice cost" is what this activity really spent (normally 0 within free plans or credits).
- "Monthly cost" is what QA + PROD would cost if they stayed on for a month.
- Mark every resource that keeps charging until it is deleted.

| Platform | Plan used | Card on file? | Practice cost | Monthly cost QA + PROD | Keeps charging until deleted? | Source (link, date) |
|---|---|---|---|---|---|---|
| AWS Amplify Hosting | Pay per use (Amplify Hosting console in the AWS Academy Learner Lab) | No (lab credits) | Under USD 0.10 (estimate; the lab panel showed USD 0 used on 2026-12-13) | Under USD 0.10 (a site of a few hundred KB, a few one-minute builds at USD 0.01 per minute, almost no traffic) | Yes: builds and storage until the app is deleted | [Amplify Hosting pricing](https://aws.amazon.com/amplify/amplifyhosting/), 2026-12-13 |
| AWS Elastic Beanstalk | No charge for the service; pay for the resources it creates (AWS Academy Learner Lab) | No (lab credits) | About USD 1.20 until 2026-12-16 (estimate; the lab panel showed USD 0 used on 2026-12-13) | About USD 24 with the session always on (2 × `t3.micro`, 2 public IPv4, 16 GB gp3); about USD 9 with the session stopped (IPv4 and disks keep billing) | **Yes**: the public IPv4 addresses and the disks bill even with the session stopped, until the environments are terminated | [EC2 On-Demand](https://aws.amazon.com/ec2/pricing/on-demand/), [VPC public IPv4](https://aws.amazon.com/vpc/pricing/), [EBS](https://aws.amazon.com/ebs/pricing/), 2026-12-13 |
| DigitalOcean App Platform | Shared container USD 5.00/month, 1 per app | Yes (Joel's own account) | About USD 0.33 per day; may be covered by the USD 5 sign-up credit (not verified) | USD 10.00 | Yes, until each app is destroyed | [pricing](https://docs.digitalocean.com/products/app-platform/details/pricing/), 2026-12-14 |
| Railway | Trial (USD 5 credit, 30 days) | No | USD 0 | Not verified | Yes, until the project is deleted (or the trial ends) | [Pricing](https://railway.com/pricing), [Free trial](https://docs.railway.com/reference/pricing/free-trial), 2026-12-14 |
| Vercel | Hobby | No | USD 0 | USD 0 within the Hobby limits | No | [Vercel pricing](https://vercel.com/pricing), 2026-12-15 |
| Netlify | Free (credit-based, 300 credits per month) | No | USD 0 | USD 0 within 300 credits | No | [Netlify pricing](https://www.netlify.com/pricing/), 2026-12-15 |
| Heroku | None yet; planned: Basic, one dyno per environment | Required; none entered yet | USD 0 (nothing created) | USD 14 (2 × USD 7); USD 5 with Eco, which sleeps | Yes, until both apps are deleted or scaled to zero | [Pricing](https://www.heroku.com/pricing/), [Usage and billing](https://devcenter.heroku.com/articles/usage-and-billing), 2026-12-15 |
| Supabase | Free, two projects | No | USD 0 | USD 0 with two Free projects; about USD 35 on Pro (25 + 2 × 10 of compute − 10 of credit) | No on Free; on Pro, until the projects are deleted and the plan is cancelled | [Pricing](https://supabase.com/pricing), [Billing](https://supabase.com/docs/guides/platform/billing-on-supabase), 2026-12-16 |
| WordPress | Railway Trial (USD 5 credit, 30 days), shared with the Railway row | No | USD 0 | Not verified (one environment) | Yes, two services and two volumes until the project is deleted | [Pricing](https://railway.com/pricing), 2026-12-15 |
| **Total** | | | About USD 2.63: USD 2.30 measured in the AWS lab panel on 2026-12-16 at 19:00 (Amplify, Elastic Beanstalk, its S3 bucket and CloudShell) plus USD 0.33 for one day of DigitalOcean; the rest 0. The Amplify and Elastic Beanstalk rows are estimates | About USD 34 for the platforms deployed with a known price: Elastic Beanstalk 24, DigitalOcean 10, Amplify under 0.10, Vercel, Netlify and Supabase 0. The Elastic Beanstalk and Netlify rows arrive with #17 and #28. Railway and WordPress are not verified; Heroku would add 14 | | |

## Clean-up after the evaluation

Delete the resources that charge by the hour first: Elastic Beanstalk and DigitalOcean. The steps are in section B6 of each page.

| Platform | Resource | Owner | Deleted on | Checked by |
|---|---|---|---|---|
| AWS Amplify Hosting | App `cloud-practice-hello` | Julián | Pending | |
| AWS Elastic Beanstalk | Environments `cloud-practice-qa` and `cloud-practice-prod`, then the application and its versions | Julián | Pending | |
| DigitalOcean App Platform | Apps `cloud-practice-qa` and `cloud-practice-prod` | Joel | Pending | |
| Railway | Project with the environments `qa` and `production` | Joel | Pending | |
| WordPress | Railway project `WORDPRESS`: two services and two volumes | Joel | Pending | |
| Vercel | Project `cloud-platforms-practice` | Steven | Pending | |
| Netlify | Project `cloud-platforms-practice` | Steven | Pending | |
| Heroku | Nothing created on Heroku; two local images | Jhon | Not applicable | |
| Supabase | Projects `cloud-practice-qa` and `cloud-practice-prod` | Jhon | Pending | |
