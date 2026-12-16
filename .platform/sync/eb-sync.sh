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
# from the environment properties; the file is parsed, not sourced. Test-only switches: EBSYNC_CONFIG, EBSYNC_STATE, DRY_RUN, FORCE,
# EBSYNC_SKIP_INSTANCE_CHECK (test/eb-sync.test.js runs this script against mocks).
set -euo pipefail

CONFIG="${EBSYNC_CONFIG:-/etc/ebsync/config}"
STATE="${EBSYNC_STATE:-/var/lib/ebsync}"
REPO="UCE-Cloud-Lab-2026/cloud-platforms-practice"
REQUIRED_CHECKS=("verify (node 22)" "verify (node 24)")
MAX_ATTEMPTS=3
DRY_RUN="${DRY_RUN:-0}"
FORCE="${FORCE:-0}"

# Waits, in seconds. The worst case of one run (about 33 minutes: a deployment and its rollback, each
# waiting the full time) must stay below TimeoutStartSec in .platform/hooks/postdeploy/50_ebsync.sh;
# test/eb-sync.test.js computes it from these values and checks the hook.
PROCESS_TRIES=40; PROCESS_WAIT=3              # version processing
READY_TRIES=60; READY_WAIT=10                 # environment back to Ready after an update
SERVE_TRIES=12; SERVE_WAIT=5; HTTP_TIMEOUT=5  # /health and /api/info on this instance
SETTLE_WAIT=20                                # after update-environment, before reading the state
GITHUB_TIMEOUT=20; DOWNLOAD_TIMEOUT=60        # check-runs API and source tarball

log() { echo "ebsync[${SYNC_BRANCH:-?}]: $*"; }
refuse() { log "refusing: $*"; exit 1; }

# The config is parsed, never sourced: only the five known keys, and only plain values
# (letters, digits, '.', '_', '/', '-'), so nothing in it can run as shell code.
unset SYNC_BRANCH APP_ENV EB_APPLICATION EB_ENVIRONMENT AWS_DEFAULT_REGION
[ -r "$CONFIG" ] || refuse "cannot read $CONFIG"
while IFS= read -r line || [ -n "$line" ]; do
  case "$line" in '' | '#'*) continue ;; esac
  key="${line%%=*}"; value="${line#*=}"
  value=${value#\'}; value=${value%\'}  # one pair of surrounding single quotes, as the hook writes them
  case "$key" in
    SYNC_BRANCH | APP_ENV | EB_APPLICATION | EB_ENVIRONMENT | AWS_DEFAULT_REGION) ;;
    *) refuse "unknown setting '${key:0:40}' in $CONFIG" ;;
  esac
  [[ "$value" =~ ^[A-Za-z0-9._/-]+$ ]] || refuse "unsafe value for $key in $CONFIG"
  printf -v "$key" '%s' "$value"
done < "$CONFIG"
: "${SYNC_BRANCH:?}" "${APP_ENV:?}" "${EB_APPLICATION:?}" "${EB_ENVIRONMENT:?}" "${AWS_DEFAULT_REGION:?}"
HEALTH_BASE="${HEALTH_BASE:-http://127.0.0.1}"
export AWS_DEFAULT_REGION

# Fixed triples only: QA can never touch PROD and PROD can never touch QA.
case "$SYNC_BRANCH:$APP_ENV:$EB_ENVIRONMENT" in
  test:qa:cloud-practice-qa | main:production:cloud-practice-prod) ;;
  *) refuse "branch '$SYNC_BRANCH', APP_ENV '$APP_ENV' and environment '$EB_ENVIRONMENT' do not belong together" ;;
esac

mkdir -p "$STATE"
exec 9> "$STATE/lock"
flock -n 9 || { log "another run is still working"; exit 0; }

# The target environment must say it follows this branch...
TARGET_BRANCH=$(aws elasticbeanstalk describe-configuration-settings --application-name "$EB_APPLICATION" \
  --environment-name "$EB_ENVIRONMENT" \
  --query "ConfigurationSettings[0].OptionSettings[?OptionName=='SYNC_BRANCH'].Value | [0]" --output text)
[ "$TARGET_BRANCH" = "$SYNC_BRANCH" ] || refuse "$EB_ENVIRONMENT follows '$TARGET_BRANCH', not '$SYNC_BRANCH'"

