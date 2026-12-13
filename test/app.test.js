'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../server');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { collectBuildInfo, detectBranch, detectEnvironment, detectPlatform } = require('../src/build-info');
const { checkStaticSite } = require('../scripts/check-static');

async function withServer(run) {
  const server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await run(base);
  } finally {
    server.close();
  }
}

test('GET /health answers ok', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/health`);
    assert.equal(res.status, 200);
    assert.equal((await res.json()).status, 'ok');
  });
});

test('GET /api/info returns every field the page shows', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/info`);
    assert.equal(res.status, 200);
    const info = await res.json();
    for (const key of ['platform', 'environment', 'version', 'commit', 'shortCommit', 'buildTime']) {
      assert.ok(info[key], `missing ${key}`);
    }
    assert.equal(info.mode, 'server');
    assert.equal(info.server.status, 'ok');
  });
});

test('GET /build-info.json works without a build and marks the server mode', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/build-info.json`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-app-mode'), 'server');
    assert.ok((await res.json()).version);
  });
});

test('GET / serves the page and unknown paths answer 404', async () => {
  await withServer(async (base) => {
    const page = await fetch(`${base}/`);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /Hello World/);
    assert.equal((await fetch(`${base}/missing`)).status, 404);
  });
});

test('the branch decides the environment unless APP_ENV is set', () => {
  assert.equal(detectEnvironment({}, 'main'), 'production');
  assert.equal(detectEnvironment({}, 'test'), 'qa');
  assert.equal(detectEnvironment({}, 'dev'), 'development');
  assert.equal(detectEnvironment({ APP_ENV: 'qa' }, 'main'), 'qa');
  assert.equal(detectEnvironment({ CONTEXT: 'production' }, 'feature'), 'production');
});

test('platform variables are detected and PLATFORM_NAME wins', () => {
  assert.equal(detectPlatform({ VERCEL: '1' }), 'Vercel');
  assert.equal(detectPlatform({ NETLIFY: 'true' }), 'Netlify');
  assert.equal(detectPlatform({}), 'Local');
  assert.equal(detectPlatform({ VERCEL: '1', PLATFORM_NAME: 'DigitalOcean' }), 'DigitalOcean');
});

test('commit and branch come from the platform variables', () => {
  const info = collectBuildInfo({ VERCEL: '1', VERCEL_GIT_COMMIT_SHA: 'abcdef1234567', VERCEL_GIT_COMMIT_REF: 'test' });
  assert.equal(info.shortCommit, 'abcdef1');
  assert.equal(info.branch, 'test');
  assert.equal(info.environment, 'qa');
});

test('a detached checkout is not reported as a branch called HEAD', () => {
  assert.equal(detectBranch({ GIT_BRANCH: 'HEAD' }), null);
  assert.equal(detectBranch({ GIT_BRANCH: 'test' }), 'test');
});

test('the static check accepts public/ with build info and rejects it without', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'static-check-'));
  try {
    fs.cpSync(path.join(__dirname, '..', 'public'), dir, { recursive: true });
    fs.rmSync(path.join(dir, 'build-info.json'), { force: true });
    assert.ok(checkStaticSite(dir).includes('missing public/build-info.json'));

    fs.writeFileSync(path.join(dir, 'build-info.json'), JSON.stringify(collectBuildInfo({ COMMIT_SHA: 'abcdef1234567', GIT_BRANCH: 'main' })));
    assert.deepEqual(checkStaticSite(dir), []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
