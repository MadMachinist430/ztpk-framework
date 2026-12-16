'use strict';

/**
 * brain-net.js — minimal HTTP for ztpk-brain.js. Zero dependencies:
 * uses Node's built-in http module so the brain runs on bare Termux.
 */

const http = require('http');
const https = require('https');

function http_post_json(url, body, timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    let u;
    try { u = new URL(url); } catch (e) { return reject(new Error('bad url: ' + url)); }
    const data = JSON.stringify(body);
    const mod = u.protocol === 'https:' ? https : http;
    const req = mod.request(
      {
        hostname: u.hostname,
        port: u.port || (u.protocol === 'https:' ? 443 : 80),
        path: u.pathname + u.search,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(data),
        },
        timeout: timeoutMs,
      },
      (res) => {
        let buf = '';
        res.on('data', (c) => { buf += c; });
        res.on('end', () => {
          if (res.statusCode >= 400) return reject(new Error('http ' + res.statusCode + ': ' + buf.slice(0, 200)));
          try { resolve(JSON.parse(buf)); } catch (e) { reject(new Error('bad json from ' + url)); }
        });
      }
    );
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

module.exports = { http_post_json };
