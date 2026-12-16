#!/usr/bin/env node
/**
 * brain-bridge.js — desk-side hook: wires the captured agent state
 * (ztpk-brain.vibe.json — Vibe's calibration with the owner, distilled
 * 2026-12-12) into the ZTPK AIEngine without editing canonical source.
 *
 * Revision 2026-12-14 (owner review pass):
 * - FAIL LOUD: install() now throws if the engine surface changed
 *   (_wrapAndRecord / registerPattern missing). The old code went
 *   silently idle on a renamed private method — the worst failure
 *   mode a voice filter can have.
 * - SIGHUP reload: `kill -HUP <pid>` re-reads the state file.
 *   Validate-then-swap: a corrupt file can NEVER replace a good one;
 *   a failed reload is a log line, old state keeps running.
 * - Scrub permission slip: filler only, never substance. A length
 *   guard reverts any scrub that eats more than 65% of a substantive
 *   reply (protects "Important: ..." / "Disclaimer: ..." content).
 * - Identity answers re-read live state and are length-bounded.
 * - Stats: one flat object, dumped on exit. No watchers, no timers,
 *   no dependencies. RAM cost of reload = one JSON parse of a KB-size
 *   file; the old state becomes garbage immediately after the swap.
 *
 * BEHAVIOR CHANGE: previously a missing/bad state file made install()
 * return null (bridge silently idle). It now THROWS at boot. Silent
 * idle was the bug.
 *
 * Hotfix 2026-12-14 (desk review, engine-verified):
 * - Label-only strips (/^important/, /^disclaimer/, /^(please note|note
 *   that)/) removed: they ate a real warning's label while the guard
 *   stayed silent — a label loss is far under the 65% threshold, so
 *   the guard structurally cannot backstop them.
 * - BOILERPLATE reordered: specific openers ("sure thing") before
 *   generic (/^(of course|certainly|sure|absolutely)/), which used to
   * leave a dangling "thing!" after a "Sure thing!" opener.
 *
 * Provenance: scrub patterns ported from ztpk-brain.js (owner-supervised
 * articulation core, WSL desk copy). Zero canonical src files modified
 * beyond the one-line require in src/server.js — see ubuntu/README.md.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const DEFAULT_STATE = path.join(__dirname, 'ztpk-brain.vibe.json');
const DEFAULT_FACTS = path.join(__dirname, 'brain-facts.json');
const EXPECTED_FORMAT = 'ztpk-brain/1';

/* ------------------------------------------------------------------ */
/* Mutable live state. Closures below read `captured` at CALL time,   */
/* not the value present at install time — this is what makes SIGHUP  */
/* swap work. Never cache `captured.persona` into another const.      */
/* ------------------------------------------------------------------ */
let captured = null;

const stats = {
  scrubbed: 0,
  identityHits: 0,
  reloads: 0,
  reloadFailures: 0,
  factsSynced: 0,      // lifetime count of facts pushed/updated into the learning engine
  factsSyncAdds: 0,
  factsSyncUpdates: 0,
  lastFactsSync: null,
};

/* The armed engine + facts path, kept so a SIGHUP state swap can also
 * re-sync facts without install() running twice (idempotence guard). */
let armedEngine = null;
let armedFactsPath = null;

/* ------------------------------------------------------------------ */
/* State loading                                                      */
/* ------------------------------------------------------------------ */

/* Lenient raw loader (exported for compat). Returns null on any error. */
function loadCaptured(statePath) {
  try {
    return JSON.parse(fs.readFileSync(statePath || DEFAULT_STATE, 'utf8'));
  } catch {
    return null;
  }
}

/* Strict loader: throws with a REASON. Structure is enforced.
 * Format is opt-in: if the state file carries v2.format it must match;
 * if absent we warn once so the 2026-12-12 file keeps working. Add
 *   "v2": { "format": "ztpk-brain/1", ... }
 * to ztpk-brain.vibe.json to turn the warning into a hard gate. */
function loadValidated(statePath) {
  const s = loadCaptured(statePath);
  if (!s) throw new Error('state file unreadable or not valid JSON');
  if (!s.persona || typeof s.persona.name !== 'string' ||
      typeof s.persona.stance !== 'string') {
    throw new Error('state.persona.{name,stance} missing or wrong type');
  }
  if (!Array.isArray(s.persona.principles)) s.persona.principles = [];
  const fmt = s.v2 && s.v2.format;
  if (fmt && fmt !== EXPECTED_FORMAT) {
    throw new Error(`state format "${fmt}" != "${EXPECTED_FORMAT}" — refusing to load`);
  }
  if (!fmt) {
    process.stderr.write(
      '[brain-bridge] note: state file has no v2.format; add ' +
      '"v2":{"format":"ztpk-brain/1"} to enable format gating\n'
    );
  }
  return s;
}

