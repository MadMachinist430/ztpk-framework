// ztpk-sms.js — sovereign SMS channel for the Z-TPK mesh.
// Drafted by Qwen (qwen2.5:0.5b) under Vibe supervision; supervisor fixed
// the async-executor syntax, the execFile arg-splitting, and added JSON
// parsing for termux-sms-list. Zero npm dependencies.
//
// Wraps Termux:API — runs on the fortress (A15/Termux), NOT on the WSL box.
//   send(to, text)  -> Promise; termux-sms-send -n <to> <text>
//   list(count)     -> Promise; termux-sms-list -l <count>, parsed JSON
// Mesh-friendly: every result resolves into a plain object, ready to be
// sealed or articulated by the brain.

'use strict';

const { execFile } = require('child_process');

const SEND_CMD = 'termux-sms-send';
const LIST_CMD = 'termux-sms-list';

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { timeout: 15000 }, (err, stdout, stderr) => {
      if (err) return reject(new Error(`${cmd} failed: ${err.message}${stderr ? ' | ' + stderr.trim() : ''}`));
      resolve(stdout);
    });
  });
}

async function send(to, text) {
  if (!to || !text) throw new Error('send requires (to, text)');
  await run(SEND_CMD, ['-n', String(to), String(text)]);
  return { ok: true, to, text, channel: 'sms', at: new Date().toISOString() };
}

async function list(count = 10) {
  const out = await run(LIST_CMD, ['-l', String(count)]);
  let messages = out;
  try { messages = JSON.parse(out); } catch { /* keep raw stdout */ }
  return { ok: true, count, messages, channel: 'sms', at: new Date().toISOString() };
}

module.exports = { send, list };
