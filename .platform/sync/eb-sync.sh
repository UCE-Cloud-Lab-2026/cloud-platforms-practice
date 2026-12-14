#!/usr/bin/env bash
# Pull-based sync for AWS Elastic Beanstalk (owner: Julián, GPW-181).
#
# Runs every 2 minutes on the environment's own instance (systemd timer, user "ebsync", not root).
# It checks ONE branch of the public repository and deploys it only when:
#   - the branch points to a commit that is not the one running,
#   - the required CI checks of that commit finished with success,
#   - the commit has not already failed MAX_ATTEMPTS times.
# It never reads pull requests, forks or other branches. It stores no credentials: the AWS CLI
# uses the instance profile (LabInstanceProfile) through the instance metadata service.
#
# Settings come from /etc/ebsync/config, written by .platform/hooks/postdeploy/50_ebsync.sh
# from the environment properties. EBSYNC_CONFIG, EBSYNC_STATE, DRY_RUN and FORCE are for tests.
set -euo pipefail

CONFIG="${EBSYNC_CONFIG:-/etc/ebsync/config}"
STATE="${EBSYNC_STATE:-/var/lib/ebsync}"
REPO="UCE-Cloud-Lab-2026/cloud-platforms-practice"
REQUIRED_CHECKS=("verify (node 22)" "verify (node 24)")
MAX_ATTEMPTS=3
DRY_RUN="${DRY_RUN:-0}"
FORCE="${FORCE:-0}"

log() { echo "ebsync[${SYNC_BRANCH:-?}]: $*"; }

# shellcheck source=/dev/null
. "$CONFIG"
: "${SYNC_BRANCH:?}" "${APP_ENV:?}" "${EB_APPLICATION:?}" "${EB_ENVIRONMENT:?}" "${AWS_DEFAULT_REGION:?}"
HEALTH_BASE="${HEALTH_BASE:-http://127.0.0.1}"
export AWS_DEFAULT_REGION

# One branch per environment, fixed pairs only: test -> QA, main -> PROD.
case "$SYNC_BRANCH:$APP_ENV" in
  test:qa | main:production) ;;
  *) log "refusing branch '$SYNC_BRANCH' for APP_ENV '$APP_ENV'"; exit 1 ;;
esac

mkdir -p "$STATE"
exec 9> "$STATE/lock"
flock -n 9 || { log "another run is still working"; exit 0; }

# 1. The commit the branch points to (git protocol, not the rate-limited REST API).
SHA=$(git ls-remote "https://github.com/$REPO.git" "refs/heads/$SYNC_BRANCH" | cut -f1)
[[ "$SHA" =~ ^[0-9a-f]{40}$ ]] || { log "could not read the branch"; exit 1; }

# 2. The environment must be idle, and the running version tells which commit is live.
read -r STATUS RUNNING_LABEL < <(aws elasticbeanstalk describe-environments \
  --application-name "$EB_APPLICATION" --environment-names "$EB_ENVIRONMENT" --no-include-deleted \
  --query 'Environments[0].[Status,VersionLabel]' --output text)
[ "$STATUS" = "Ready" ] || { log "environment is $STATUS, waiting"; exit 0; }
RUNNING_SHA=$(aws elasticbeanstalk describe-application-versions --application-name "$EB_APPLICATION" \
  --version-labels "$RUNNING_LABEL" --query 'ApplicationVersions[0].Description' --output text | awk '{print $2}')
if [ "$RUNNING_SHA" = "$SHA" ] && [ "$FORCE" != "1" ]; then
  echo "$RUNNING_LABEL" > "$STATE/last-good"
  log "up to date at ${SHA:0:7}"; exit 0
fi

# 3. Retry limit per commit.
ATTEMPTS=$(cat "$STATE/attempts-$SHA" 2>/dev/null || echo 0)
[ "$ATTEMPTS" -lt "$MAX_ATTEMPTS" ] || { log "${SHA:0:7} failed $ATTEMPTS times, skipped until a new commit"; exit 0; }

# 4. CI must have finished with success for every required check (latest run of each name).
CHECKS=$(curl -fsS -H "Accept: application/vnd.github+json" \
  "https://api.github.com/repos/$REPO/commits/$SHA/check-runs?per_page=100")