# ...and this instance must be one of its instances.
if [ "${EBSYNC_SKIP_INSTANCE_CHECK:-0}" != "1" ]; then
  TOKEN=$(curl -fsS -m 3 -X PUT http://169.254.169.254/latest/api/token \
    -H "X-aws-ec2-metadata-token-ttl-seconds: 60") || refuse "no instance metadata"
  INSTANCE_ID=$(curl -fsS -m 3 -H "X-aws-ec2-metadata-token: $TOKEN" \
    http://169.254.169.254/latest/meta-data/instance-id) || refuse "no instance ID"
  MEMBERS=$(aws elasticbeanstalk describe-environment-resources --environment-name "$EB_ENVIRONMENT" \
    --query 'EnvironmentResources.Instances[].Id' --output text)
  [[ " $(echo $MEMBERS) " == *" $INSTANCE_ID "* ]] || refuse "instance $INSTANCE_ID is not part of $EB_ENVIRONMENT"
fi

# Helpers ------------------------------------------------------------------------------------
commit_of() {  # the full commit stored in a version's description: "<branch> <sha> ..."
  aws elasticbeanstalk describe-application-versions --application-name "$EB_APPLICATION" \
    --version-labels "$1" --query 'ApplicationVersions[0].Description' --output text | awk '{print $2}'
}

serves() {  # /health is ok AND /api/info shows the commit; a few tries
  local health info
  for _ in $(seq 1 "$SERVE_TRIES"); do
    # Read each answer whole before matching, so an early grep exit cannot break the pipe.
    health=$(curl -fs -m "$HTTP_TIMEOUT" "$HEALTH_BASE/health" || true)
    info=$(curl -fs -m "$HTTP_TIMEOUT" "$HEALTH_BASE/api/info" || true)
    if [[ "$health" == *'"status":"ok"'* && "$info" == *"\"commit\":\"$1\""* ]]; then
      return 0
    fi
    sleep "$SERVE_WAIT"
  done
  return 1
}

verify() {  # environment Ready on that version, not Red, and the app serves that commit
  local label="$1" sha="$2" s="" v="" h=""
  for _ in $(seq 1 "$READY_TRIES"); do
    read -r s v h < <(aws elasticbeanstalk describe-environments --environment-names "$EB_ENVIRONMENT" \
      --query 'Environments[0].[Status,VersionLabel,Health]' --output text)
    [ "$s" = "Ready" ] && break
    sleep "$READY_WAIT"
  done
  [ "$s" = "Ready" ] || { log "environment still '$s'"; return 1; }
  [ "$v" = "$label" ] || { log "environment runs '$v', expected '$label'"; return 1; }
  [ "$h" != "Red" ] || { log "environment health is Red"; return 1; }
  serves "$sha" || { log "/health or /api/info did not confirm ${sha:0:7}"; return 1; }
}

deploy_label() {  # returns 1 if Elastic Beanstalk refuses the update (for example, environment not Ready)
  aws elasticbeanstalk update-environment --environment-name "$EB_ENVIRONMENT" --version-label "$1" > /dev/null \
    || return 1
  # Give Elastic Beanstalk time to leave "Ready", so verify cannot read the state before the update.
  sleep "$SETTLE_WAIT"
}

mark_rollback_failed() {  # the marker a person must look at, plus the log line
  date -u +%FT%TZ > "$STATE/rollback-failed"
  log "ROLLBACK FAILED: $*; $EB_ENVIRONMENT may not be healthy; a person must check it"
}

# If systemd stops the run (TimeoutStartSec) or someone stops it while the environment is being
# changed, say so and leave the marker instead of ending silently.
PHASE=""
on_stop() {
  trap - TERM INT
  case "$PHASE" in
    deploy | rollback) mark_rollback_failed "the run was stopped during the $PHASE" ;;
    *) log "the run was stopped before changing the environment" ;;
  esac
  exit 1
}
trap on_stop TERM INT

# 1. The commit the branch points to (git protocol, not the rate-limited REST API).
SHA=$(git ls-remote "https://github.com/$REPO.git" "refs/heads/$SYNC_BRANCH" | cut -f1)
[[ "$SHA" =~ ^[0-9a-f]{40}$ ]] || { log "could not read the branch"; exit 1; }

# 2. The environment must be idle; the running version tells which commit is live.
read -r STATUS RUNNING_LABEL < <(aws elasticbeanstalk describe-environments \
  --application-name "$EB_APPLICATION" --environment-names "$EB_ENVIRONMENT" --no-include-deleted \
  --query 'Environments[0].[Status,VersionLabel]' --output text)
[ "$STATUS" = "Ready" ] || { log "environment is $STATUS, waiting"; exit 0; }
RUNNING_SHA=$(commit_of "$RUNNING_LABEL")

if [ "$RUNNING_SHA" = "$SHA" ] && [ "$FORCE" != "1" ]; then
  # Record it as the last good version only once it is proven healthy.
  if [ "$DRY_RUN" != "1" ] && serves "$SHA"; then echo "$RUNNING_LABEL" > "$STATE/last-good"; fi
  log "up to date at ${SHA:0:7}"; exit 0
fi

# 3. Retry limit per commit.
ATTEMPTS=$(cat "$STATE/attempts-$SHA" 2>/dev/null || echo 0)
[ "$ATTEMPTS" -lt "$MAX_ATTEMPTS" ] || { log "${SHA:0:7} failed $ATTEMPTS times, skipped until a new commit"; exit 0; }

