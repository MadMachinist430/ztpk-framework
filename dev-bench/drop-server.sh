#!/usr/bin/env bash
# drop-server.sh — launcher for the ZTPK drop server (chat-server.js).
# Same voice-selection policy as ztpk-brain.sh: explicit ZTPK_MODEL wins,
# else best available (dolphin-phi > llama3.2:1b > qwen2.5:0.5b > none).
#
# Usage: ./drop-server.sh [--port 7777]
# Env:   ZTPK_MODEL, OLLAMA_URL, ZTPK_DROP_PORT

set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

OLLAMA_URL="${OLLAMA_URL:-http://127.0.0.1:11434}"

# reuse the brain's ollama boot + model autodetection by sourcing its logic
if [[ -z "${ZTPK_MODEL:-}" ]] && command -v ollama >/dev/null 2>&1; then
  if ! curl -s --max-time 2 "$OLLAMA_URL/api/version" >/dev/null 2>&1; then
    nohup ollama serve >/dev/null 2>&1 &
    for _ in 1 2 3 4 5 6 7 8 9 10; do
      curl -s --max-time 2 "$OLLAMA_URL/api/version" >/dev/null 2>&1 && break
      sleep 1
    done
  fi
  for m in dolphin-phi llama3.2:1b qwen2.5:0.5b; do
    if ollama list 2>/dev/null | awk 'NR>1 {print $1}' | grep -q "^$m"; then
      ZTPK_MODEL="$m"; break
    fi
  done
fi
export ZTPK_MODEL OLLAMA_URL

echo "[drop-server.sh] voice: ${ZTPK_MODEL:-deterministic}" >&2
exec node "$DIR/chat-server.js" "$@"
