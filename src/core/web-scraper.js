const https = require('https');
const http = require('http');

class WebScraper {
  constructor(config = {}) {
    this.cache = new Map();
    this.cacheTTL = config.cacheTTL || 3600000;
    this.timeout = config.timeout || 8000;
    this.userAgent = 'Z-TPK-Sovereign-Agent/1.0';
  }
  fetch(url) {
    return new Promise((resolve, reject) => {
      const cached = this.cache.get(url);
      if (cached && Date.now() - cached.time < this.cacheTTL) return resolve(cached.data);
      const client = url.startsWith('https') ? https : http;
      const urlObj = new URL(url);
      const req = client.get({ hostname: urlObj.hostname, path: urlObj.pathname + urlObj.search, port: urlObj.port || (url.startsWith('https') ? 443 : 80), headers: { 'User-Agent': this.userAgent, 'Accept': 'text/html,application/json' } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) return resolve(this.fetch(res.headers.location));
        if (res.statusCode !== 200) return reject(new Error(`HTTP ${res.statusCode}`));
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => { this.cache.set(url, { data, time: Date.now() }); resolve(data); });
      });
      req.on('error', reject);
      req.setTimeout(this.timeout, () => { req.destroy(); reject(new Error('Timeout')); });
    });
  }
  async searchWikipedia(query) {
    try {
      const raw = await this.fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query)}`);
      const data = JSON.parse(raw);
      if (data.type === 'disambiguation') return { found: false, type: 'disambiguation', suggestion: 'Multiple topics match. Try a more specific query.' };
      return { found: true, title: data.title, extract: data.extract, description: data.description, url: data.content_urls?.desktop?.page };
    } catch (e) { return { found: false, error: e.message }; }
  }
  stripHtml(html) {
    return html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  async fetchText(url) { return this.stripHtml(await this.fetch(url)).substring(0, 3000); }
  async research(query) {
    const wiki = await this.searchWikipedia(query);
    if (wiki.found) return { source: 'wikipedia', topic: wiki.title, answer: wiki.extract, url: wiki.url, confidence: 'high' };
    return { source: 'none', topic: query, answer: null, confidence: 'none' };
  }
}
module.exports = WebScraper;
