#!/usr/bin/env bash
# Installs the pull-based sync (.platform/sync/eb-sync.sh) on this Elastic Beanstalk instance.
# Elastic Beanstalk runs postdeploy hooks as root after every deployment; the sync itself runs
# as the unprivileged system user "ebsync" from a systemd timer every 2 minutes.
# The sync is enabled only when the environment property SYNC_BRANCH is set (test or main).
set -euo pipefail

GET=/opt/elasticbeanstalk/bin/get-config
prop() { "$GET" environment -k "$1" 2>/dev/null || true; }
SYNC_BRANCH=$(prop SYNC_BRANCH)

if [ -z "$SYNC_BRANCH" ]; then
  systemctl disable --now ebsync.timer 2>/dev/null || true
  echo "ebsync: SYNC_BRANCH not set, sync disabled"
  exit 0
fi

SRC="$(cd "$(dirname "$0")/../../sync" && pwd)/eb-sync.sh"
command -v git > /dev/null || dnf install -y -q git

id ebsync > /dev/null 2>&1 || useradd --system --home-dir /var/lib/ebsync --shell /sbin/nologin ebsync
install -d -o ebsync -g ebsync -m 0750 /var/lib/ebsync
install -d -m 0755 /opt/ebsync /etc/ebsync

# Replace the script atomically: a run in progress keeps reading the old file.
install -m 0755 "$SRC" /opt/ebsync/eb-sync.sh.new
mv -f /opt/ebsync/eb-sync.sh.new /opt/ebsync/eb-sync.sh

TOKEN=$(curl -fsS -X PUT http://169.254.169.254/latest/api/token -H "X-aws-ec2-metadata-token-ttl-seconds: 60")
REGION=$(curl -fsS -H "X-aws-ec2-metadata-token: $TOKEN" http://169.254.169.254/latest/meta-data/placement/region)

APP_ENV=$(prop APP_ENV)
EB_APPLICATION=$(prop EB_APPLICATION)
EB_ENVIRONMENT=$(prop EB_ENVIRONMENT)

# Only plain values reach the config (the sync parses it with the same rule and never sources it).
for value in "$SYNC_BRANCH" "$APP_ENV" "$EB_APPLICATION" "$EB_ENVIRONMENT" "$REGION"; do
  if ! [[ "$value" =~ ^[A-Za-z0-9._/-]+$ ]]; then
    systemctl disable --now ebsync.timer 2>/dev/null || true
    echo "ebsync: an environment property is empty or has characters that are not allowed; sync disabled"
    exit 0
  fi
done

cat > /etc/ebsync/config.new <<EOF
SYNC_BRANCH='$SYNC_BRANCH'
APP_ENV='$APP_ENV'
EB_APPLICATION='$EB_APPLICATION'
EB_ENVIRONMENT='$EB_ENVIRONMENT'
AWS_DEFAULT_REGION='$REGION'
EOF
chmod 0644 /etc/ebsync/config.new
mv -f /etc/ebsync/config.new /etc/ebsync/config

cat > /etc/systemd/system/ebsync.service <<'EOF'
[Unit]
Description=Pull-based sync from GitHub to this Elastic Beanstalk environment
After=network-online.target

[Service]
Type=oneshot
User=ebsync
Group=ebsync
Environment=HOME=/var/lib/ebsync
ExecStart=/opt/ebsync/eb-sync.sh
# Worst case of one run is about 33 minutes (deployment + rollback, every wait at its limit);
# test/eb-sync.test.js checks this value against the waits in eb-sync.sh. On a stop the script
# still logs it and, during a deployment or rollback, writes /var/lib/ebsync/rollback-failed.
TimeoutStartSec=45min
NoNewPrivileges=yes
PrivateTmp=yes
ProtectSystem=strict
ProtectHome=yes
ReadWritePaths=/var/lib/ebsync
EOF

cat > /etc/systemd/system/ebsync.timer <<'EOF'
[Unit]
Description=Run the Elastic Beanstalk pull-based sync every 2 minutes

[Timer]
OnBootSec=2min
OnUnitInactiveSec=2min
AccuracySec=10s

[Install]
WantedBy=timers.target
EOF

systemctl daemon-reload
systemctl enable --now ebsync.timer
echo "ebsync: installed for branch $SYNC_BRANCH"
