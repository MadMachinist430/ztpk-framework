const fs = require('fs');
const path = require('path');

class WallOfShame {
  constructor(file = 'ztpk-shame.json') {
    this.file = path.join(process.cwd(), file);
    this.entries = [];
    this.load();
  }
  load() { if (fs.existsSync(this.file)) { try { this.entries = JSON.parse(fs.readFileSync(this.file, 'utf8')); } catch(e){ this.entries = []; } } }
  save() { fs.writeFileSync(this.file, JSON.stringify(this.entries.slice(-500), null, 2)); }
  addEntry(data) {
    const entry = { id: `shame-${Date.now()}-${Math.random().toString(36).substr(2,5)}`, ...data, recordedAt: new Date().toISOString() };
    this.entries.push(entry); this.save(); return entry;
  }
  getEntries(filter = null, limit = 50) {
    let result = [...this.entries].reverse();
    if (filter) result = result.filter(e => e.severity === filter || e.id?.includes(filter) || e.original?.toLowerCase().includes(filter.toLowerCase()));
    return result.slice(0, limit);
  }
  getStats() {
    const bySeverity = {}; this.entries.forEach(e => { bySeverity[e.severity] = (bySeverity[e.severity]||0)+1; });
    return { total: this.entries.length, bySeverity, latest: this.entries[this.entries.length-1]?.recordedAt || null };
  }
  clear() { this.entries = []; this.save(); }
}
module.exports = WallOfShame;