# 4. CI must have finished with success for every required check (latest run of each name).
CHECKS=$(curl -fsS -m "$GITHUB_TIMEOUT" -H "Accept: application/vnd.github+json" \
  "https://api.github.com/repos/$REPO/commits/$SHA/check-runs?per_page=100")
CI=$(printf '%s' "$CHECKS" | python3 -c '
import json, sys
# Only runs created by GitHub Actions (our workflow) count: another app could report a check with the same name.
runs = [r for r in json.load(sys.stdin)["check_runs"] if (r.get("app") or {}).get("slug") == "github-actions"]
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
  failure)
    [ "$DRY_RUN" = "1" ] || echo "$MAX_ATTEMPTS" > "$STATE/attempts-$SHA"
    log "CI failed for ${SHA:0:7}, not deploying"; exit 0 ;;
esac

# 5. Where to go back if the new version fails: the last version proven healthy.
ROLLBACK_LABEL=$(cat "$STATE/last-good" 2>/dev/null || true)
if [ -z "$ROLLBACK_LABEL" ] && [ -n "$RUNNING_SHA" ] && serves "$RUNNING_SHA"; then
  ROLLBACK_LABEL="$RUNNING_LABEL"
  [ "$DRY_RUN" = "1" ] || echo "$ROLLBACK_LABEL" > "$STATE/last-good"
fi

# 6. Build the bundle from that exact commit.
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT
curl -fsSL -m "$DOWNLOAD_TIMEOUT" "https://codeload.github.com/$REPO/tar.gz/$SHA" | tar -xz -C "$WORK" --strip-components=1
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
if [ "$DRY_RUN" = "1" ]; then log "dry run: would deploy $LABEL (rollback: ${ROLLBACK_LABEL:-none})"; exit 0; fi

# From here on, this run counts as an attempt.
echo $((ATTEMPTS + 1)) > "$STATE/attempts-$SHA"
log "deploying ${SHA:0:7} (running: ${RUNNING_SHA:0:7}, rollback: ${ROLLBACK_LABEL:-none})"

# 7. Upload and register; deploy only a version that Elastic Beanstalk finished processing.
BUCKET=$(aws elasticbeanstalk create-storage-location --query S3Bucket --output text)
aws s3 cp "$WORK/bundle.zip" "s3://$BUCKET/$EB_APPLICATION/$LABEL.zip" --only-show-errors
aws elasticbeanstalk create-application-version --application-name "$EB_APPLICATION" --version-label "$LABEL" \
  --description "$SYNC_BRANCH $SHA ebsync" --source-bundle "S3Bucket=$BUCKET,S3Key=$EB_APPLICATION/$LABEL.zip" \
  --process > /dev/null
PROCESSED=0
for _ in $(seq 1 "$PROCESS_TRIES"); do
  V=$(aws elasticbeanstalk describe-application-versions --application-name "$EB_APPLICATION" \
    --version-labels "$LABEL" --query 'ApplicationVersions[0].Status' --output text)
  [ "$V" = "PROCESSED" ] && { PROCESSED=1; break; }
  [ "$V" = "FAILED" ] && { log "bundle rejected by Elastic Beanstalk"; exit 1; }
  sleep "$PROCESS_WAIT"
done
[ "$PROCESSED" = "1" ] || { log "version $LABEL not processed in time; environment left unchanged"; exit 1; }

PHASE=deploy
deploy_label "$LABEL" || { PHASE=""; log "Elastic Beanstalk refused the update to $LABEL; environment left unchanged"; exit 1; }

# 8. Verify; record the version as good only after it is proven healthy; otherwise roll back and verify that too.
if verify "$LABEL" "$SHA"; then
  PHASE=""
  echo "$LABEL" > "$STATE/last-good"
  rm -f "$STATE/attempts-$SHA"
  log "deployed ${SHA:0:7} as $LABEL; health ok"
  exit 0
fi

if [ -z "$ROLLBACK_LABEL" ]; then
  log "verification failed for $LABEL and there is no healthy version to go back to"
  exit 1
fi
log "verification failed for $LABEL, rolling back to $ROLLBACK_LABEL"
PHASE=rollback
# The update is refused while the environment is not Ready (for example, still Updating after the wait).
if ! deploy_label "$ROLLBACK_LABEL"; then
  mark_rollback_failed "could not start the rollback to $ROLLBACK_LABEL"
  exit 1
fi
if verify "$ROLLBACK_LABEL" "$(commit_of "$ROLLBACK_LABEL")"; then
  PHASE=""
  log "rollback to $ROLLBACK_LABEL done; health ok"
else
  PHASE=""
  mark_rollback_failed "$ROLLBACK_LABEL did not pass the check"
fi
exit 1
