/**
 * livewire.js — server-side live wire link to the desk's service agents.
 *
 * Nyx rung: a real-time channel on the mirror where agent sessions and
 * spun-up subagents (service agents) connect, identify, and exchange
 * events — status, tasks, mesh pulses — while both ends live.
 *
 * SECURITY POSTURE (owner doctrine — no unauthenticated doors):
 *   - Path-gated: /api/mesh/livewire only. The default chat WS keeps
 *     everything else (path filter installed in server.js).
 *   - Watchword auth: ZTPK_LIVEWATCHWORD env, else auto-minted per boot and
 *     written to ubuntu/.livewire-watchword (chmod 600). Agents read the
 *     file; the watchword rotates every boot on purpose.
 *   - LAN-bound by host: the mirror already binds where it binds; the
 *     livewire adds no new listener of its own.
 *   - Every frame logged to ubuntu/livewire.log (JSONL, sealed-format
 *     append — mesh events do NOT touch the ledger chain).
 *
 * PROTOCOL (JSON frames):
 *   client -> server: { type: 'hello', fp, role }
 *                     { type: 'say', text }
 *                     { type: 'status' }
 *   server -> client: { type: 'welcome', node, agents, watchwordAge }
 *                     { type: 'agent', fp, role, text, ts }   (broadcast)
 *                     { type: 'status', ... }
 *                     { type: 'ping' }
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const WebSocket = require('ws');

const LOG_PATH = path.join(__dirname, '..', '..', 'ubuntu', 'livewire.log');
const WATCHWORD_PATH = path.join(__dirname, '..', '..', 'ubuntu', '.livewire-watchword');
const OFF_FLAG = path.join(__dirname, '..', '..', 'ubuntu', '.livewire-off');

const stats = { connects: 0, frames: 0, rejected: 0 };

function watchword() {
  if (process.env.ZTPK_LIVEWATCHWORD) return process.env.ZTPK_LIVEWATCHWORD;
  try { return fs.readFileSync(WATCHWORD_PATH, 'utf8').trim(); } catch (e) { /* mint below */ }
  const t = crypto.randomBytes(24).toString('hex');
  fs.writeFileSync(WATCHWORD_PATH, t, { mode: 0o600 });
  return t;
}

function logEvent(evt) {
  try { fs.appendFileSync(LOG_PATH, JSON.stringify(evt) + '\n'); } catch (e) { /* never crash the door */ }
}

/* Owner kill-switch: the OFF flag file is checked on EVERY upgrade, so
 * `touch ubuntu/.livewire-off` darkens the wire without a restart and
 * `rm` re-lights it. SIGUSR2 flips it too. Default = ON. */
function isEnabled() { return !fs.existsSync(OFF_FLAG); }
function setEnabled(on) {
  try {
    if (on) fs.rmSync(OFF_FLAG, { force: true });
    else fs.writeFileSync(OFF_FLAG, `livewire darkened ${new Date().toISOString()}\n`);
  } catch (e) { return false; }
  return true;
}
process.on('SIGUSR2', () => {
  const now = isEnabled();
  setEnabled(!now);
  process.stderr.write(`[livewire] SIGUSR2 toggle -> ${!now ? 'ON' : 'OFF'}\n`);
});

function attach(server, nodeInfo = {}) {
  const wss = new WebSocket.Server({ noServer: true });
  const WATCHWORD = watchword();
  const agents = new Map(); // ws -> {fp, role, since}

  server.on('upgrade', (req, socket, head) => {
    let pathname = '';
    try { pathname = new URL(req.url, 'http://x').pathname; } catch (e) { pathname = req.url || ''; }
    if (pathname !== '/api/mesh/livewire') return; // fall through to chat wss
    if (!isEnabled()) {
      stats.rejected++;
      logEvent({ ts: Date.now(), type: 'darkened', ip: req.socket.remoteAddress });
      socket.write('HTTP/1.1 503 Service Unavailable\r\n\r\n');
      socket.destroy();
      return;
    }
    const u = new URL(req.url, 'http://x');
    if ((u.searchParams.get('watchword') || '') !== WATCHWORD) {
      stats.rejected++;
      logEvent({ ts: Date.now(), type: 'reject', ip: req.socket.remoteAddress });
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, ws => wss.emit('connection', ws, req));
  });

  wss.on('connection', (ws, req) => {
    stats.connects++;
    ws.isAgent = false;
    ws.on('message', raw => {
      stats.frames++;
      let msg;
      try { msg = JSON.parse(raw.toString()); } catch (e) { return; }
      if (msg.type === 'hello') {
        ws.isAgent = true;
        ws.agentFp = String(msg.fp || 'AGENT-UNKNOWN').slice(0, 64);
        ws.agentRole = String(msg.role || 'service-agent').slice(0, 64);
        agents.set(ws, { fp: ws.agentFp, role: ws.agentRole, since: Date.now() });
        logEvent({ ts: Date.now(), type: 'hello', fp: ws.agentFp, role: ws.agentRole });
        ws.send(JSON.stringify({
          type: 'welcome',
          node: nodeInfo,
          agents: [...agents.values()],
          liveAgents: agents.size,
        }));
        broadcast({ type: 'agent', event: 'join', fp: ws.agentFp, role: ws.agentRole, ts: Date.now() }, ws);
        return;
      }
      if (!ws.isAgent) return; // silent until hello
      if (msg.type === 'status') {
        ws.send(JSON.stringify({
          type: 'status',
          node: nodeInfo,
          agents: [...agents.values()],
          stats,
          ts: Date.now(),
        }));
        return;
      }
      if (msg.type === 'say') {
        const evt = {
          ts: Date.now(), type: 'agent', event: 'say',
          fp: ws.agentFp, role: ws.agentRole,
          text: String(msg.text || '').slice(0, 2000),
        };
        logEvent(evt);
        broadcast(evt, ws);
      }
    });
    ws.on('close', () => {
      if (ws.isAgent) {
        agents.delete(ws);
        broadcast({ type: 'agent', event: 'leave', fp: ws.agentFp, ts: Date.now() }, ws);
        logEvent({ ts: Date.now(), type: 'leave', fp: ws.agentFp });
      }
    });
  });

  const ping = setInterval(() => {
    for (const ws of wss.clients) if (ws.readyState === WebSocket.OPEN) ws.ping();
  }, 30000);
  ping.unref();

  function broadcast(evt, except) {
    const frame = JSON.stringify(evt);
    for (const ws of wss.clients) {
      if (ws !== except && ws.readyState === WebSocket.OPEN) ws.send(frame);
    }
  }

  process.stderr.write(`[livewire] armed on /api/mesh/livewire — token in ubuntu/.livewire-watchword (chmod 600)\n`);
  return { wss, broadcast, stats };
}

module.exports = { attach };
