'use strict';

// Collects the information the page shows: platform, environment, version, commit and build time.
// Every platform exposes the commit and the branch under its own variable names, so this module
// checks a short list of known names. APP_ENV and PLATFORM_NAME always win when they are set.

const { execSync } = require('node:child_process');
const pkg = require('../package.json');

// Detection order matters: the first match wins.
const PLATFORMS = [
  { name: 'Vercel', marker: 'VERCEL' },
  { name: 'Netlify', marker: 'NETLIFY' },
  { name: 'AWS Amplify', marker: 'AWS_APP_ID' },
  { name: 'Railway', marker: 'RAILWAY_ENVIRONMENT_NAME' },
  { name: 'Heroku', marker: 'DYNO' },
  { name: 'GitHub Actions', marker: 'GITHUB_ACTIONS' },
];

const COMMIT_VARS = [
  'COMMIT_SHA', // set it yourself where the platform has no variable of its own
  'VERCEL_GIT_COMMIT_SHA',
  'COMMIT_REF', // Netlify
  'AWS_COMMIT_ID', // Amplify
  'RAILWAY_GIT_COMMIT_SHA',
  'SOURCE_VERSION', // Heroku, at build time
  'HEROKU_SLUG_COMMIT', // Heroku, at run time with dyno metadata enabled
  'GITHUB_SHA',
];

const BRANCH_VARS = [
  'GIT_BRANCH',
  'VERCEL_GIT_COMMIT_REF',
  'BRANCH', // Netlify
  'AWS_BRANCH', // Amplify
  'RAILWAY_GIT_BRANCH',
  'GITHUB_REF_NAME',
];

// Branch model of the practice: dev -> test (QA) -> main (PROD).
const ENV_BY_BRANCH = { main: 'production', test: 'qa', dev: 'development' };

function firstSet(names, env) {
  for (const name of names) {
    if (env[name] && env[name].trim()) return env[name].trim();
  }
  return null;
}

function fromGit(command) {
  try {
    return execSync(command, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || null;
  } catch {
    return null; // not a git checkout, or git is not installed
  }
}

function detectPlatform(env) {
  if (env.PLATFORM_NAME) return env.PLATFORM_NAME;
  const found = PLATFORMS.find((p) => env[p.marker]);
  return found ? found.name : 'Local';
}

function detectBranch(env) {
  const branch = firstSet(BRANCH_VARS, env) || fromGit('git rev-parse --abbrev-ref HEAD');
  // A detached checkout (common in CI and on some platforms) reports "HEAD", which is not a branch.
  return branch === 'HEAD' ? null : branch;
}

function detectEnvironment(env, branch) {
  if (env.APP_ENV) return env.APP_ENV;
  if (env.VERCEL_ENV === 'production') return 'production';
  if (env.CONTEXT === 'production') return 'production'; // Netlify
  return ENV_BY_BRANCH[branch] || 'development';
}

function collectBuildInfo(env = process.env) {
  const branch = detectBranch(env);
  const commit = firstSet(COMMIT_VARS, env) || fromGit('git rev-parse HEAD');
  return {
    app: pkg.name,
    version: env.APP_VERSION || pkg.version,
    platform: detectPlatform(env),
    environment: detectEnvironment(env, branch),
    branch: branch || 'unknown',
    commit: commit || 'unknown',
    shortCommit: commit ? commit.slice(0, 7) : 'unknown',
    buildTime: new Date().toISOString(),
  };
}

module.exports = { collectBuildInfo, detectBranch, detectEnvironment, detectPlatform };
