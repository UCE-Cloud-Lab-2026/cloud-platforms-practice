'use strict';

// Node.js entry point for platforms that run a server (Elastic Beanstalk, Heroku, Railway,
// DigitalOcean web service). Static platforms only serve the public/ folder.

const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const { collectBuildInfo } = require('./src/build-info');

const PUBLIC_DIR = path.join(__dirname, 'public');
const BUILD_INFO_FILE = path.join(PUBLIC_DIR, 'build-info.json');

// Uses the file written by "npm run build"; without it (plain "npm start") collects the data now.
function loadBuildInfo() {
  try {
    return JSON.parse(fs.readFileSync(BUILD_INFO_FILE, 'utf8'));
  } catch {
    return collectBuildInfo();
  }
}

function createApp() {
  const buildInfo = loadBuildInfo();
  const startedAt = new Date();
  const app = express();
  app.disable('x-powered-by');

  // Tells the page that a server is behind it, so it can ask /api/info without probing.
  app.use((req, res, next) => {
    res.set('X-App-Mode', 'server');
    next();
  });

  // Same file a static platform serves; answered from memory so it exists even without "npm run build".
  app.get('/build-info.json', (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json(buildInfo);
  });

  app.get('/health', (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json({ status: 'ok', uptimeSeconds: Math.round(process.uptime()) });
  });

  app.get('/api/info', (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json({
      ...buildInfo,
      // Runtime values win: a platform may build in one place and run in another.
      platform: process.env.PLATFORM_NAME || buildInfo.platform,
      environment: process.env.APP_ENV || buildInfo.environment,
      mode: 'server',
      server: {
        status: 'ok',
        node: process.version,
        startedAt: startedAt.toISOString(),
      },
    });
  });

  app.use(express.static(PUBLIC_DIR, { extensions: ['html'] }));

  app.use((req, res) => res.status(404).json({ error: 'Not found' }));

  return app;
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  createApp().listen(port, () => {
    console.log(`cloud-platforms-practice listening on port ${port}`);
  });
}

module.exports = { createApp };
