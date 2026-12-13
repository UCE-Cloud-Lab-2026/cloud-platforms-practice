'use strict';

// Writes public/build-info.json. Static platforms serve this file instead of /api/info,
// so the page shows the same data with or without a Node.js server.
// Usage: npm run build

const fs = require('node:fs');
const path = require('node:path');
const { collectBuildInfo } = require('../src/build-info');

const target = path.join(__dirname, '..', 'public', 'build-info.json');
const info = collectBuildInfo();

fs.writeFileSync(target, `${JSON.stringify(info, null, 2)}\n`);
console.log(`build-info.json written: ${info.platform} / ${info.environment} / v${info.version} / ${info.shortCommit}`);
