'use strict';

// Tests for .platform/sync/eb-sync.sh (Elastic Beanstalk pull-based sync, GPW-181).
// The real script runs against mock "aws", "git", "curl" and "sleep" commands, so no AWS
// environment or GitHub API is touched. Needs bash, flock, tar and python3 (the CI runner has them).

const { test, describe, before, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SCRIPT = path.join(__dirname, '..', '.platform', 'sync', 'eb-sync.sh');
const HOOK = path.join(__dirname, '..', '.platform', 'hooks', 'postdeploy', '50_ebsync.sh');
const has = (cmd) => spawnSync('bash', ['-c', `command -v ${cmd}`]).status === 0;
const SKIP =
  process.platform === 'win32' || !['bash', 'flock', 'tar', 'python3'].every(has)
    ? 'needs Linux with bash, flock, tar and python3'
    : false;

const OLD_SHA = 'a'.repeat(40);
const NEW_SHA = 'b'.repeat(40);
const OLD_LABEL = `test-${OLD_SHA.slice(0, 7)}-20261213000000`;

// Mock AWS CLI: keeps the environment state in files under $MOCK_DIR and logs every call.
const AWS_MOCK = String.raw`#!/usr/bin/env bash
M="$MOCK_DIR"; echo "aws $*" >> "$M/calls.log"
arg() { local want="$1"; shift; while [ $# -gt 0 ]; do [ "$1" = "$want" ] && { echo "$2"; return; }; shift; done; }
bad() { grep -qx "$(echo "$1" | cut -d- -f2)" "$M/unhealthy" 2>/dev/null; }
case "$*" in
  *describe-configuration-settings*) cat "$M/sync-branch-$(arg --environment-name "$@")" ;;
  *describe-environment-resources*) cat "$M/instances-$(arg --environment-name "$@")" ;;
  *describe-environments*Health*)
    l=$(cat "$M/label"); h=Green; bad "$l" && [ -f "$M/red-when-bad" ] && h=Red
    printf '%s\t%s\t%s\n' "$(cat "$M/status")" "$l" "$h" ;;
  *describe-environments*) printf '%s\t%s\n' "$(cat "$M/status")" "$(cat "$M/label")" ;;
  *describe-application-versions*Description*) cat "$M/versions/$(arg --version-labels "$@")" ;;
  *describe-application-versions*Status*) cat "$M/process-status" 2>/dev/null || echo PROCESSED ;;
  *create-storage-location*) echo elasticbeanstalk-us-east-1-000000000000 ;;
  *create-application-version*)
    mkdir -p "$M/versions"; arg --description "$@" > "$M/versions/$(arg --version-label "$@")" ;;
  *update-environment*)
    [ "$(arg --environment-name "$@")" = "$(cat "$M/own-env")" ] || { echo "WRONG ENVIRONMENT" >> "$M/calls.log"; exit 9; }
    # Like AWS: an environment that is not Ready refuses the update.
    if [ "$(cat "$M/status")" != "Ready" ] || [ -f "$M/refuse-update" ]; then
      echo "An error occurred (InvalidParameterValue): Environment is in an invalid state for this operation. Must be Ready." >&2
      exit 254
    fi
    arg --version-label "$@" > "$M/label"
    if [ -f "$M/stick-on-update" ]; then echo Updating > "$M/status"; fi ;;
  "s3 cp"*) ;;
  *) echo "unexpected aws call: $*" >&2; exit 2 ;;
esac
`;

// Mock curl: instance metadata, the app on this instance, the GitHub API and the source tarball.
const CURL_MOCK = String.raw`#!/usr/bin/env bash
M="$MOCK_DIR"; url=""; for a in "$@"; do case "$a" in http*) url="$a" ;; esac; done
echo "curl $url" >> "$M/calls.log"
sha_of_label() { awk '{print $2}' "$M/versions/$(cat "$M/label")"; }
case "$url" in
  */latest/api/token) echo token ;;
  */meta-data/instance-id) cat "$M/instance-id" ;;
  */health) grep -qx "$(cat "$M/label" | cut -d- -f2)" "$M/unhealthy" 2>/dev/null && exit 22; echo '{"status":"ok"}' ;;
  */api/info) echo "{\"commit\":\"$(sha_of_label)\",\"mode\":\"server\"}" ;;
  https://api.github.com/*) cat "$M/checks.json" ;;
  https://codeload.github.com/*) cat "$M/src.tar.gz" ;;
  *) echo "unexpected url $url" >&2; exit 2 ;;
esac
`;

// Mock sleep: returns at once; with "term-after-updates" it stops the script (SIGTERM, as systemd does
// at TimeoutStartSec) once that many update-environment calls were made.
const SLEEP_MOCK = String.raw`#!/usr/bin/env bash
M="$MOCK_DIR"
if [ -f "$M/term-after-updates" ] && [ "$(grep -c update-environment "$M/calls.log")" -ge "$(cat "$M/term-after-updates")" ]; then
  kill -TERM "$PPID"
fi
exit 0
`;

const GIT_MOCK = `#!/usr/bin/env bash
printf '%s\\trefs/heads/x\\n' "$(cat "$MOCK_DIR/branch-sha")"
`;

let root;
let bin;
let tarball;

function write(file, content, mode) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, mode ? { mode } : undefined);
}

