const fs = require('fs');
const path = require('path');

class LearningEngine {
  constructor(config = {}) {
    this.brainFile = path.join(process.cwd(), config.brainFile || 'ztpk-brain.json');
    this.maxHistory = config.maxHistory || 200;
    this.conversations = [];
    this.userProfiles = {};
    this.learnedFacts = [];
    this.corrections = [];
    this.load();
  }

  load() {
    if (fs.existsSync(this.brainFile)) {
      try {
        const data = JSON.parse(fs.readFileSync(this.brainFile, 'utf8'));
        this.conversations = data.conversations || [];
        this.userProfiles = data.userProfiles || {};
        this.learnedFacts = data.learnedFacts || [];
        this.corrections = data.corrections || [];
      } catch (e) {
        console.warn('[LEARN] Brain file corrupt, starting fresh');
      }
    }
  }

  save() {
    const data = {
      conversations: this.conversations.slice(-this.maxHistory),
      userProfiles: this.userProfiles,
      learnedFacts: this.learnedFacts.slice(-100),
      corrections: this.corrections.slice(-50),
      lastSave: new Date().toISOString()
    };
    fs.writeFileSync(this.brainFile, JSON.stringify(data, null, 2));
  }

  record(sessionId, role, text, meta = {}) {
    const entry = { sessionId, role, text, timestamp: Date.now(), ...meta };
    this.conversations.push(entry);
    if (this.conversations.length > this.maxHistory) this.conversations.shift();
    this._updateProfile(sessionId, text, role);
    this.save();
  }

  _updateProfile(sessionId, text, role) {
    if (!this.userProfiles[sessionId]) {
      this.userProfiles[sessionId] = {
        messages: 0, avgLength: 0, technicalDepth: 0,
        formality: 5, topics: [], lastActive: Date.now()
      };
    }
    const p = this.userProfiles[sessionId];
    p.messages++;
    p.lastActive = Date.now();
    p.avgLength = (p.avgLength * (p.messages - 1) + text.length) / p.messages;
    const techTerms = /(quantum|algorithm|encryption|hash|function|variable|compile|entropy)/i;
    if (techTerms.test(text) && role === 'user') p.technicalDepth = Math.min(10, p.technicalDepth + 0.5);
    const casual = /(lol|lmao|nah|yea|sup|gonna|wanna|imo|tbh)/i;
    const formal = /(therefore|however|furthermore|regarding|shall|thus)/i;
    if (casual.test(text) && role === 'user') p.formality = Math.max(0, p.formality - 0.5);
    if (formal.test(text) && role === 'user') p.formality = Math.min(10, p.formality + 0.5);
  }

