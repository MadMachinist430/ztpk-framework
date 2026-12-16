#!/usr/bin/env node
/**
 * edge-helper.js — Vibe's local helper: edge model on Ollama (llama3.2:1b
 * default — see below), voiced by the ZTPK articulation core using the
 * captured brain state (ztpk-brain.vibe.json).
 *
 * Model bake-off on this box (2026-12-12): llama3.2:1b clean and on-voice;
 * qwen2.5:0.5b fast but parrots persona theater ("voice of Alibaba Cloud");
 * dolphin-phi 1.6GB swaps on a 3.8GB host and times out. qwen stays
 * available for cheap drafts via --model.
 *
 * Chain: question -> ZtpkBrain._prompt (captured persona + voice rules)
 *        -> Ollama (qwen2.5:0.5b, local, owned) -> scrubber -> stdout.
 * The scrubber still guards the exit; a 0.5B model does not get the last word.
 *
 * Usage:
 *   node edge-helper.js "question"                — chat intent, scrubbed text
 *   node edge-helper.js "status" --intent status  — other intents supported
 *   node edge-helper.js "..." --model qwen2.5:0.5b — swap the edge model
 *   node edge-helper.js "..." --dry               — print mesh envelope instead
 *
 * Requires `ollama serve` running (127.0.0.1:11434).
 */

'use strict';

const { ZtpkBrain } = require('./ztpk-brain');

const args = process.argv.slice(2);
const flags = {};
const positional = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--intent') flags.intent = args[++i];
  else if (args[i] === '--model') flags.model = args[++i];
  else if (args[i] === '--dry') flags.dry = true;
  else positional.push(args[i]);
}
const question = positional.join(' ').trim();
if (!question) {
  process.stderr.write('usage: node edge-helper.js "question" [--intent chat] [--model qwen2.5:0.5b] [--dry]\n');
  process.exit(1);
}

const brain = new ZtpkBrain({
  statePath: require('path').join(__dirname, 'ztpk-brain.vibe.json'),
  model: flags.model || process.env.ZTPK_MODEL || 'llama3.2:1b',
});

brain.load().then(async () => {
  const t0 = Date.now();
  const out = await brain.speak({
    intent: flags.intent || 'chat',
    ctx: { question, from: 'vibe-wsl-01' },
  });
  const ms = Date.now() - t0;
  if (flags.dry) {
    process.stdout.write(JSON.stringify(out.event, null, 2) + '\n');
  } else {
    process.stdout.write(out.text + '\n');
    process.stderr.write(`[edge-helper] ${brain.model} | ${ms}ms | tone ${out.tone}\n`);
  }
}).catch((e) => {
  process.stderr.write('[edge-helper] fatal: ' + e.message + '\n');
  process.exit(1);
});
