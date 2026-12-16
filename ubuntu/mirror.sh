#!/bin/bash
# mirror.sh — normal orchestration boot for the desk mirror of the fortress build.
# No ceremony: this is the plain node boot. The golden dragon boot sequence
# (ztpk-ghidra -> dt4 -> dragon-boot.sh) belongs to the fortress and is
# preserved untouched in tier1-core.tar.gz (ghidra-ztpk-known-good snapshots).
# DO NOT port it here without the owner's order.
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
FRAMES="$DIR/restore/ztpk-framework"

case "${1:-start}" in
  start)
    if pgrep -f "node src/server.js" | grep -qv "$$"; then
      echo "mirror already running: $(pgrep -f 'node src/server.js' | head -1)"
      exit 0
    fi
    cd "$FRAMES"
    nohup node src/server.js > "$DIR/mirror.log" 2>&1 &
    echo "mirror started, pid $! — log: $DIR/mirror.log"
    ;;
  stop)
    pkill -f "node src/server.js" && echo "mirror stopped" || echo "mirror not running"
    ;;
  status)
    if pgrep -f "node src/server.js" >/dev/null; then
      echo "running: pid $(pgrep -f 'node src/server.js' | head -1)"
      curl -s --max-time 3 http://127.0.0.1:3000/ >/dev/null && echo "HTTP :3000 answering" || echo "HTTP :3000 not answering"
    else
      echo "stopped"
    fi
    ;;
esac