  getRelevantContext(sessionId, currentInput, maxTurns = 6) {
    const words = currentInput.toLowerCase().split(/\W+/).filter(w => w.length > 3);
    const sessionHistory = this.conversations.filter(c => c.sessionId === sessionId);
    const scored = sessionHistory.slice(-20).map(entry => {
      const entryWords = entry.text.toLowerCase().split(/\W+/);
      const overlap = words.filter(w => entryWords.includes(w)).length;
      return { entry, score: overlap + (entry.role === 'ai' ? 0.5 : 0) };
    });
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, maxTurns).map(s => s.entry);
  }

  detectTeaching(input) {
    const patterns = [
      { regex: /^(remember|learn|note|store)\s+(?:that\s+)?(.+?)\s+(?:is|are|was|were|means?)\s+(.+)/i, type: 'fact' },
      { regex: /^(remember|learn|note|store)\s*[:;]\s*(.+)/i, type: 'raw' },
      { regex: /^(?:you'?re?|that is)\s+(?:wrong|incorrect|not right|false)/i, type: 'correction_trigger' },
      { regex: /^(?:wrong|nope|actually)\s*[,;:]?\s*(.+)/i, type: 'correction' },
      // Desk fix 2026-12-16: bare "explain X" was hijacked into teaching
      // mode before the answer pipeline could run — "explain how the
      // signing key rotates" got a canned TEACHING line instead of an
      // answer. Teach requests now require explicit instruction.
      { regex: /^(?:teach me(?: about)?|explain to me)\s+(.+)/i, type: 'teach_request' }
    ];
    for (const p of patterns) {
      const match = input.match(p.regex);
      if (match) return { type: p.type, match };
    }
    return null;
  }

  learnFact(topic, fact, source = 'user') {
    const entry = {
      topic: topic.toLowerCase().trim(),
      fact: fact.trim(),
      source,
      learnedAt: Date.now(),
      recallCount: 0
    };
    this.learnedFacts.push(entry);
    this.save();
    return entry;
  }

  recordCorrection(wrongTopic, correction, sessionId) {
    this.corrections.push({ wrongTopic, correction, sessionId, timestamp: Date.now() });
    this.save();
  }

  // --- Recall repair (desk fix 2026-12-13) -----------------------------------
  // The old searchLearned required the raw query to be a SUBSTRING of the topic
  // key, so with mangled teaching keys ("no you", "my name") nothing ever
  // matched: 91/91 facts sat at recallCount 0. Facts are the operator's own
  // teachings — match them by token overlap against topic AND fact text.
  static _tokenize(query) {
    const STOP = new Set(['the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been',
      'do', 'does', 'did', 'what', 'who', 'how', 'why', 'when', 'where', 'which',
      'and', 'or', 'of', 'to', 'in', 'on', 'for', 'with', 'that', 'this', 'it',
      'its', 'i', 'me', 'my', 'am', 'at', 'as', 'so', 'if', 'you', 'your', 'u']);
    return query.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/)
      .filter(w => w.length > 1 && !STOP.has(w));
  }

  static _tokenHits(text, tokens) {
    if (!text || !tokens.length) return 0;
    const t = text.toLowerCase();
    let n = 0;
    for (const w of tokens) if (t.includes(w)) n++;
    return n;
  }

  _scoredFacts(query) {
    const tokens = LearningEngine._tokenize(query);
    if (!tokens.length) return [];
    // Length-normalized weights: a pasted code blob stored as a "fact" contains
    // half the dictionary and would outscore every real memory. Short facts
    // (the operator's actual teachings) weigh full; monster blobs get diluted.
    const weight = (text) => Math.min(1, 160 / ((text || '').length || 1));
    return this.learnedFacts
      .filter(f => (f.fact || '').length <= 2000) // paste-debris guard: multi-line paste captured as one "fact" can never be a spoken memory (teaching capture bug — flagged to owner)
      .map(f => ({
        f,
        // operator-taught facts outrank auto-research scraps on ties — doctrine: owner voice first
        score: 2 * LearningEngine._tokenHits(f.topic || '', tokens) * weight(f.topic)
             + LearningEngine._tokenHits(f.fact || '', tokens) * weight(f.fact)
             + (f.source === 'user' ? 0.5 : 0)
      }))
      .filter(x => x.score >= 1)
      .sort((a, b) => b.score - a.score);
  }

  searchLearned(query) {
    const top = this._scoredFacts(query)[0];
    return top ? top.f : null; // the REAL object — callers persist recall bumps
  }

  // Top-N relevant facts for weaving into another response path's answer
  relatedFacts(query, excludeText = '', limit = 2) {
    return this._scoredFacts(query)
      .filter(x => !excludeText || !excludeText.includes(x.f.fact))
      .slice(0, limit)
      .map(x => { this.markRecalled(x.f); return x.f; });
  }

  markRecalled(fact) {
    if (!fact) return;
    fact.recallCount = (fact.recallCount || 0) + 1;
    fact.lastRecalledAt = Date.now();
    if (!this._recallSaveTimer) {
      this._recallSaveTimer = setTimeout(() => {
        this._recallSaveTimer = null;
        try { this.save(); } catch (e) { console.warn('[LEARN] recall save failed:', e.message); }
      }, 5000);
    }
  }
  // ---------------------------------------------------------------------------

  reason(query, knowledgeBase) {
    const allTopics = knowledgeBase.listTopics();
    const learnedTopics = [...new Set(this.learnedFacts.map(f => f.topic))];
    const combined = [...allTopics, ...learnedTopics];
    const matched = [];
    for (const topic of combined) {
      const keywords = topic.split(/\s+/);
      const hits = keywords.filter(kw => query.toLowerCase().includes(kw)).length;
      if (hits > 0) matched.push({ topic, hits });
    }
    matched.sort((a, b) => b.hits - a.hits);
    const topTopics = matched.slice(0, 3).map(m => m.topic);
    if (topTopics.length < 2) return null;
    const facts = [];
    for (const t of topTopics) {
      const kb = knowledgeBase.findRelevant(t);
      const learned = this.learnedFacts.filter(f => f.topic === t);
      if (kb) facts.push({ source: 'kb', topic: t, fact: kb.facts[0] });
      if (learned.length) facts.push({ source: 'learned', topic: t, fact: learned[learned.length - 1].fact });
    }
    if (facts.length < 2) return null;
    let reasoning = `REASONING CHAIN [${topTopics.join(' × ')}]:\n`;
    facts.forEach((f, i) => { reasoning += `  [${i + 1}] ${f.topic.toUpperCase()}: ${f.fact}\n`; });
    reasoning += `  [→] Synthesis: These concepts interconnect through shared principles.`;
    return { reasoning, facts, topics: topTopics };
  }

  adaptStyle(sessionId, baseText) {
    const p = this.userProfiles[sessionId];
    if (!p) return baseText;
    let adapted = baseText;
    if (p.avgLength < 20 && adapted.length > 120) {
      const sentences = adapted.split(/[.!?]\s+/);
      adapted = sentences.slice(0, 2).join('. ') + '.';
    }
    if (p.technicalDepth > 6 && !adapted.includes('hash') && !adapted.includes('algorithm')) {
      adapted += ` [Technical depth: ${Math.floor(p.technicalDepth)}/10]`;
    }
    if (p.formality < 3) {
      adapted = adapted.replace(/Greetings\./i, 'Hey.').replace(/Session preserved\./i, 'Got it, saved.').replace(/operating under sovereign logic/i, 'running sovereign');
    } else if (p.formality > 7) {
      adapted = adapted.replace(/Hey\./i, 'Greetings.').replace(/Got it/i, 'Acknowledged');
    }
    return adapted;
  }

  getStats(sessionId) {
    const p = this.userProfiles[sessionId] || {};
    return {
      messages: p.messages || 0,
      avgLength: Math.round(p.avgLength || 0),
      technicalDepth: Math.round(p.technicalDepth || 0),
      formality: Math.round(p.formality || 5),
      learnedFacts: this.learnedFacts.length,
      corrections: this.corrections.length
    };
  }
}

module.exports = LearningEngine;
