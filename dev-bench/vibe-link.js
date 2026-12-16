#!/usr/bin/env node
/**
 * vibe-link.js — outbound-only bridge: Vibe (WSL) <-> Z-TPK (fortress).
 *
 * SECURITY POSTURE (per standing orders):
 *   - CLIENT only. Dials OUT to ws://<fortress>:3000. Listens on NOTHING.
 *     Nobody can knock on this end; it has no door.
 *   - Auto-reconnect with backoff (3s doubling to 60s max).
 *   - If the fortress sets ZTPK_DROP_TOKEN, set the same value here via env.
 *   - Dies with its owner (Ctrl-C / session end). No daemonizing.
 *
 * MODES:
 *   node vibe-link.js say "message text"     — one-shot: send, print replies 15s, exit
 *   node vibe-link.js listen                 — persistent relay: stdin line -> wire,
 *                                              wire -> stdout. This is the standing link.
 *
 * ENV: FORTRESS_HOST (default LAN-NODE-C), FORTRESS_PORT (default 3000),
 *      ZTPK_DROP_TOKEN (optional), LINK_SENDER (default VIBE-WSL-01)
 */

'use strict';

const host = process.env.FORTRESS_HOST || 'LAN-NODE-C';
const port = process.env.FORTRESS_PORT || 3000;
const sender = process.env.LINK_SENDER || 'VIBE-WSL-01';
const token = process.env.ZTPK_DROP_TOKEN || null;

function connect() {
  const url = `ws://${host}:${port}` + (token ? `/?token=${encodeURIComponent(token)}` : '');
  return new WebSocket(url);
}

function wire(msgText, research) {
  return JSON.stringify({ text: msgText, sender, research: !!research });
}

const mode = process.argv[2];

if (mode === 'say') {
  const text = process.argv[3];
  if (!text) { console.error('usage: vibe-link.js say "text"'); process.exit(1); }
  const ws = connect();
  ws.onopen = () => setTimeout(() => ws.send(wire(text, true)), 1200);
  ws.onmessage = (e) => {
    try { const m = JSON.parse(e.data); console.log(`[${m.sender || '?'}/${m.source || '?'}] ${String(m.aiResponse || m.text).slice(0, 300)}`); }
    catch { console.log('[raw]', String(e.data).slice(0, 300)); }
  };
  setTimeout(() => process.exit(0), 15000); // one-shot: hear the room for 15s, then home
} else if (mode === 'listen') {
  let ws, backoff = 3000, closedByUs = false;
  const readline = require('readline');
  const rl = readline.createInterface({ input: process.stdin });

  function start() {
    ws = connect();
    ws.onopen = () => { backoff = 3000; console.error(`[vibe-link] sovereign link to ${host}:${port} established (outbound-only)`); };
    ws.onmessage = (e) => {
      try { const m = JSON.parse(e.data); console.log(`[${m.sender || '?'}] ${String(m.aiResponse || m.text).slice(0, 400)}`); }
      catch { console.log('[raw]', String(e.data).slice(0, 400)); }
    };
    ws.onclose = () => {
      if (closedByUs) return;
      console.error(`[vibe-link] link down — redial in ${backoff / 1000}s`);
      setTimeout(start, backoff);
      backoff = Math.min(backoff * 2, 60000);
    };
    ws.onerror = () => {};
  }
  rl.on('line', (line) => { if (line.trim() && ws && ws.readyState === 1) ws.send(wire(line.trim(), true)); });
  start();
  console.error('[vibe-link] standing link up. type a line + Enter to speak to Z-TPK. Ctrl-C to close.');
} else {
  console.error('usage: vibe-link.js say "text" | vibe-link.js listen');
  process.exit(1);
}
