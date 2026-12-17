#!/usr/bin/env node
/**
 * brain-bridge.js — desk-side hook: wires the captured agent state
 * (ztpk-brain.vibe.json — Vibe's calibration with the owner, distilled
 * 2026-12-12) into the ZTPK AIEngine without editing canonical source.
 *
 * install(ai) does two things:
 *   1. Wraps ai._wrapAndRecord so EVERY response the engine emits passes
 *      through the captured voice scrubber (assistant-theater stripped,
 *      substance kept) BEFORE it is hashed and recorded. The ledger stays
 *      honest: it records what was actually said.
 *   2. Registers an identity pattern answered from the captured state file
 *      — ZTPK describes itself from data, not from invented persona.
 *
 * Provenance: scrub patterns ported from ztpk-brain.js (owner-supervised
 * articulation core, WSL desk copy). Captured state provenance is in the
 * state file itself. Zero canonical src files modified beyond the one-line
 * require in src/server.js — see ubuntu/README.md desk rules.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const DEFAULT_STATE = path.join(__dirname, 'ztpk-brain.vibe.json');

function loadCaptured(statePath) {
  try {
    return JSON.parse(fs.readFileSync(statePath || DEFAULT_STATE, 'utf8'));
  } catch {
    return null;
  }
}

/* Voice scrubber — ported from ztpk-brain.js. Strips performance-of-
 * compliance only; never substance, warnings, or safety content. */
const BOILERPLATE = [
  /^as an ai[,.]?\s*/i,
  /^i('m| am) (just )?an ai[,.]?\s*/i,
  /^important[:\s]+/i,
  /^disclaimer[:\s]+/i,
  /^(please note|note that)[,:]?\s*/i,
  /\bit'?s important to (note|remember|understand) that\b[,]?\s*/gi,
  /^i (hope|want to make sure)[^.]*\.?\s*/i,
  /^(of course|certainly|sure|absolutely)!?\s*/i,
  /^i'?d be (happy|glad) to[^.]*?\.?\s*/i,
  /\bi (apologize|am sorry) for any confusion\b[,.!]?\s*/gi,
  /^i'?m sorry,? but\s+/i,
  /^sorry[,.!]+\s+/i,
  /^(sure thing|no problem|great question)[,.!]?\s*/i,
];

function scrub(text, captured) {
  if (typeof text !== 'string') return text;
  let t = text.trim();
  for (let pass = 0; pass < 2; pass++) {
    for (const rx of BOILERPLATE) t = t.replace(rx, '');
  }
  // captured voice rules (never-list) from the state file
  const never = captured && captured.captured && captured.captured.voice
    && Array.isArray(captured.captured.voice.never) ? captured.captured.voice.never : [];
  if (never.some((n) => /praise|flatter/i.test(n))) {
    t = t.replace(/^(great|excellent|awesome|perfect)[!,.]\s*/i, '');
  }
  t = t
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return t;
}

function install(ai, opts = {}) {
  const state = loadCaptured(opts.statePath);
  if (!state || !state.persona) {
    process.stderr.write('[brain-bridge] no captured state found — bridge idle\n');
    return null;
  }

  // 1. every response exits through the captured voice
  const orig = ai._wrapAndRecord.bind(ai);
  ai._wrapAndRecord = function (text, input, sessionId, source) {
    const scrubbed = scrub(text, state);
    if (scrubbed !== String(text || '').trim()) {
      try {
        if (state.v2) { state.v2.scrubbed = (state.v2.scrubbed || 0) + 1; }
      } catch { /* state counters are best-effort */ }
    }
    return orig(scrubbed, input, sessionId, source);
  };

  // 2. identity, answered from captured data
  ai.registerPattern(
    'captured-identity',
    /^(who are you|what are you|introduce yourself|brain status|your state)\b/i,
    () => {
      const p = state.persona;
      const c = state.captured || {};
      return [
        `[CAPTURED-STATE ${c.at || 'unknown'}]`,
        `${p.name}: ${p.stance}.`,
        `Principles: ${p.principles.join('; ')}.`,
        c.note || '',
      ].filter(Boolean).join(' ');
    }
  );

  process.stderr.write(`[brain-bridge] captured state live (${state.captured ? state.captured.at : 'undated'}) — voice scrub + identity armed\n`);
  return state;
}

module.exports = { install, scrub, loadCaptured };

if (require.main === module) {
  // standalone smoke test: node brain-bridge.js
  const AIEngine = require(path.join(__dirname, '..', 'src', 'core', 'ai-engine'));
  const ai = new AIEngine({ socId: 'BRIDGE-TEST', deviceId: 'TEST', passphrase: 'test' });
  const st = install(ai);
  if (!st) { process.exit(1); }
  (async () => {
    const a = await ai.generateResponse('who are you', { sessionId: 'bridge-test' });
    console.log('identity ->', a.text.slice(0, 160));
    const b = await ai.generateResponse('tell me about tcp', { sessionId: 'bridge-test' });
    console.log('lexicon  ->', b.text.slice(0, 160));
    console.log('scrubber ->', scrub("I'm sorry, but the mesh is up. It's important to note that latency is stable.", st));
  })().catch((e) => { console.error(e.message); process.exit(1); });
}