function checks(conclusion, status = 'completed', slug = 'github-actions') {
  const run = (name) => ({ name, status, conclusion, started_at: '2026-12-13T00:00:00Z', app: { slug } });
  return JSON.stringify({ check_runs: [run('verify (node 22)'), run('verify (node 24)')] });
}

// One mock world per test: QA environment running OLD_SHA, branch "test" now at NEW_SHA.
function world({ branch = 'test', appEnv = 'qa', envName = 'cloud-practice-qa' } = {}) {
  const dir = fs.mkdtempSync(path.join(root, 'w-'));
  const m = path.join(dir, 'mock');
  write(path.join(m, 'status'), 'Ready\n');
  write(path.join(m, 'label'), `${OLD_LABEL}\n`);
  write(path.join(m, 'versions', OLD_LABEL), `test ${OLD_SHA} manual\n`);
  write(path.join(m, 'branch-sha'), `${NEW_SHA}\n`);
  write(path.join(m, 'checks.json'), checks('success'));
  write(path.join(m, 'own-env'), `${envName}\n`);
  write(path.join(m, 'sync-branch-cloud-practice-qa'), 'test\n');
  write(path.join(m, 'sync-branch-cloud-practice-prod'), 'main\n');
  write(path.join(m, 'instances-cloud-practice-qa'), 'i-qa\n');
  write(path.join(m, 'instances-cloud-practice-prod'), 'i-prod\n');
  write(path.join(m, 'instance-id'), 'i-qa\n');
  write(path.join(m, 'calls.log'), '');
  fs.copyFileSync(tarball, path.join(m, 'src.tar.gz'));
  write(
    path.join(dir, 'config'),
    [
      `SYNC_BRANCH='${branch}'`,
      `APP_ENV='${appEnv}'`,
      "EB_APPLICATION='cloud-practice-hello'",
      `EB_ENVIRONMENT='${envName}'`,
      "AWS_DEFAULT_REGION='us-east-1'",
      '',
    ].join('\n'),
  );
  const state = path.join(dir, 'state');
  return {
    m,
    state,
    config: path.join(dir, 'config'),
    run(extraEnv = {}) {
      const r = spawnSync('bash', [SCRIPT], {
        encoding: 'utf8',
        env: {
          PATH: `${bin}:${path.dirname(process.execPath)}:${process.env.PATH}`,
          HOME: dir,
          MOCK_DIR: m,
          EBSYNC_CONFIG: path.join(dir, 'config'),
          EBSYNC_STATE: state,
          EBSYNC_SKIP_INSTANCE_CHECK: '1',
          ...extraEnv,
        },
      });
      return { code: r.status, out: `${r.stdout}${r.stderr}` };
    },
    calls: () => fs.readFileSync(path.join(m, 'calls.log'), 'utf8'),
    updates: () => fs.readFileSync(path.join(m, 'calls.log'), 'utf8').split('\n').filter((l) => l.includes('update-environment')),
    stateFile: (name) => {
      const f = path.join(state, name);
      return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim() : null;
    },
    setState: (name, value) => write(path.join(state, name), `${value}\n`),
    set: (name, value) => write(path.join(m, name), `${value}\n`),
  };
}

