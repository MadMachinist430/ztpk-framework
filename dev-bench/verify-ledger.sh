#!/usr/bin/env bash
# verify-ledger.sh — hash-chain integrity check for ztpk-ledger.chain.
#
# Mirrors the verify_ledger() spoliation-detection pattern from the
# Decent-AI-TermuxOS "agent instructions" spec, adapted to the drop
# server's JSON-lines ledger format:
#   {"seq":N,"prev_checksum":"...","event":{...},"checksum":"sha256:..."}
# where checksum = sha256(JSON({seq, prev, event})).
#
# Usage: ./verify-ledger.sh [path-to-ledger]   (default: ./ztpk-ledger.chain)

set -euo pipefail

LEDGER="${1:-$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/ztpk-ledger.chain}"

if [[ ! -f "$LEDGER" ]]; then
  echo "no ledger at $LEDGER — nothing to verify"
  exit 0
fi

node - "$LEDGER" <<'EOF'
const fs = require('fs');
const crypto = require('crypto');
const lines = fs.readFileSync(process.argv[2], 'utf8').trim().split('\n').filter(Boolean);
let prev = null;
for (let i = 0; i < lines.length; i++) {
  let entry;
  try { entry = JSON.parse(lines[i]); }
  catch { console.log(`!!! SPOLIATION DETECTED: line ${i + 1} is not valid JSON`); process.exit(1); }
  const expected = crypto.createHash('sha256')
    .update(JSON.stringify({ seq: entry.seq, prev: entry.prev_checksum, event: entry.event }))
    .digest('hex');
  if (entry.checksum !== expected) {
    console.log(`!!! SPOLIATION DETECTED: checksum mismatch at seq ${entry.seq} (line ${i + 1})`);
    process.exit(1);
  }
  if (prev !== null && (entry.seq !== prev.seq + 1 || entry.prev_checksum !== prev.checksum)) {
    console.log(`!!! SPOLIATION DETECTED: chain break at seq ${entry.seq} (line ${i + 1})`);
    process.exit(1);
  }
  prev = entry;
}
console.log(`Ledger Integrity: Verified. ${lines.length} entries, head seq ${prev ? prev.seq : 0}.`);
EOF
