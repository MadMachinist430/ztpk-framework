#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "========================================"
echo "  Z-TPK Auto-Update & Run"
echo "========================================"

# Install ws if needed
if [ ! -d "node_modules/ws" ]; then
    echo "[1/3] Installing ws..."
    npm install ws
    echo "[1/3] ws installed"
fi

# Load environment
ENV_FILE="$HOME/.ztpk_env"
if [ -f "$ENV_FILE" ]; then
    source "$ENV_FILE"
else
    export SOC_ID="SOC-$(date +%Y%m%d)-01"
    export DEVICE_ID="$(date +%s | sha256sum | head -c 8 | tr '[:lower:]' '[:upper:]')"
    export APP_PASSPHRASE="ZTPK-$(date +%s | sha256sum | head -c 16)"
fi

echo "  SOC: $SOC_ID"
echo "  Device: ${DEVICE_ID:0:4}..."

# Start server
start_server() {
    export SOC_ID="$SOC_ID"
    export DEVICE_ID="$DEVICE_ID"
    export APP_PASSPHRASE="$APP_PASSPHRASE"
    node chat-server.js
}

start_server &
SERVER_PID=$!

echo "[3/3] Server started (PID: $SERVER_PID)"
echo "Watching for file changes... Press Ctrl+C to stop"
echo ""

LAST_MTIME=0
while true; do
    CURRENT_MTIME=$(stat -c %Y chat-server.js 2>/dev/null || echo 0)
    AI_MTIME=$(stat -c %Y ai-core.js 2>/dev/null || echo 0)
    NEWEST_MTIME=$((CURRENT_MTIME > AI_MTIME ? CURRENT_MTIME : AI_MTIME))

    if [ "$NEWEST_MTIME" -gt "$LAST_MTIME" ]; then
        echo ""
        echo "[AUTO-RESTART] Files changed, restarting..."
        kill $SERVER_PID 2>/dev/null
        sleep 1
        start_server &
        SERVER_PID=$!
        echo "[AUTO-RESTART] Server restarted (PID: $SERVER_PID)"
        LAST_MTIME=$NEWEST_MTIME
    fi

    if ! kill -0 $SERVER_PID 2>/dev/null; then
        echo ""
        echo "[AUTO-RESTART] Server crashed, restarting..."
        start_server &
        SERVER_PID=$!
        echo "[AUTO-RESTART] Server restarted (PID: $SERVER_PID)"
    fi

    sleep 2
done