describe('eb-sync.sh (mocked AWS and GitHub)', { skip: SKIP }, () => {
  before(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'ebsync-test-'));
    bin = path.join(root, 'bin');
    write(path.join(bin, 'aws'), AWS_MOCK, 0o755);
    write(path.join(bin, 'curl'), CURL_MOCK, 0o755);
    write(path.join(bin, 'git'), GIT_MOCK, 0o755);
    write(path.join(bin, 'sleep'), SLEEP_MOCK, 0o755);
    // Minimal source tree like the GitHub tarball (one top folder).
    const src = path.join(root, 'src', 'repo-x');
    write(path.join(src, 'package.json'), '{"name":"x","version":"1.0.1"}\n');
    write(path.join(src, 'server.js'), '\n');
    write(path.join(src, 'src', 'build-info.js'), '\n');
    write(path.join(src, 'public', 'index.html'), '<h1>Hello</h1>\n');
    write(
      path.join(src, 'scripts', 'build-info.js'),
      "require('fs').writeFileSync('public/build-info.json', JSON.stringify({ commit: process.env.COMMIT_SHA }));\n",
    );
    tarball = path.join(root, 'src.tar.gz');
    const t = spawnSync('tar', ['-czf', tarball, '-C', path.join(root, 'src'), 'repo-x']);
    assert.equal(t.status, 0);
  });

  let w;
  beforeEach(() => {
    w = world();
  });

  test('deploys a new commit, verifies it and only then records it as the last good version', () => {
    const r = w.run();
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /deployed bbbbbbb .* health ok/);
    assert.match(w.stateFile('last-good'), /^test-bbbbbbb-/);
    assert.equal(w.stateFile(`attempts-${NEW_SHA}`), null);
  });

  test('does not deploy the same commit twice', () => {
    assert.equal(w.run().code, 0);
    const r = w.run();
    assert.equal(r.code, 0);
    assert.match(r.out, /up to date at bbbbbbb/);
    assert.equal(w.updates().length, 1);
  });

  test('finding 1: a failing /health fails the check even when /api/info answers, and rolls back', () => {
    w.setState('last-good', OLD_LABEL);
    w.set('unhealthy', NEW_SHA.slice(0, 7));
    const r = w.run();
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /did not confirm bbbbbbb/);
    assert.match(r.out, /rollback to test-aaaaaaa-\d+ done; health ok/);
    assert.equal(w.stateFile('last-good'), OLD_LABEL, 'the failed version must not become the last good one');
    assert.equal(fs.readFileSync(path.join(w.m, 'label'), 'utf8').trim(), OLD_LABEL);
    assert.equal(w.stateFile(`attempts-${NEW_SHA}`), '1');
  });

  test('finding 2: a rollback that does not recover is reported, not assumed', () => {
    w.setState('last-good', OLD_LABEL);
    w.set('unhealthy', `${NEW_SHA.slice(0, 7)}\n${OLD_SHA.slice(0, 7)}`);
    const r = w.run();
    assert.equal(r.code, 1);
    assert.match(r.out, /ROLLBACK FAILED/);
    assert.notEqual(w.stateFile('rollback-failed'), null);
    assert.equal(w.updates().length, 2);
  });

  test('a Red environment health fails the check', () => {
    w.setState('last-good', OLD_LABEL);
    w.set('unhealthy', NEW_SHA.slice(0, 7));
    w.set('red-when-bad', '1');
    const r = w.run();
    assert.equal(r.code, 1);
    assert.match(r.out, /health is Red/);
  });

  test('finding 3: a version that never reaches PROCESSED is not deployed', () => {
    w.set('process-status', 'PROCESSING');
    const r = w.run();
    assert.equal(r.code, 1);
    assert.match(r.out, /not processed in time; environment left unchanged/);
    assert.equal(w.updates().length, 0);
    assert.equal(w.stateFile(`attempts-${NEW_SHA}`), '1');
  });

  test('a rejected bundle is not deployed', () => {
    w.set('process-status', 'FAILED');
    assert.equal(w.run().code, 1);
    assert.equal(w.updates().length, 0);
  });

  test('DRY_RUN leaves the retry counter and the last good version untouched', () => {
    w.setState(`attempts-${NEW_SHA}`, '2');
    const r = w.run({ DRY_RUN: '1' });
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /dry run: would deploy/);
    assert.equal(w.stateFile(`attempts-${NEW_SHA}`), '2');
    assert.equal(w.stateFile('last-good'), null);
    assert.doesNotMatch(w.calls(), /create-application-version|update-environment|s3 cp/);
  });

  test('DRY_RUN with a failed CI does not change the retry counter', () => {
    w.set('checks.json', checks('failure'));
    w.run({ DRY_RUN: '1' });
    assert.equal(w.stateFile(`attempts-${NEW_SHA}`), null);
  });

  test('stops after 3 failed attempts for the same commit', () => {
    w.setState(`attempts-${NEW_SHA}`, '3');
    const r = w.run();
    assert.equal(r.code, 0);
    assert.match(r.out, /failed 3 times, skipped/);
    assert.equal(w.updates().length, 0);
  });

  test('waits while CI is still running and never deploys a commit whose CI failed', () => {
    w.set('checks.json', checks(null, 'in_progress'));
    assert.match(w.run().out, /CI not finished/);
    w.set('checks.json', checks('failure'));
    assert.match(w.run().out, /CI failed/);
    assert.equal(w.stateFile(`attempts-${NEW_SHA}`), '3');
    assert.equal(w.updates().length, 0);
  });

  test('waits while the environment is not Ready', () => {
    w.set('status', 'Updating');
    assert.match(w.run().out, /environment is Updating, waiting/);
    assert.equal(w.updates().length, 0);
  });

  test('an unhealthy running version is not recorded as the last good one', () => {
    w.set('branch-sha', OLD_SHA);
    w.set('unhealthy', OLD_SHA.slice(0, 7));
    const r = w.run();
    assert.match(r.out, /up to date/);
    assert.equal(w.stateFile('last-good'), null);
  });

  for (const [branch, appEnv, envName] of [
    ['test', 'qa', 'cloud-practice-prod'],
    ['main', 'production', 'cloud-practice-qa'],
    ['main', 'qa', 'cloud-practice-qa'],
    ['dev', 'development', 'cloud-practice-qa'],
    ['feature/x', 'qa', 'cloud-practice-qa'],
  ]) {
    test(`refuses ${branch} + ${appEnv} + ${envName}`, () => {
      const bad = world({ branch, appEnv, envName });
      const r = bad.run();
      assert.equal(r.code, 1);
      assert.match(r.out, /refusing/);
      assert.equal(bad.calls(), '', 'no AWS or GitHub call may happen');
    });
  }

  test('refuses when the target environment follows another branch', () => {
    w.set('sync-branch-cloud-practice-qa', 'main');
    const r = w.run();
    assert.equal(r.code, 1);
    assert.match(r.out, /follows 'main', not 'test'/);
    assert.equal(w.updates().length, 0);
  });

  test('refuses when this instance does not belong to the target environment', () => {
    w.set('instance-id', 'i-prod');
    const r = w.run({ EBSYNC_SKIP_INSTANCE_CHECK: '0' });
    assert.equal(r.code, 1);
    assert.match(r.out, /i-prod is not part of cloud-practice-qa/);
    assert.equal(w.updates().length, 0);
  });

  test('runs normally when the instance belongs to the environment', () => {
    const r = w.run({ EBSYNC_SKIP_INSTANCE_CHECK: '0' });
    assert.equal(r.code, 0, r.out);
  });

  test('PROD follows main and deploys only to PROD', () => {
    const prod = world({ branch: 'main', appEnv: 'production', envName: 'cloud-practice-prod' });
    prod.set('instance-id', 'i-prod');
    const r = prod.run({ EBSYNC_SKIP_INSTANCE_CHECK: '0' });
    assert.equal(r.code, 0, r.out);
    assert.ok(prod.updates().every((l) => l.includes('--environment-name cloud-practice-prod')));
    assert.doesNotMatch(prod.calls(), /WRONG ENVIRONMENT/);
  });
  // Review of PR #19 (Steven): rollback paths, config parsing and the origin of the CI checks.

  test('review 2: a rollback that Elastic Beanstalk refuses (environment stuck Updating) leaves the marker', () => {
    w.setState('last-good', OLD_LABEL);
    w.set('stick-on-update', '1');
    const r = w.run();
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /environment still 'Updating'/);
    assert.match(r.out, /ROLLBACK FAILED: could not start the rollback to test-aaaaaaa-/);
    assert.notEqual(w.stateFile('rollback-failed'), null);
    assert.equal(w.updates().length, 2, 'the new version and the refused rollback');
    assert.match(w.stateFile('last-good'), /^test-aaaaaaa-/);
  });

  test('review 1: a run stopped by systemd during the rollback still leaves the marker', () => {
    w.setState('last-good', OLD_LABEL);
    w.set('unhealthy', NEW_SHA.slice(0, 7));
    w.set('term-after-updates', '2');
    const r = w.run();
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /ROLLBACK FAILED: the run was stopped during the rollback/);
    assert.notEqual(w.stateFile('rollback-failed'), null);
  });

  test('review 1: a run stopped while deploying the new version also leaves the marker', () => {
    w.set('term-after-updates', '1');
    const r = w.run();
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /ROLLBACK FAILED: the run was stopped during the deploy/);
    assert.notEqual(w.stateFile('rollback-failed'), null);
    assert.equal(w.stateFile('last-good'), OLD_LABEL, 'the interrupted version must not become the last good one');
  });

  test('an update refused before anything changed is reported and leaves no marker', () => {
    w.set('refuse-update', '1');
    const r = w.run();
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /refused the update to test-bbbbbbb-\d+; environment left unchanged/);
    assert.equal(w.stateFile('rollback-failed'), null);
    assert.equal(fs.readFileSync(path.join(w.m, 'label'), 'utf8').trim(), OLD_LABEL);
  });

  test('review 3: the config is parsed, not sourced, so a value cannot run shell code', () => {
    fs.writeFileSync(
      w.config,
      [
        `SYNC_BRANCH='test'; touch "$MOCK_DIR/pwned"; x=''`,
        "APP_ENV='qa'",
        "EB_APPLICATION='cloud-practice-hello'",
        "EB_ENVIRONMENT='cloud-practice-qa'",
        "AWS_DEFAULT_REGION='us-east-1'",
        '',
      ].join('\n'),
    );
    const r = w.run();
    assert.equal(r.code, 1);
    assert.match(r.out, /unsafe value for SYNC_BRANCH/);
    assert.equal(fs.existsSync(path.join(w.m, 'pwned')), false, 'the injected command must not run');
    assert.equal(w.calls(), '');
  });

  test('review 3: unknown settings and command substitutions in the config are refused', () => {
    fs.appendFileSync(w.config, 'PATH=/tmp/evil\n');
    assert.match(w.run().out, /unknown setting 'PATH'/);
    const other = world();
    fs.writeFileSync(other.config, fs.readFileSync(other.config, 'utf8').replace("APP_ENV='qa'", 'APP_ENV=$(touch "$MOCK_DIR/pwned")'));
    const r = other.run();
    assert.equal(r.code, 1);
    assert.match(r.out, /unsafe value for APP_ENV/);
    assert.equal(fs.existsSync(path.join(other.m, 'pwned')), false);
  });

  test('review 4: a green check with the right name from another app does not count', () => {
    w.set('checks.json', checks('success', 'completed', 'someone-elses-app'));
    const r = w.run();
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /CI not finished/);
    assert.equal(w.updates().length, 0);
  });

  test('review 4: a failed GitHub Actions run is not hidden by a green check from another app', () => {
    const actions = JSON.parse(checks('failure')).check_runs;
    const other = JSON.parse(checks('success', 'completed', 'someone-elses-app')).check_runs.map((c) => ({
      ...c,
      started_at: '2026-12-14T00:00:00Z',
    }));
    w.set('checks.json', JSON.stringify({ check_runs: [...actions, ...other] }));
    assert.match(w.run().out, /CI failed/);
    assert.equal(w.updates().length, 0);
  });
});