CI=$(printf '%s' "$CHECKS" | python3 -c '
import json, sys
runs = json.load(sys.stdin)["check_runs"]
result = "success"
for name in sys.argv[1:]:
    mine = sorted([r for r in runs if r["name"] == name], key=lambda r: r["started_at"] or "")
    if not mine or mine[-1]["status"] != "completed":
        result = "pending"; continue
    if mine[-1]["conclusion"] != "success":
        print("failure"); sys.exit()
print(result)' "${REQUIRED_CHECKS[@]}")
case "$CI" in
  pending) log "CI not finished for ${SHA:0:7}, waiting"; exit 0 ;;
  failure) echo "$MAX_ATTEMPTS" > "$STATE/attempts-$SHA"; log "CI failed for ${SHA:0:7}, not deploying"; exit 0 ;;
esac

log "deploying ${SHA:0:7} (running: ${RUNNING_SHA:0:7})"
echo $((ATTEMPTS + 1)) > "$STATE/attempts-$SHA"
[ -s "$STATE/last-good" ] || echo "$RUNNING_LABEL" > "$STATE/last-good"

# 5. Build the bundle from that exact commit.
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT
curl -fsSL "https://codeload.github.com/$REPO/tar.gz/$SHA" | tar -xz -C "$WORK" --strip-components=1
(cd "$WORK" && APP_ENV="$APP_ENV" PLATFORM_NAME="AWS Elastic Beanstalk" GIT_BRANCH="$SYNC_BRANCH" \
  COMMIT_SHA="$SHA" node scripts/build-info.js)
(cd "$WORK" && python3 - <<'PY'
import os, zipfile
keep = ["package.json", "package-lock.json", "server.js", "src", "public", ".platform"]
with zipfile.ZipFile("bundle.zip", "w", zipfile.ZIP_DEFLATED) as z:
    for item in keep:
        if os.path.isfile(item):
            z.write(item)
        for root, _, files in os.walk(item):
            for f in files:
                z.write(os.path.join(root, f))
PY
)
LABEL="$SYNC_BRANCH-${SHA:0:7}-$(date -u +%Y%m%d%H%M%S)"
if [ "$DRY_RUN" = "1" ]; then log "dry run: would deploy $LABEL"; rm -f "$STATE/attempts-$SHA"; exit 0; fi

# 6. Upload, register and deploy.
BUCKET=$(aws elasticbeanstalk create-storage-location --query S3Bucket --output text)
aws s3 cp "$WORK/bundle.zip" "s3://$BUCKET/$EB_APPLICATION/$LABEL.zip" --only-show-errors
aws elasticbeanstalk create-application-version --application-name "$EB_APPLICATION" --version-label "$LABEL" \
  --description "$SYNC_BRANCH $SHA ebsync" --source-bundle "S3Bucket=$BUCKET,S3Key=$EB_APPLICATION/$LABEL.zip" \
  --process > /dev/null
for _ in $(seq 1 40); do
  V=$(aws elasticbeanstalk describe-application-versions --application-name "$EB_APPLICATION" \
    --version-labels "$LABEL" --query 'ApplicationVersions[0].Status' --output text)
  [ "$V" = "PROCESSED" ] && break
  [ "$V" = "FAILED" ] && { log "bundle rejected by Elastic Beanstalk"; exit 1; }
  sleep 3
done
aws elasticbeanstalk update-environment --environment-name "$EB_ENVIRONMENT" --version-label "$LABEL" > /dev/null
# Give Elastic Beanstalk time to leave "Ready", so the check below cannot read the state before the update.
sleep 20

# 7. Verify: environment Ready on the new version, then /health and the commit in /api/info.
verify() {
  for _ in $(seq 1 60); do
    read -r S V H < <(aws elasticbeanstalk describe-environments --environment-names "$EB_ENVIRONMENT" \
      --query 'Environments[0].[Status,VersionLabel,Health]' --output text)
    [ "$S" = "Ready" ] && break
    sleep 10
  done
  [ "$S" = "Ready" ] && [ "$V" = "$1" ] && [ "$H" != "Red" ] || return 1
  for _ in $(seq 1 12); do
    curl -fs "$HEALTH_BASE/health" | grep -q '"status":"ok"' && break
    sleep 5
  done
  curl -fs "$HEALTH_BASE/api/info" | grep -q "\"$2\""
}

if verify "$LABEL" "$SHA"; then
  echo "$LABEL" > "$STATE/last-good"
  rm -f "$STATE/attempts-$SHA"
  log "deployed ${SHA:0:7} as $LABEL; health ok"
else
  GOOD=$(cat "$STATE/last-good")
  log "verification failed for $LABEL, rolling back to $GOOD"
  aws elasticbeanstalk update-environment --environment-name "$EB_ENVIRONMENT" --version-label "$GOOD" > /dev/null
  exit 1
fi
