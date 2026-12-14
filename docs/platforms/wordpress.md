# WordPress (additional activity)

| Field | Value |
|---|---|
| Owner | Joel |
| Cross-reviewer | Julián |
| Research date | 2026-12-14 |
| Status | Research done, waiting for the instructor's answer on where it runs |

One environment only: QA and PROD are not required for this activity.

Sources are numbered and listed in [References](#references). All were read on 2026-12-14.

## Research

### Where it runs
| Option | How it works | Persistence after a restart | Effort | Cost |
|---|---|---|---|---|
| **Amazon Lightsail, WordPress blueprint** (recommended) | One virtual server with WordPress and its database already installed | The database and the uploads live on the instance disk | Low: create the instance, open the site, change the password | USD 5 per month for the cheapest Linux bundle, billed per hour [1][3] |
| AWS Elastic Beanstalk (official tutorial) | PHP environment plus an RDS MySQL database and an EFS file system for the uploads | The database (RDS) and the uploads (EFS) live outside the instances | High: about twelve sections, default VPC, security groups, salts, at least two instances [5] | Several paid resources; RDS is not deleted with the environment [5] |

- **Blueprint choice.** The WordPress blueprint packaged by Bitnami "was deprecated on November 19, 2026", and new instances cannot be created with it [4]. AWS recommends the WordPress blueprint with **Lightsail** as the blueprint provider [2][4].
- **Restart vs. stop and start.** A Lightsail instance keeps its disk, so the post must still be there after a reboot. The default public IP "changes if you stop and start your instance"; a static IP keeps it [2]. A static IP is free while it is attached, and costs USD 0.005 per hour if it stays unattached for more than one hour [3].
- **Persistence after a reboot** is the point of the test and is checked in the implementation; the official pages read today do not state it directly (*Not verified*).
- **AWS Academy Learner Lab.** Whether Lightsail is available in the lab account: *Not verified*. Ask the instructor together with the question below.

### Components and cost
| Component | Lightsail option | Price | Keeps charging until deleted? |
|---|---|---|---|
| Instance (server + database on the same disk) | Cheapest Linux bundle: 0.5 GB RAM, 2 vCPUs, 20 GB SSD, 1 TB transfer | USD 5 per month, hourly; charged while running **or stopped** [1][3] | Yes |
| Static IP (optional) | Keeps the same address after stop and start | Free while attached; USD 0.005 per hour unattached [3] | Yes, if left unattached |
| Snapshots (optional) | Backup of the disk | USD 0.05 per GB per month [1] | Yes |

Practice cost expected: about USD 0.17 per day for the instance. It is deleted right after the evaluation.

### HTTPS options
- The Lightsail setup and Let's Encrypt both need **a registered domain** [2][4]. Without a domain the site is served over HTTP at the instance IP.
- The acceptance criteria ask for a public URL, not for HTTPS, so HTTP on the public IP is enough unless the instructor asks otherwise.

### Initial administrator password
- The default password is stored on the instance. In the WordPress panel of the instance page choose **Retrieve default password** and **Launch CloudShell** to read it; the user name is `user` [2].
- It is changed right away in the WordPress dashboard (Users → Profile), and it never appears in a screenshot, a ticket or this repository.

### Question for the instructor
Does WordPress have to run on a specific service (for example Elastic Beanstalk or the Learner Lab), or is a Lightsail WordPress instance acceptable?

## Implementation
- Public URL:
- Test post created on:
- The post is still there after a restart (evidence):
- Initial administrator password changed and kept out of every screenshot: yes / no

## Cost and clean-up
- Cost during the practice:
- Resources that keep charging until deleted (instance, database, static IP, snapshots):
- Deleted on, and checked by:

## References
1. Lightsail pricing: https://aws.amazon.com/lightsail/pricing/
2. Quick start, WordPress on Lightsail: https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-quick-start-guide-wordpress.html
3. Lightsail FAQ (billing, stopped instances, static IP): https://aws.amazon.com/lightsail/faq/
4. Let's Encrypt certificates for WordPress on Lightsail (Bitnami deprecation): https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-using-lets-encrypt-certificates-with-wordpress.html
5. Elastic Beanstalk, high-availability WordPress tutorial: https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/php-hawordpress-tutorial.html
