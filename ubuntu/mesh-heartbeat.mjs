#!/usr/bin/env node
/**
 * mesh-heartbeat.mjs — Nyx pulse, desk-side (Gen-1 of the mesh nervous system)
 *
 * One beat = one JSON line appended to ubuntu/mesh-heartbeat.log:
 *   1. signed handshake to the desk mirror (SOC chain, same as SOC client)
 *   2. railgun-style TCP probes of every registry node
 *
 * The ledger is NOT touched (fork pending owner ruling). The mesh has
 * its own event log until the owner rules on ledger federation.
 *
 * Usage:  node mesh-heartbeat.mjs            (one beat)
 *         APP_PASSPHRASE + SOC_ID come from mirror.env (sourced by caller)
 *         loop:  while :; do node mesh-heartbeat.mjs; sleep 300; done
 */
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Local override (gitignored, real LAN addresses) wins over the canonical
// registry (placeholder addresses, safe for the public repo). Never commit
// real addresses: put them in mesh-nodes.local.json only.
const LOCAL_REGISTRY_PATH = path.join(__dirname, 'mesh-nodes.local.json');
const CANONICAL_REGISTRY_PATH = path.join(__dirname, 'mesh-nodes.json');
const REGISTRY_PATH = fs.existsSync(LOCAL_REGISTRY_PATH)
  ? LOCAL_REGISTRY_PATH
  : CANONICAL_REGISTRY_PATH;
const LOG_PATH = path.join(__dirname, 'mesh-heartbeat.log');
const MIRROR_HOST = process.env.MIRROR_HOST || '127.0.0.1';
const MIRROR_PORT = parseInt(process.env.PORT || '3000', 10);
const PASSPHRASE = process.env.APP_PASSPHRASE;
const SOC_ID = process.env.SOC_ID;
const DEVICE_FP = process.env.MESH_FP || 'MESH-ROUTER-GEN2-DESK';

if (!PASSPHRASE || !SOC_ID) {
  console.error('[mesh-heartbeat] APP_PASSPHRASE/SOC_ID missing — source mirror.env first');
  process.exit(1);
}

const webcrypto = globalThis.crypto.subtle;
const encoder = new TextEncoder();

/* --- SOC signing, identical chain to src/middleware/soc-endpoint.js --- */
async function getDeviceHmacKey(deviceFp) {
  const baseKey = await webcrypto.importKey('raw', encoder.encode(PASSPHRASE), { name: 'HKDF' }, false, ['deriveKey']);
  return await webcrypto.deriveKey(
    { name: 'HKDF', info: encoder.encode(`SOC Breach Report HMAC Key v2:${deviceFp}`), salt: encoder.encode(SOC_ID), hash: 'SHA-256' },
    baseKey, { name: 'HMAC', hash: 'SHA-256', length: 256 }, false, ['sign']
  );
}
function canonical(payload) {
  const d = Object.create(null);
  for (const k of Object.keys(payload)) if (k !== 'sig') d[k] = payload[k];
  return JSON.stringify(d, Object.keys(d).sort());
}
async function sign(payload, deviceFp) {
  const key = await getDeviceHmacKey(deviceFp);
  const sig = await webcrypto.sign('HMAC', key, encoder.encode(canonical(payload)));
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');
}

/* --- railgun-style TCP RTT probe --- */
function probe(host, port, timeout = 2000) {
  return new Promise(resolve => {
    const t0 = performance.now();
    const s = net.createConnection({ host, port }, () => {
      const rtt = (performance.now() - t0).toFixed(2);
      s.destroy();
      resolve({ host, port, status: 'HIT', rtt_ms: Number(rtt) });
    });
    s.setTimeout(timeout, () => { s.destroy(); resolve({ host, port, status: 'TIMEOUT' }); });
    s.on('error', e => { s.destroy(); resolve({ host, port, status: 'REFUSED', error: e.code || e.message }); });
  });
}

/* --- one heartbeat beat --- */
const beat = { ts: Date.now(), at: new Date().toISOString(), fp: DEVICE_FP };

// 1. registry
let registry;
try {
  registry = JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf8'));
  beat.registryVersion = registry.version;
} catch (e) {
  console.error(`[mesh-heartbeat] registry unreadable: ${e.message}`);
  process.exit(1);
}

// 2. signed handshake to the mirror
// The route verifies the NORMALIZED payload: every string field present
// (missing ones = ""), ts a safe integer, 'sig' excluded, 'fp' unsigned
// (it travels in the x-device-fp header). Mirror that exactly.
const STRING_FIELDS = ['sig','socId','type','key','reason','tamperedData','tamperedHash','url','origin','ua','platform','screen','tz','lang'];
const payload = {
  socId: SOC_ID,
  type: 'mesh_handshake',
  key: 'mesh-pulse',
  reason: `heartbeat gen2 ${beat.at}`,
  ts: beat.ts,
  sig: '',
};
for (const f of STRING_FIELDS) if (!(f in payload)) payload[f] = '';
payload.sig = await sign(payload, DEVICE_FP);
try {
  const res = await fetch(`http://${MIRROR_HOST}:${MIRROR_PORT}/api/mesh/handshake`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-device-fp': DEVICE_FP },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(5000),
  });
  const body = await res.json().catch(() => ({}));
  beat.handshake = { status: res.status, ok: !!body.ok, node: body.node?.id || null };
} catch (e) {
  beat.handshake = { status: 0, ok: false, error: e.message };
}

// 3. probe every registry node (railgun doctrine)
beat.probes = await Promise.all(
  registry.nodes
    .filter(n => n.address && n.port)
    .map(n => probe(n.address, n.port))
);

// 4. append one sealed-format JSON line (mesh event log — NOT the ledger)
fs.appendFileSync(LOG_PATH, JSON.stringify(beat) + '\n');
console.log(JSON.stringify(beat));
