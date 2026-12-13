'use strict';

// Checks that public/ works as a static site, the way Amplify, Vercel and Netlify publish it.
// Run it after "npm run build": npm run check:static
// It fails (exit code 1) when a file is missing, when build-info.json lacks a field the page
// shows, or when the page loads something from an absolute path that a sub-folder deploy would break.

const fs = require('node:fs');
const path = require('node:path');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const REQUIRED_FILES = ['index.html', 'css/styles.css', 'js/app.js', 'build-info.json'];
const REQUIRED_FIELDS = ['app', 'version', 'platform', 'environment', 'branch', 'commit', 'shortCommit', 'buildTime'];

function checkStaticSite(dir = PUBLIC_DIR) {
  const problems = [];

  for (const file of REQUIRED_FILES) {
    if (!fs.existsSync(path.join(dir, file))) problems.push(`missing public/${file}`);
  }

  const infoFile = path.join(dir, 'build-info.json');
  if (fs.existsSync(infoFile)) {
    try {
      const info = JSON.parse(fs.readFileSync(infoFile, 'utf8'));
      for (const field of REQUIRED_FIELDS) {
        if (!info[field]) problems.push(`build-info.json has no "${field}"`);
      }
    } catch (error) {
      problems.push(`build-info.json is not valid JSON: ${error.message}`);
    }
  }

  const indexFile = path.join(dir, 'index.html');
  if (fs.existsSync(indexFile)) {
    const html = fs.readFileSync(indexFile, 'utf8');
    if (!html.includes('Hello World')) problems.push('index.html does not say Hello World');
    // Assets must use relative paths ("css/…", not "/css/…").
    const absolute = html.match(/(?:src|href)="\/[^/"][^"]*"/g);
    if (absolute) problems.push(`index.html uses absolute asset paths: ${absolute.join(', ')}`);
  }

  return problems;
}

if (require.main === module) {
  const problems = checkStaticSite();
  if (problems.length) {
    console.error('Static site check failed:');
    for (const problem of problems) console.error(`- ${problem}`);
    process.exit(1);
  }
  console.log('Static site check passed: public/ can be published as it is.');
}

module.exports = { checkStaticSite };
