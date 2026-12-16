const fs = require('fs');
const path = require('path');

const LOG_DIR = path.resolve(process.cwd(), 'logs');
const RUNTIME_LOG = path.join(LOG_DIR, 'runtime.jsonl');

function correlationId(prefix = 'evt') {
  return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(16).slice(2, 14);
}

function logEvent(event = {}) {
  const record = {
    timestamp: new Date().toISOString(),
    eventId: event.eventId || correlationId('evt'),
    correlationId: event.correlationId || null,
    nodeId: event.nodeId || process.env.DEVICE_ID || null,
    component: event.component || 'server',
    severity: event.severity || 'info',
    action: event.action || 'event',
    outcome: event.outcome || 'recorded',
    ...event
  };

  try {
    fs.mkdirSync(LOG_DIR, { recursive: true });
    fs.appendFileSync(RUNTIME_LOG, JSON.stringify(record) + String.fromCharCode(10), { mode: 0o600 });
  } catch (err) {
    console.error('[EVENT-LOG] Write failed:', err.message);
  }

  return record;
}

module.exports = { correlationId, logEvent, RUNTIME_LOG };
