const crypto = require('crypto');

const PASSPHRASE = process.env.APP_PASSPHRASE || 'ZTPK-FALLBACK';
const SOC_ID = process.env.SOC_ID || 'SOC-UNKNOWN';
const REPLAY_WINDOW_MS = 60_000;
const SIGNATURE_REPLAY_CACHE = new Map();

// Cleanup loop
setInterval(() => {
  const now = Date.now();
  for (const [sig, expiry] of SIGNATURE_REPLAY_CACHE.entries()) {
    if (now > expiry) SIGNATURE_REPLAY_CACHE.delete(sig);
  }
}, REPLAY_WINDOW_MS);

const TRUSTED_PROXIES = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

function getClientIp(req) {
  const remoteAddr = req.socket.remoteAddress ? req.socket.remoteAddress.trim() : '';
  const xForwardedFor = req.headers['x-forwarded-for'];
  if (!xForwardedFor || typeof xForwardedFor !== 'string') return remoteAddr;
  if (!TRUSTED_PROXIES.has(remoteAddr) && !process.env.TRUST_ALL_PROXIES) return remoteAddr;
  const parts = xForwardedFor.split(',').map(p => p.trim()).filter(Boolean);
  for (let i = parts.length - 1; i >= 0; i--) {
    if (!TRUSTED_PROXIES.has(parts[i])) return parts[i];
  }
  return parts[0] || remoteAddr;
}

function sanitizeLogString(str, maxLength = 200) {
  if (typeof str !== 'string') return 'N/A';
  return str.replace(/[\r\n]/g, ' ').replace(/[^\x20-\x7E]/g, '').slice(0, maxLength);
}

function validateAndExtractPayload(rawJson) {
  const parsed = JSON.parse(rawJson);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Invalid top-level JSON structure');
  }
  const clean = Object.create(null);
  const stringFields = ['sig','socId','type','key','reason','tamperedData','tamperedHash','url','origin','ua','platform','screen','tz','lang'];
  for (const field of stringFields) {
    clean[field] = field in parsed && typeof parsed[field] === 'string' ? parsed[field] : '';
  }
  const tsNum = Number(parsed.ts);
  clean.ts = Number.isSafeInteger(tsNum) ? tsNum : 0;
  return clean;
}

// HKDF (RFC 5869) per-device key derivation, matching the owner's V4-ULTIMATE spec:
// ikm = PASSPHRASE, salt = SOC_ID, info = "SOC Breach Report HMAC Key v2:<deviceFp>", 256-bit out.
// Client signers MUST derive identically (WebCrypto deriveKey with these exact params).
const HKDF_INFO_PREFIX = 'SOC Breach Report HMAC Key v2:';

function getDeviceHmacKey(deviceFp) {
  return Buffer.from(crypto.hkdfSync('sha256', PASSPHRASE, SOC_ID, HKDF_INFO_PREFIX + deviceFp, 32));
}

function verifyPayloadSignature(payload, deviceFp) {
  try {
    if (!payload.sig) return false;
    const clientSigHex = payload.sig;
    if (!/^[0-9a-fA-F]{64}$/.test(clientSigHex)) return false;
    if (SIGNATURE_REPLAY_CACHE.has(clientSigHex)) return false;
    // Timestamp drift gate (V4 spec): reject anything outside the replay window before burning crypto
    if (!Number.isSafeInteger(payload.ts) || payload.ts <= 0 || Math.abs(Date.now() - payload.ts) > REPLAY_WINDOW_MS) return false;
    const dataToVerify = Object.create(null);
    for (const key of Object.keys(payload).sort()) {
      if (key !== 'sig') dataToVerify[key] = payload[key];
    }
    const canonical = JSON.stringify(dataToVerify, Object.keys(dataToVerify).sort());
    const hmac = crypto.createHmac('sha256', getDeviceHmacKey(deviceFp));
    hmac.update(canonical);
    const computedSig = hmac.digest('hex');
    const match = crypto.timingSafeEqual(Buffer.from(clientSigHex, 'hex'), Buffer.from(computedSig, 'hex'));
    if (match) SIGNATURE_REPLAY_CACHE.set(clientSigHex, Date.now() + REPLAY_WINDOW_MS);
    return match;
  } catch (err) {
    return false;
  }
}

function socMiddleware(req, res, next) {
  req.clientIp = getClientIp(req);
  req.sanitize = sanitizeLogString;
  next();
}

module.exports = {
  getClientIp,
  sanitizeLogString,
  validateAndExtractPayload,
  verifyPayloadSignature,
  socMiddleware,
  SIGNATURE_REPLAY_CACHE
};