// Runs everywhere (no bash needed): the systemd timeout must cover the slowest possible run.
describe('eb-sync timing', () => {
  test('review 1: TimeoutStartSec covers a deployment and its rollback with every wait at its limit', () => {
    const script = fs.readFileSync(SCRIPT, 'utf8');
    const hook = fs.readFileSync(HOOK, 'utf8');
    const n = (name) => {
      const m = script.match(new RegExp(`\\b${name}=(\\d+)`));
      assert.ok(m, `${name} is defined in eb-sync.sh`);
      return Number(m[1]);
    };
    const serves = n('SERVE_TRIES') * (n('SERVE_WAIT') + 2 * n('HTTP_TIMEOUT'));
    const verify = n('READY_TRIES') * n('READY_WAIT') + serves;
    const worst =
      serves + // checking the running version before deploying
      n('GITHUB_TIMEOUT') +
      n('DOWNLOAD_TIMEOUT') +
      n('PROCESS_TRIES') * n('PROCESS_WAIT') +
      2 * (n('SETTLE_WAIT') + verify); // the deployment and the rollback
    const t = hook.match(/^TimeoutStartSec=(\d+)min$/m);
    assert.ok(t, 'the service sets TimeoutStartSec in minutes');
    const margin = 10 * 60; // about 100 AWS CLI calls and the S3 upload
    assert.ok(Number(t[1]) * 60 >= worst + margin, `TimeoutStartSec=${t[1]}min, worst case ${Math.ceil(worst / 60)} min + margin`);
    // Every wait goes through the named values above, so this check stays true when they change.
    assert.doesNotMatch(script, /\bsleep [0-9]/);
    assert.doesNotMatch(script, /seq 1 [0-9]/);
  });
});
