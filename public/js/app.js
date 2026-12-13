'use strict';

// Loads the deployment details. Every platform serves build-info.json ("npm run build" writes it).
// When the Node.js server is behind the page it adds the X-App-Mode header, and the page then
// asks /api/info for the runtime details. Static platforms never receive a request they cannot answer.

const ENV_LABELS = { production: 'PROD', qa: 'QA', development: 'DEV' };

async function fetchJson(url) {
  const response = await fetch(url, { cache: 'no-store', headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return { response, body: await response.json() };
}

async function loadInfo() {
  const { response, body } = await fetchJson('build-info.json');
  if (response.headers.get('X-App-Mode') === 'server') {
    return (await fetchJson('/api/info')).body;
  }
  return { ...body, mode: 'static' };
}

function setText(id, text) {
  document.getElementById(id).textContent = text;
}

function formatDate(iso) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

function showServer(state, text, detail) {
  document.querySelector('#server-status .dot').dataset.state = state;
  setText('server-text', text);
  setText('server-detail', detail);
}

function render(info) {
  const env = (info.environment || 'unknown').toLowerCase();
  const envLabel = ENV_LABELS[env] || env.toUpperCase();

  setText('platform-badge', info.platform);
  const envBadge = document.getElementById('env-badge');
  envBadge.textContent = envLabel;
  envBadge.dataset.env = env;

  setText('platform', info.platform);
  setText('environment', `${envLabel} · ${env}`);
  setText('branch', info.branch && info.branch !== 'unknown' ? `Branch: ${info.branch}` : '');
  setText('version', `v${info.version}`);
  setText('commit', info.shortCommit || 'unknown');
  document.getElementById('commit').title = info.commit || '';
  setText('build-time', formatDate(info.buildTime));

  if (info.mode === 'server') {
    showServer('ok', 'Running', `Node.js ${info.server.node} · since ${formatDate(info.server.startedAt)}`);
  } else {
    showServer('static', 'Static hosting', 'No server: files served by the platform CDN');
  }

  document.title = `Hello World · ${info.platform} · ${envLabel}`;
  setText('checked-at', `Checked ${new Date().toLocaleTimeString()}`);
}

loadInfo()
  .then(render)
  .catch((error) => {
    setText('platform-badge', 'Unavailable');
    showServer('down', 'Unavailable', error.message);
  });