/* Read → validate → swap. If validation throws, `captured` is untouched
 * and the old personality keeps answering. Peak memory is one parse of
 * a kilobyte-size JSON; the pre-swap state is collectible immediately. */
function swapState(statePath) {
  const next = loadValidated(statePath || DEFAULT_STATE);
  captured = next; // old state unreachable from here on
  stats.reloads++;
  if (armedEngine && next.persona) {
    armedEngine.capturedPersona = {
      name: next.persona.name,
      stance: next.persona.stance,
      principles: next.persona.principles,
    };
  }
  /* Re-sync the facts channel too: the owner (or the strapped-in agent)
   * may have edited brain-facts.json alongside the state file. */
  if (armedEngine && armedFactsPath) {
    try {
      const sync = syncFacts(armedEngine, loadFacts(armedFactsPath));
      process.stderr.write(
        `[brain-bridge] facts re-sync on swap: +${sync.added} new, ~${sync.updated} updated\n`
      );
    } catch (e) {
      process.stderr.write(`[brain-bridge] facts re-sync FAILED (state swap kept): ${e.message}\n`);
    }
  }
  process.stderr.write(
    `[brain-bridge] state swapped (captured ${(next.captured && next.captured.at) || 'undated'})\n`
  );
}

function armReload() {
  process.on('SIGHUP', () => {
    try {
      swapState();
    } catch (e) {
      stats.reloadFailures++;
      process.stderr.write(`[brain-bridge] reload failed: ${e.message} — keeping old state\n`);
    }
  });
}

/* ------------------------------------------------------------------ */
/* Voice scrubber                                                     */
/* ------------------------------------------------------------------ */

/* PERMISSION SLIP: this list may only ever remove PERFORMANCE OF
 * COMPLIANCE — throat-clearing, assistant-theater, empty reassurance.
 * It may never remove warnings, refusals, numbers, dates, or facts.
 * Add a pattern here only if deleting it cannot change what the human
 * learns. When in doubt, leave it in; the guard below is the backstop.
 */
