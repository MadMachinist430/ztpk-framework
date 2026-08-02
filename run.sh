#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Load environment
ENV_FILE="$HOME/.ztpk_env"
if [ -f "$ENV_FILE" ]; then
    source "$ENV_FILE"
fi

# Install ws if not present
if [ ! -d "node_modules/ws" ]; then
    echo "Installing ws dependency..."
    npm install ws
    if [ $? -ne 0 ]; then
        echo "ERROR: Failed to install ws"
        exit 1
    fi
    echo "ws installed successfully"
fi

# Start server
export SOC_ID="${SOC_ID:-SOC-$(date +%Y%m%d)-01}"
export DEVICE_ID="${DEVICE_ID:-$(date +%s | sha256sum | head -c 8 | tr '[:lower:]' '[:upper:]')}"
export APP_PASSPHRASE="${APP_PASSPHRASE:-ZTPK-$(date +%s | sha256sum | head -c 16)}"

echo "========================================"
echo "  Z-TPK AI Server"
echo "========================================"
echo "  SOC: $SOC_ID"
echo "  Device: ${DEVICE_ID:0:4}..."
echo "  Press Ctrl+C to stop"
echo "========================================"
echo ""

node chat-server.js
