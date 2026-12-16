const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const GENESIS_HASH = '0000000000000000000000000000000000000000000000000000000000000000';

class SecureLedger {
  constructor(logFile = 'ztpk-ledger.chain') {
    this.logFile = path.join(process.cwd(), logFile);
    this.chain = [];
    this.load();
  }

  computeHash(prevHash, data, timestamp) {
    const payload = `${prevHash}|${JSON.stringify(data)}|${timestamp}`;
    return crypto.createHash('sha256').update(payload).digest('hex');
  }

  load() {
    if (!fs.existsSync(this.logFile)) return;
    const lines = fs.readFileSync(this.logFile, 'utf8').split('\n');
    this.chain = [];
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const [hash, ...rest] = line.split(' ');
        const payload = rest.join(' ');
        const [prevHash, dataJson, timestamp] = payload.split('|');
        this.chain.push({ hash, prevHash, data: JSON.parse(dataJson), timestamp: Number(timestamp) });
      } catch (e) {
        console.warn('[LEDGER] Skipping corrupted entry');
      }
    }
  }

  save() {
    const lines = this.chain.map(entry => {
      const payload = `${entry.prevHash}|${JSON.stringify(entry.data)}|${entry.timestamp}`;
      return `${entry.hash} ${payload}`;
    });
    fs.writeFileSync(this.logFile, lines.join('\n') + (lines.length ? '\n' : ''));
  }

  addEntry(data) {
    const sanitizedData = JSON.parse(JSON.stringify(data, (key, value) => {
      if (typeof value === 'string') return value.replace(/\n/g, '\\n').replace(/\r/g, '\\r');
      return value;
    }));
    const prevHash = this.getLatestHash();
    const timestamp = Date.now();
    const hash = this.computeHash(prevHash, sanitizedData, timestamp);
    const entry = { hash, prevHash, data: sanitizedData, timestamp };
    this.chain.push(entry);
    this.save();
    return entry;
  }

  verifyChain() {
    let prevHash = GENESIS_HASH;
    for (let i = 0; i < this.chain.length; i++) {
      const entry = this.chain[i];
      if (entry.prevHash !== prevHash) {
        return { valid: false, brokenAt: i, reason: 'Hash linkage broken' };
      }
      const expectedHash = this.computeHash(entry.prevHash, entry.data, entry.timestamp);
      if (entry.hash !== expectedHash) {
        return { valid: false, brokenAt: i, reason: 'Data tampered' };
      }
      prevHash = entry.hash;
    }
    return { valid: true, entries: this.chain.length };
  }

  getEntries(filter = null) {
    if (!filter) return [...this.chain];
    return this.chain.filter(e => JSON.stringify(e.data).includes(filter));
  }

  getLatestHash() {
    if (this.chain.length === 0) return GENESIS_HASH;
    return this.chain[this.chain.length - 1].hash;
  }

  getLatestHash() {
    if (this.chain.length === 0) return GENESIS_HASH;
    return this.chain[this.chain.length - 1].hash;
  }

  getStats() {
    return { total: this.chain.length };
  }
}

module.exports = SecureLedger;
