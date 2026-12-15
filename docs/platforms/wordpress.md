# WordPress (additional activity)

| Field | Value |
|---|---|
| Owner | Joel |
| Cross-reviewer | Julián |
| Research date | 2026-12-14 (Railway option added on 2026-12-15) |
| Status | Running on Railway since 2026-12-15; post kept after a redeploy and a database restart |

One environment only: QA and PROD are not required for this activity.

Sources are numbered and listed in [References](#references). Sources 1–5 were read on 2026-12-14 and sources 6–10 on 2026-12-15.

## Research

### Where it runs
| Option | How it works | Persistence after a restart | Effort | Cost |
|---|---|---|---|---|
| **Amazon Lightsail, WordPress blueprint** (recommended if AWS is required) | One virtual server with WordPress and its database already installed | The database and the uploads live on the instance disk | Low: create the instance, open the site, change the password | USD 5 per month for the cheapest Linux bundle, billed per hour [1][3] |
| **Railway**, official `wordpress` image + Railway MySQL (chosen) | Two services in one project, each with its own volume, linked over the private network | The database lives on the MySQL volume; WordPress and the uploads live on a volume at `/var/www/html` [6][8] | Low: one database, one Docker image, four variables, one volume | USD 0 within the Trial credit (USD 5, 30 days, no card) [7] |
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
Does WordPress have to run on a specific service (for example Elastic Beanstalk or the Learner Lab), or is a Lightsail WordPress instance acceptable? No answer by 2026-12-15.

### Decision
The team's AWS lab credits were almost used up, and Lightsail would charge a card or the lab. The acceptance criteria ask for a public URL and a post that survives a restart, not for a given provider. Railway meets both at no cost, with the account already used for the Hello World app. If the instructor asks for AWS, the Lightsail steps above still apply.

Railway limits that matter here [6][7]:
- One volume per service, 0.5 GB on the Trial. Replicas cannot be used with a volume, so WordPress runs as one replica.
- A redeploy of a service with a volume has a short downtime.

## Implementation
- Public URL: https://wordpress-production-bd72c415.up.railway.app (HTTP answers 301 to HTTPS). Region EU West.
- Versions: WordPress 7.2, Apache 2.4.71, PHP 8.3.37, MySQL 9.7.4.
- Test post created on: 2026-12-15, 20:20 UTC ([post](https://wordpress-production-bd72c415.up.railway.app/2026/12/15/persistence-test-gpw-184/), id 6).
- The post is still there after a restart: yes, checked after both restarts below (screenshots in [Evidence](#evidence)).
- Initial administrator password changed and kept out of every screenshot: yes. The administrator user is not `admin`, and search engines are asked not to index the site.

### Steps
1. New Railway project `WORDPRESS` → **Database → MySQL**. The service is named `MySQL`, because references use the service name.
2. **Add → Docker Image** `wordpress` (official image [8]), service `wordpress`.
3. Variables, as references, so no password is copied by hand [9]:

   | Variable | Value |
   |---|---|
   | `WORDPRESS_DB_HOST` | `${{MySQL.MYSQLHOST}}:${{MySQL.MYSQLPORT}}` |
   | `WORDPRESS_DB_USER` | `${{MySQL.MYSQLUSER}}` |
   | `WORDPRESS_DB_PASSWORD` | `${{MySQL.MYSQLPASSWORD}}` |
   | `WORDPRESS_DB_NAME` | `${{MySQL.MYSQLDATABASE}}` |

4. Volume on `wordpress`, mount path `/var/www/html`.
5. Custom start command (Settings → Deploy):
   ```
   /bin/sh -c "rm -f /etc/apache2/mods-enabled/mpm_event.* /etc/apache2/mods-enabled/mpm_worker.*; a2enmod mpm_prefork >/dev/null 2>&1 || true; exec docker-entrypoint.sh apache2-foreground"
   ```
   On Railway the official image can stop with `AH00534: More than one MPM loaded` [10]. The command keeps only `mpm_prefork`, which PHP needs under Apache, and then runs the image's own entrypoint.
6. Settings → Networking → **Generate Domain**, target port **80** (the image listens on 80 and does not read `PORT`).
7. Install from the browser, change the generated password in Users → Profile, publish the test post.

### Restart test
| Step | Time (UTC) | What shows the data survived |
|---|---|---|
| First start | 20:14 | Log: `WordPress not found in /var/www/html - copying now...` |
| Post published | 20:20 | Post id 6 answers 200 without a session |
| **Redeploy** of `wordpress` (new container) | 20:26 | Same volume mounted; no `copying now` line; post answers 200 |
| **Restart** of `MySQL` | 20:34 | No `MySQL init process done` line (that line only appears with an empty data folder); post answers 200 at 20:34:53 |

A redeploy replaces the container, so without a volume the site would show the installer again.

## Evidence
All in [`evidence/wordpress/`](../../evidence/wordpress/):

| File | Shows |
|---|---|
| `site-first-start-logs-20261215.png` | First start: WordPress copied to the empty volume, Apache with `mpm_prefork` |
| `site-post-before-restart-20261215.png` | The test post at its public URL |
| `site-redeploy-history-20261215.png` | The new deployment active and the old one removed |
| `site-logs-after-redeploy-20261215.png` | Start after the redeploy: same volume, nothing copied |
| `site-mysql-restart-logs-20261215.png` | MySQL start at 20:34 without a new initialisation |
| `site-post-after-restart-20261215.png` | The post after both restarts, in a private window without a session |

## Cost and clean-up
- Cost during the practice: USD 0, paid from the Railway Trial credit (USD 4.99 left before, 4.98 after the test; the credit is shared with the Railway Hello World project).
- Monthly cost if left on: *Not verified*; read it in the project's Usage page before the clean-up. Railway bills memory at about USD 10 per GB, CPU at about USD 20 per vCPU and volumes at about USD 0.15 per GB, per month [7].
- Resources that keep charging until deleted: the `wordpress` service and its volume, the `MySQL` service and its volume.
- Clean-up: Project Settings → Danger → **Delete project**, which removes both services and both volumes.
- Deleted on, and checked by:

## References
1. Lightsail pricing: https://aws.amazon.com/lightsail/pricing/
2. Quick start, WordPress on Lightsail: https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-quick-start-guide-wordpress.html
3. Lightsail FAQ (billing, stopped instances, static IP): https://aws.amazon.com/lightsail/faq/
4. Let's Encrypt certificates for WordPress on Lightsail (Bitnami deprecation): https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-using-lets-encrypt-certificates-with-wordpress.html
5. Elastic Beanstalk, high-availability WordPress tutorial: https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/php-hawordpress-tutorial.html
6. Railway volumes (size per plan, one volume per service, no replicas): https://docs.railway.com/reference/volumes
7. Railway pricing (Trial credit, resource prices): https://railway.com/pricing
8. WordPress official Docker image (database variables, `/var/www/html`): https://hub.docker.com/_/wordpress
9. Railway reference variables: https://docs.railway.com/guides/variables
10. Railway Help Station, "More than one MPM loaded" (community answer, not official): https://station.railway.com/questions/more-than-one-mpm-loaded-crash-at-runt-5b3cb033
