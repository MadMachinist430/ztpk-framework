// recall-fix.js — patch module for the Z-TPK Sovereign Node (fortress / A15)
//
// DIAGNOSIS (observed live over the wire, 2026-12-11):
//   1. `remember that X is Y`  -> LEARNED, sealed to sovereign memory. Write path: PERFECT.
//   2. `who is X?` / `what is X?` minutes later -> "falls outside my current training set".
//      Read path: the stored key X is never matched against the query.
//   3. Same divergence confirmed in the ledger: 4469 entries sealed, `ledgerValid: false`,
//      `integrityStats.checks: 0` — writes succeed, read-back validation fails.
//   One disease: storage keys and retrieval keys never agree.
//
// THE FIX — normalize both sides to a subject key before store AND recall:
//   - lowercase, strip punctuation
//   - strip question scaffolding: "who is", "what is", "what's", "tell me about",
//     "remember that", "is", "the", "a", "an", trailing "?"
//   - what remains is the SUBJECT. Store under subject; recall by subject,
//     with substring fallback both directions.
//
// Drop-in usage: wherever the server currently does knowledgeBase.store/lookup,
// route through subjectKey() and recall(). No schema migration needed if the
// existing store keeps { subject, fact, at } entries — otherwise adapt the two
// marked hook points to the real storage calls.

'use strict';

const STOP = new Set(['who', 'what', 'whats', "what's", 'where', 'when', 'why', 'how',
  'is', 'are', 'was', 'were', 'the', 'a', 'an', 'that', 'this', 'it', 'me',
  'tell', 'about', 'remember', 'do', 'you', 'know', 'of', 'on', 'my']);

function subjectKey(text) {
  if (typeof text !== 'string') return '';
  return text
    .toLowerCase()
    .replace(/[?!.,;:"']/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !STOP.has(w))
    .join(' ')
    .trim();
}

// HOOK 1 — replace the store path: key the entry by subject, keep the raw text.
function teach(store, text, sender) {
  // expected incoming text shape: "remember that X is Y" (per the node's own prompt)
  const m = text.match(/remember that (.+?) is (.+)/i);
  const subject = m ? m[1] : text;
  const fact = m ? m[2] : null;
  const key = subjectKey(subject);
  store.set(key, {
    subject,
    fact: fact || text,
    learnedFrom: sender || 'unknown',
    learnedAt: new Date().toISOString(),
  });
  return { learned: true, key, fact: fact || text };
}

// HOOK 2 — replace the recall path: subject match, then graded fallback.
function recall(store, query) {
  const key = subjectKey(query);
  if (!key) return null;
  if (store.has(key)) return store.get(key);
  // graded fallback: query contains a stored subject, or a stored subject contains the query
  for (const [k, v] of store) {
    if (k.includes(key) || key.includes(k)) return v;
  }
  return null;
}

// LEDGER VALIDATION companion fix — the read-side twin of the same bug.
// The node reports ledgerValid:false with checks:0. Validate on a schedule,
// report the FIRST bad seq, and never mutate history to make validation pass:
function verifyChain(entries) {
  // entries: [{ seq, prev_checksum, event, checksum }]
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    const expected = require('crypto').createHash('sha256')
      .update(JSON.stringify({ seq: e.seq, prev: e.prev_checksum, event: e.event }))
      .digest('hex');
    if (e.checksum !== expected) return { valid: false, badSeq: e.seq, reason: 'checksum mismatch' };
    if (i > 0) {
      const prev = entries[i - 1];
      if (e.seq !== prev.seq + 1) return { valid: false, badSeq: e.seq, reason: 'sequence gap' };
      if (e.prev_checksum !== prev.checksum) return { valid: false, badSeq: e.seq, reason: 'broken chain link' };
    }
  }
  return { valid: true, badSeq: null, count: entries.length };
}

module.exports = { subjectKey, teach, recall, verifyChain };
