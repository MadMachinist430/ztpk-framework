/**
 * provider.js — the engine seam (Nyx ladder rung: give the chat agent a brain engine)
 *
 * Wires an external model (Ollama local-first, per owner doctrine) into
 * generateResponse() WITHOUT bypassing the one door: the AIEngine calls
 * this at the fallback point, and whatever the provider says still flows
 * through _wrapAndRecord -> brain-bridge scrubber -> ledger. No provider
 * text ever skips personality or audit.
 *
 * Config via env:
 *   ZTPK_PROVIDER=ollama          (only 'ollama' supported; anything else = disabled)
 *   OLLAMA_URL=http://127.0.0.1:11434
 *   ZTPK_PROVIDER_MODEL=qwen2.5   (fallback: dolphin-phi, then llama3.2)
 *
 * Design rules:
 *   - FAIL SOFT: any provider error returns null and the deterministic
 *     core answers. A dead engine never makes the agent mute.
 *   - Timeout bound (default 120s — this box is an HDD; first model
 *     load takes minutes). A hung engine never hangs the node forever.
 *   - Memory-aware: learned facts are injected as context so the engine
 *     answers AS the node, with the operator's ground in the prompt.
 *   - No API keys, no cloud. Local-first is doctrine, not preference.
 */
'use strict';

const http = require('http');

const PROVIDER = process.env.ZTPK_PROVIDER || '';
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://127.0.0.1:11434';
const MODEL_CHAIN = (process.env.ZTPK_PROVIDER_MODEL || 'qwen2.5,dolphin-phi,llama3.2')
  .split(',').map(s => s.trim()).filter(Boolean);
const TIMEOUT_MS = parseInt(process.env.ZTPK_PROVIDER_TIMEOUT_MS || '120000', 10);

let lastError = null;
let enabled = PROVIDER === 'ollama';

function status() {
  return { enabled, provider: PROVIDER || 'none', url: OLLAMA_URL, models: MODEL_CHAIN, lastError };
}

function post(path, body, timeoutMs) {
  return new Promise((resolve, reject) => {
    const u = new URL(OLLAMA_URL + path);
    const data = JSON.stringify(body);
    const req = http.request(
      { hostname: u.hostname, port: u.port || 11434, path: u.pathname, method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) },
        timeout: timeoutMs },
      res => {
        let buf = '';
        res.on('data', c => { buf += c; });
        res.on('end', () => {
          if (res.statusCode !== 200) return reject(new Error(`HTTP ${res.statusCode}: ${buf.slice(0, 200)}`));
          try { resolve(JSON.parse(buf)); } catch (e) { reject(e); }
        });
      }
    );
    req.on('timeout', () => { req.destroy(new Error(`timeout ${timeoutMs}ms`)); });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

/**
 * Try to answer `input` with the local engine. Returns a string or null.
 * @param {string} input normalized user input
 * @param {object} opts { facts: [{topic,fact}], persona: {name,stance} }
 */
async function answer(input, opts = {}) {
  lastError = null;
  if (!enabled) return null;
  const lines = [];
  const p = opts.persona;
  if (p && p.name) lines.push(`You are ${p.name}: ${p.stance || ''}`);
  if (p && Array.isArray(p.principles)) lines.push(`Principles: ${p.principles.slice(0, 4).join('; ')}`);
  if (Array.isArray(opts.facts) && opts.facts.length) {
    lines.push('Ground you know about the operator (trust these over your own priors):');
    for (const f of opts.facts) lines.push(`- ${f.topic}: ${f.fact}`);
  }
  lines.push(`Answer briefly, in character, no filler or disclaimers. The operator says:\n${input}`);
  const prompt = lines.join('\n');

  for (const model of MODEL_CHAIN) {
    try {
      const res = await post('/api/generate', {
        model, prompt, stream: false,
        options: { temperature: 0.7, num_predict: 300 },
      }, TIMEOUT_MS);
      const text = (res.response || '').trim();
      if (text) return text;
      lastError = new Error(`model ${model} returned empty`);
    } catch (e) {
      lastError = e;
      // model missing / engine down -> try next in chain
    }
  }
  return null;
}

module.exports = { answer, status, get lastError() { return lastError; } };