const BOILERPLATE = [
  /^as an ai[,.]?\s*/i,
  /^i('m| am) (just )?an ai[,.]?\s*/i,
  /\bit'?s important to (note|remember|understand) that\b[,]?\s*/gi,
  /^i (hope|want to make sure)[^.]*\.?\s*/i,
  /* More-specific openers BEFORE the generic ones: /^(sure)/ would eat
   * "Sure " out of "Sure thing!" and leave a dangling "thing!". */
  /^(sure thing|no problem|great question)[,.!]?\s*/i,
  /^(of course|certainly|absolutely)!?\s*/i,
  /^i'?d be (happy|glad) to[^.]*?\.?\s*/i,
  /\bi (apologize|am sorry) for any confusion\b[,.!]?\s*/gi,
  /* /^sorry[,.!]+\s+/i REMOVED (2026-12-14): a bare "Sorry —" can lead a
   * real caution ("Sorry — that command will destroy the partition."),
   * and the 65% guard cannot backstop a short loss. Same class as the
   * label-strip removal above: substance, not theater. */
  /* Label-only strips REMOVED (2026-12-14 hotfix): /^(important|disclaimer)[:\s]+/
   * ate a REAL WARNING'S LABEL while its body survived — the length guard
   * never fires on an 11-char loss, so it cannot backstop these. A warning
   * label is substance, not performance-of-compliance. If a true theater
   * label ever needs stripping, do it with a pattern that requires the
   * rest of the sentence to be empty filler. */
];

function tidy(t) {
  return t
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function scrub(text, state) {
  if (typeof text !== 'string') return text;
  const original = text.trim();
  let t = original;
  for (let pass = 0; pass < 2; pass++) {
    for (const rx of BOILERPLATE) t = t.replace(rx, '');
  }
  const live = state || captured;
  const never = live && live.captured && live.captured.voice && Array.isArray(live.captured.voice.never)
    ? live.captured.voice.never : [];
  if (never.some((n) => /praise|flatter/i.test(n))) {
    t = t.replace(/^(great|excellent|awesome|perfect)[!,.]\s*/i, '');
  }
  t = tidy(t);
  /* Guard: on any substantive reply (40+ chars), if scrubbing removed
   * more than ~65%, we ate something that wasn't filler. Revert. */
  if (original.length >= 40 && t.length < original.length * 0.35) {
    return original;
  }
  return t;
}

/* ------------------------------------------------------------------ */
/* Brain-facts channel: how the strapped-in agent (Vibe/captured      */
/* state) teaches the chat agent. A flat JSON file of {topic, fact}   */
/* pairs. loadFacts is strict when the file EXISTS (bad JSON throws — */
/* FAIL LOUD doctrine); an absent file is a one-line note, not a      */
/* crash, so identity/voice still arm on a fresh clone.               */
/* ------------------------------------------------------------------ */
function loadFacts(factsPath) {
  if (!fs.existsSync(factsPath)) {
    process.stderr.write(`[brain-bridge] no facts file at ${factsPath} — brain->agent learning channel idle\n`);
    return [];
  }
  const parsed = JSON.parse(fs.readFileSync(factsPath, 'utf8'));
  const arr = Array.isArray(parsed) ? parsed : parsed.facts;
  if (!Array.isArray(arr)) throw new Error(`facts file ${factsPath}: expected an array of {topic, fact} or {facts:[...]}`);
  const clean = [];
  for (const f of arr) {
    if (!f || typeof f.topic !== 'string' || typeof f.fact !== 'string' ||
        !f.topic.trim() || !f.fact.trim()) {
      throw new Error(`facts file ${factsPath}: malformed entry ${JSON.stringify(f).slice(0, 80)}`);
    }
    clean.push({ topic: f.topic, fact: f.fact });
  }
  return clean;
}

/* Upsert facts into the engine's learning module. Rules:
 *  - never touches or removes a user-taught fact;
 *  - same topic+fact already present (any source) -> skip;
 *  - same topic already from 'brain' -> update fact text in place;
 *  - same topic from 'user' with different text -> ADD the brain fact
 *    alongside (searchLearned ranks user-voice higher via its bonus);
 *  - otherwise append a new source:'brain' fact.
 * One save() per sync, only when something changed. */
function syncFacts(ai, facts) {
  if (!ai || !ai.learning || typeof ai.learning.learnFact !== 'function') {
    process.stderr.write('[brain-bridge] engine has no learning module — facts sync skipped\n');
    return { added: 0, updated: 0, skipped: 0 };
  }
  const store = ai.learning.learnedFacts;
  let added = 0, updated = 0, skipped = 0, changed = false;
  for (const { topic, fact } of facts) {
    const t = topic.toLowerCase().trim();
    const f = fact.trim();
    const exact = store.find(e => e.topic === t && e.fact === f);
    if (exact) { skipped++; continue; }
    const sameTopicBrain = store.find(e => e.topic === t && e.source === 'brain');
    if (sameTopicBrain) {
      sameTopicBrain.fact = f;
      sameTopicBrain.learnedAt = Date.now();
      updated++; changed = true;
    } else {
      store.push({ topic: t, fact: f, source: 'brain', learnedAt: Date.now(), recallCount: 0 });
      added++; changed = true;
    }
  }
  if (changed) {
    ai.learning.save();
    stats.factsSynced += added + updated;
    stats.factsSyncAdds += added;
    stats.factsSyncUpdates += updated;
    stats.lastFactsSync = new Date().toISOString();
  }
  return { added, updated, skipped };
}

/* ------------------------------------------------------------------ */
/* Install                                                            */
/* ------------------------------------------------------------------ */
function install(ai, opts = {}) {
  /* FAIL LOUD: these are private engine methods. If a dependency bump
   * renames them we want a boot crash with a clear message, not a
   * silently unfiltered agent. Long-term the fix is an upstream
   * onBeforeRecord hook; until then, pin the engine version. */
  if (!ai || typeof ai._wrapAndRecord !== 'function') {
    throw new Error('[brain-bridge] engine surface changed: _wrapAndRecord missing — refusing silent install');
  }
  if (typeof ai.registerPattern !== 'function') {
    throw new Error('[brain-bridge] engine surface changed: registerPattern missing — refusing silent install');
  }
  /* Idempotence guard: stacking the wrapper (hot reload, repeated install)
   * double-scrubs and double-counts. */
  if (ai.__brainBridgeArmed) {
    process.stderr.write('[brain-bridge] already armed on this engine — skipping re-install\n');
    return captured;
  }
  ai.__brainBridgeArmed = true;

  const statePath = path.resolve(opts.statePath || DEFAULT_STATE);
  captured = loadValidated(statePath); // throws at boot if state is bad
  const state = captured;
  armReload();

  /* Expose live persona to the engine seam (provider.js reads
   * ai.capturedPersona when building the local-model prompt). */
  ai.capturedPersona = {
    name: state.persona.name,
    stance: state.persona.stance,
    principles: state.persona.principles,
  };

  /* Brain->agent learning channel: facts flow from the strapped-in
   * agent into the chat agent's learning engine. armedEngine keeps the
   * ref so every SIGHUP state swap re-syncs without re-install. */
  armedEngine = ai;
  armedFactsPath = path.resolve(opts.factsPath || DEFAULT_FACTS);
  const facts = loadFacts(armedFactsPath);
  const sync = syncFacts(ai, facts);
  process.stderr.write(
    `[brain-bridge] facts sync: +${sync.added} new, ~${sync.updated} updated, ` +
    `${sync.skipped} already known (source: brain)\n`
  );

  process.on('exit', () => {
    process.stderr.write(`[brain-bridge] stats: ${JSON.stringify(stats)}\n`);
  });

  /* 1. every response exits through the captured voice.
   * LEDGER NOTE: we record the EMITTED (post-scrub) text — the ledger
   * reflects what the human actually saw. The RAW first draft is not
   * preserved here; if audit ever needs it, thread it through as an
   * extra field rather than hash-then-alter. */
  const orig = ai._wrapAndRecord.bind(ai);
  ai._wrapAndRecord = function (text, input, sessionId, source) {
    const raw = typeof text === 'string' ? text : '';
    const emitted = scrub(raw, captured);
    if (emitted !== raw.trim()) stats.scrubbed++;
    return orig(emitted, input, sessionId, source);
  };

  /* 2. identity, answered from LIVE captured data — re-reads `captured`
   * so a SIGHUP swap takes effect on the next question, not next boot. */
  ai.registerPattern(
    'captured-identity',
    /^(who are you|what are you|introduce yourself|brain status|your state)\b/i,
    () => {
      stats.identityHits++;
      const s = captured;
      if (!s || !s.persona) return '[brain-bridge] no captured state live';
      const p = s.persona;
      const c = s.captured || {};
      const principles = p.principles.slice(0, 6).join('; ');
      const answer = [
        `[CAPTURED-STATE ${c.at || 'unknown'}]`,
        `${p.name}: ${p.stance}.`,
        principles ? `Principles: ${principles}.` : '',
        c.note || '',
      ].filter(Boolean).join(' ');
      return answer.length > 600 ? answer.slice(0, 597) + '…' : answer;
    }
  );

  process.stderr.write(
    `[brain-bridge] captured state live (${state.captured ? state.captured.at : 'undated'}) — ` +
    `voice scrub + identity armed; SIGHUP reloads state\n`
  );
  return state;
}

module.exports = { install, scrub, loadCaptured, swapState, loadFacts, syncFacts, EXPECTED_FORMAT };

/* ------------------------------------------------------------------ */
/* Standalone smoke test: node brain-bridge.js                        */
/* Engine path overridable: ZTPK_ENGINE_PATH=/abs/path/to/ai-engine   */
/* ------------------------------------------------------------------ */
if (require.main === module) {
  const enginePath = process.env.ZTPK_ENGINE_PATH ||
    path.join(__dirname, '..', 'src', 'core', 'ai-engine');
  const AIEngine = require(enginePath);
  /* Isolated learning store: LearningEngine persists to ztpk-brain.json
   * in CWD, so chdir into a temp dir — never touch the live brain. */
  const os = require('os');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ztpk-bridge-test-'));
  const prevCwd = process.cwd();
  process.chdir(tmp);
  const LearningEngine = require(path.join(enginePath, '..', '..', 'learning', 'learning-engine'));
  const learning = new LearningEngine();
  const ai = new AIEngine({ socId: 'BRIDGE-TEST', deviceId: 'TEST', passphrase: 'test', learningEngine: learning });
  process.chdir(prevCwd);
  let st;
  try {
    st = install(ai);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
  (async () => {
    const a = await ai.generateResponse('who are you', { sessionId: 'bridge-test' });
    console.log('identity ->', a.text.slice(0, 160));
    const b = await ai.generateResponse('tell me about tcp', { sessionId: 'bridge-test' });
    console.log('lexicon ->', b.text.slice(0, 160));
    /* Brain->agent nerve: a fact only the strapped-in agent knows must
     * now surface from the learning engine. */
    const hit = learning.searchLearned('zero tolerance physical kernel');
    console.log('brain-fact recall ->', hit && hit.fact ? hit.fact.slice(0, 120) : '(MISS)');
    const dup = syncFacts(ai, loadFacts(armedFactsPath));
    console.log('idempotence ->', `+${dup.added} new, ~${dup.updated} updated (must be 0/0)`);
    console.log('scrubber ->', scrub(
      "I'm sorry, but the mesh is up. It's important to note that latency is stable.", st
    ));
    /* Guard demo: this one must come back UNTOUCHED, label intact. */
    console.log('guard ->', scrub(
      'Important: the signing key rotates tonight. Do not pin the old fingerprint; verify the new one out of band before the maintenance window closes.', st
    ));
  })().catch((e) => { console.error(e.message); process.exit(1); });
}
