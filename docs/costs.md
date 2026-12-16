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
| DigitalOcean App Platform | | | | | | |
| Railway | | | | | | |
| Vercel | | | | | | |
| Netlify | | | | | | |
| Heroku | | | | | | |
| Supabase | | | | | | |
| WordPress | | | | | | |
| **Total** | | | | | | |

## Clean-up after the evaluation

| Platform | Resource | Owner | Deleted on | Checked by |
|---|---|---|---|---|
| | | | | |
