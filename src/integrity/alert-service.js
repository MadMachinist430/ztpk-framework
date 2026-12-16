const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

class AlertService {
  constructor(config = {}) {
    this.discordWebhook = config.discordWebhook || process.env.DISCORD_WEBHOOK || null;
    this.customEndpoint = config.customEndpoint || process.env.ALERT_ENDPOINT || null;
    this.socId = config.socId || process.env.SOC_ID || 'UNKNOWN';
    this.deviceId = config.deviceId || process.env.DEVICE_ID || 'UNKNOWN';
    this.logFile = config.logFile || process.env.ALERT_LOG || path.join(process.cwd(), 'ztpk-alerts.json');
    this.enabled = true;
  }

  async sendAlterationAlert(entry) {
    const payload = {
      alertType: 'TRUTH_ALTERATION',
      severity: entry.severity,
      socId: this.socId,
      deviceId: `****${this.deviceId.slice(-4)}`,
      timestamp: new Date(entry.timestamp).toISOString(),
      truthId: entry.id,
      originalHash: entry.originalHash,
      alteredHash: entry.alteredHash,
      similarity: entry.similarity,
      changeCount: entry.changeCount,
      preview: {
        original: entry.original?.substring(0, 200),
        altered: entry.altered?.substring(0, 200)
      },
      changes: entry.changes?.slice(0, 10)
    };

    const results = [];
    results.push(await this._logLocal(payload));
    if (this.discordWebhook) results.push(await this._discord(payload));
    if (this.customEndpoint) results.push(await this._customPost(payload));

    console.warn(`[INTEGRITY] ${entry.severity} ALERT: Truth ${entry.id} altered (${Math.round(entry.similarity * 100)}% similarity)`);
    return results;
  }

  async _logLocal(payload) {
    return new Promise((resolve) => {
      try {
        let alerts = [];
        if (fs.existsSync(this.logFile)) {
          const data = fs.readFileSync(this.logFile, 'utf8');
          try { alerts = JSON.parse(data); } catch (e) { alerts = []; }
        }
        alerts.push({ ...payload, loggedAt: new Date().toISOString() });
        if (alerts.length > 1000) alerts = alerts.slice(-1000);
        fs.writeFileSync(this.logFile, JSON.stringify(alerts, null, 2));
        resolve({ type: 'local', status: 'logged', file: this.logFile });
      } catch (err) {
        console.error('[ALERT] Local log failed:', err.message);
        resolve({ type: 'local', status: 'error', error: err.message });
      }
    });
  }

  _discord(payload) {
    return new Promise((resolve) => {
      const url = new URL(this.discordWebhook);
      const data = JSON.stringify({
        username: 'Z-TPK Integrity',
        embeds: [{
          title: `🚨 ${payload.severity} Truth Alteration`,
          color: payload.severity === 'CRITICAL' ? 0xff0000 : payload.severity === 'HIGH' ? 0xff8800 : 0xffcc00,
          fields: [
            { name: 'Truth ID', value: payload.truthId, inline: true },
            { name: 'Similarity', value: `${Math.round(payload.similarity * 100)}%`, inline: true },
            { name: 'Changes', value: String(payload.changeCount), inline: true },
            { name: 'Original', value: payload.preview.original || 'N/A' },
            { name: 'Altered', value: payload.preview.altered || 'N/A' }
          ],
          timestamp: payload.timestamp
        }]
      });

      const req = https.request({
        hostname: url.hostname,
        path: url.pathname + url.search,
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }
      }, (res) => {
        resolve({ type: 'discord', status: res.statusCode === 204 ? 'sent' : 'failed', code: res.statusCode });
      });

      req.on('error', (err) => resolve({ type: 'discord', status: 'error', error: err.message }));
      req.write(data);
      req.end();
    });
  }

  _customPost(payload) {
    return new Promise((resolve) => {
      const url = new URL(this.customEndpoint);
      const data = JSON.stringify(payload);
      const client = url.protocol === 'https:' ? https : http;

      const req = client.request({
        hostname: url.hostname,
        port: url.port,
        path: url.pathname,
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }
      }, (res) => {
        resolve({ type: 'custom', status: res.statusCode === 200 ? 'sent' : 'failed', code: res.statusCode });
      });

      req.on('error', (err) => resolve({ type: 'custom', status: 'error', error: err.message }));
      req.write(data);
      req.end();
    });
  }

  getAlerts(limit = 50) {
    if (!fs.existsSync(this.logFile)) return [];
    try {
      const alerts = JSON.parse(fs.readFileSync(this.logFile, 'utf8'));
      return alerts.slice(-limit);
    } catch (e) {
      return [];
    }
  }
}

module.exports = AlertService;

