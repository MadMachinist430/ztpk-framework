class TruthOssifier {
  constructor(threshold = 0.90) {
    this.threshold = threshold;
    this.knownTruths = new Map();
    this.stats = { checks: 0, alterations: 0 };
  }

  registerTruth(id, text, source = 'user', meta = {}) {
    const hash = this._hash(text);
    this.knownTruths.set(id, { text, hash, timestamp: Date.now(), source, ...meta });
    return { id, hash, registered: true };
  }

  checkAlteration(id, newText) {
    this.stats.checks++;
    const original = this.knownTruths.get(id);
    if (!original) return { known: false, id };

    const diff = this._diff(original.text, newText);
    const isAlteration = diff.similarity < this.threshold;
    if (isAlteration) this.stats.alterations++;

    return {
      known: true, id, isAlteration,
      original: original.text, altered: newText,
      similarity: diff.similarity, changes: diff.changes,
      changeCount: diff.changes.length,
      severity: this._severity(diff.similarity),
      timestamp: Date.now(),
      originalHash: original.hash,
      alteredHash: this._hash(newText)
    };
  }

  _diff(original, altered) {
    const origWords = original.split(/\s+/).filter(w => w.length > 0);
    const altWords = altered.split(/\s+/).filter(w => w.length > 0);
    const changes = [];
    let oi = 0, ai = 0;
    while (oi < origWords.length || ai < altWords.length) {
      if (oi >= origWords.length) { changes.push({ type: 'insert', word: altWords[ai] }); ai++; }
      else if (ai >= altWords.length) { changes.push({ type: 'delete', word: origWords[oi] }); oi++; }
      else if (origWords[oi].toLowerCase() === altWords[ai].toLowerCase()) { oi++; ai++; }
      else if (altWords[ai+1] && origWords[oi].toLowerCase() === altWords[ai+1].toLowerCase()) { changes.push({ type: 'insert', word: altWords[ai] }); ai++; }
      else if (origWords[oi+1] && origWords[oi+1].toLowerCase() === altWords[ai].toLowerCase()) { changes.push({ type: 'delete', word: origWords[oi] }); oi++; }
      else { changes.push({ type: 'replace', from: origWords[oi], to: altWords[ai] }); oi++; ai++; }
    }
    const total = Math.max(origWords.length, altWords.length, 1);
    return { changes, similarity: 1 - (changes.length / total) };
  }

  _severity(sim) {
    if (sim < 0.5) return 'CRITICAL';
    if (sim < 0.75) return 'HIGH';
    if (sim < 0.90) return 'MEDIUM';
    return 'LOW';
  }

  _hash(text) {
    return require('crypto').createHash('sha256').update(text).digest('hex').substring(0, 16);
  }

  getTruth(id) { return this.knownTruths.get(id) || null; }
  getStats() { return { ...this.stats, truthsRegistered: this.knownTruths.size }; }
  listTruths() { return Array.from(this.knownTruths.keys()); }
}
module.exports = TruthOssifier;
