const https = require('https');

class GitHubSync {
  constructor(config = {}) {
    this.token = config.token || process.env.GITHUB_TOKEN || null;
    this.repo = config.repo || process.env.GITHUB_REPO || null; // format: "owner/repo"
    this.filePath = config.filePath || 'blacklist.json';
    this.branch = config.branch || 'main';
    this.enabled = !!(this.token && this.repo);
  }

  async syncEntry(entry) {
    if (!this.enabled) return { status: 'disabled' };
    
    try {
      // 1. Get current file SHA
      const current = await this._getFile();
      let blacklist = { entries: [], lastUpdated: new Date().toISOString() };
      if (current.content) {
        blacklist = JSON.parse(Buffer.from(current.content, 'base64').toString('utf8'));
      }

      // 2. Append entry
      blacklist.entries.push({
        id: entry.id,
        severity: entry.severity,
        platform: entry.platform || 'unknown',
        user: entry.user || 'unknown',
        originalHash: entry.originalHash,
        alteredHash: entry.alteredHash,
        similarity: entry.similarity,
        timestamp: entry.recordedAt || new Date().toISOString(),
        reporterSoc: entry.socId || process.env.SOC_ID || 'unknown',
        reporterDevice: `****${(process.env.DEVICE_ID || 'unknown').slice(-4)}`
      });
      
      // Keep last 1000
      if (blacklist.entries.length > 1000) blacklist.entries = blacklist.entries.slice(-1000);
      blacklist.lastUpdated = new Date().toISOString();

      // 3. Commit updated file
      const content = Buffer.from(JSON.stringify(blacklist, null, 2)).toString('base64');
      const result = await this._putFile(content, current.sha);
      return { status: 'synced', sha: result.content?.sha };
    } catch (err) {
      console.error('[GITHUB] Sync failed:', err.message);
      return { status: 'error', error: err.message };
    }
  }

  _api(path, method = 'GET', body = null) {
    return new Promise((resolve, reject) => {
      const options = {
        hostname: 'api.github.com',
        path: `/repos/${this.repo}/contents/${this.filePath}?ref=${this.branch}`,
        method,
        headers: {
          'Authorization': `token ${this.token}`,
          'User-Agent': 'Z-TPK-Integrity-Agent',
          'Accept': 'application/vnd.github.v3+json',
          'Content-Type': 'application/json'
        }
      };
      if (method === 'PUT') options.path = `/repos/${this.repo}/contents/${this.filePath}`;

      const req = https.request(options, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try { resolve(JSON.parse(data)); } catch(e) { resolve({ raw: data }); }
        });
      });
      req.on('error', reject);
      if (body) req.write(JSON.stringify(body));
      req.end();
    });
  }

  _getFile() { return this._api('GET'); }
  
  _putFile(content, sha) {
    return this._api('PUT', null, {
      message: `Z-TPK: Blacklist update ${new Date().toISOString()}`,
      content,
      sha,
      branch: this.branch
    });
  }
}
module.exports = GitHubSync;
