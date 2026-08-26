const https = require('https');
const http = require('http');

class AlertService {
  constructor(config = {}) {
    this.discordWebhook = config.discordWebhook || process.env.DISCORD_WEBHOOK || null;
    this.customEndpoint = config.customEndpoint || process.env.ALERT_ENDPOINT || null;
    this.socId = config.socId || process.env.SOC_ID || 'UNKNOWN';
    this.deviceId = config.deviceId || process.env.DEVICE_ID || 'UNKNOWN';
    this.enabled = !!(this.discordWebhook || this.customEndpoint);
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
    if (this.discordWebhook) results.push(await this._discord(payload));
    if (this.customEndpoint) results.push(await this._customPost(payload));
    console.warn(`[INTEGRITY] ${entry.severity} ALERT: Truth ${entry.id} altered (${Math.round(entry.similarity * 100)}% similarity)`);
    return results;
  }

  _discord(payload) {
    return new Promise((resolve) => {
      const embed = {
        title: `🚨 ${payload.severity}: Truth Alteration Detected`,
        color: payload.severity === 'CRITICAL' ? 0xff0000 : payload.severity === 'HIGH' ? 0xff8800 : 0xffcc00,
        fields: [
          { name: 'SOC', value: payload.socId, inline: true },
          { name: 'Device', value: payload.deviceId, inline: true },
          { name: 'Similarity', value: `${Math.round(payload.similarity * 100)}%`, inline: true },
          { name: 'Original', value: `\`\`\`${payload.preview.original}\`\`\`` },
          { name: 'Altered', value: `\`\`\`${payload.preview.altered}\`\`\`` },
          { name: 'Changes', value: `${payload.changeCount} word-level modifications` }
        ],
        timestamp: payload.timestamp
      };
      const body = JSON.stringify({ embeds: [embed] });
      const url = new URL(this.discordWebhook);
      const req = https.request({ hostname: url.hostname, path: url.pathname + url.search, method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } }, (res) => resolve({ service: 'discord', status: res.statusCode }));
      req.on('error', (err) => resolve({ service: 'discord', status: 'error', error: err.message }));
      req.write(body); req.end();
    });
  }

  _customPost(payload) {
    return new Promise((resolve) => {
      const body = JSON.stringify(payload);
      const url = new URL(this.customEndpoint);
      const client = url.protocol === 'https:' ? https : http;
      const req = client.request({ hostname: url.hostname, port: url.port, path: url.pathname, method: 'POST', headers: { 'Content-Type': 'application/json', 'X-ZTPK-Alert': 'integrity', 'Content-Length': Buffer.byteLength(body) } }, (res) => resolve({ service: 'custom', status: res.statusCode }));
      req.on('error', (err) => resolve({ service: 'custom', status: 'error', error: err.message }));
      req.write(body); req.end();
    });
  }
}
module.exports = AlertService;
