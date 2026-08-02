#!/bin/bash

ENV_FILE="$HOME/.ztpk_env"
LOG_FILE="$HOME/ztpk-server.log"

# If env file exists, load it. Otherwise generate new IDs.
if [ -f "$ENV_FILE" ]; then
    source "$ENV_FILE"
else
    # Generate fresh IDs
    export DEVICE_ID="$(date +%s%N | sha256sum | head -c 8 | tr '[:lower:]' '[:upper:]')"
    export SOC_ID="SOC-${DEVICE_ID:0:4}-$(date +%Y%m%d)-01"
    export APP_PASSPHRASE="ZTPK-$(date +%s%N | sha256sum | head -c 32 | tr -d '\n')"

    # Save to file
    echo "export DEVICE_ID=$DEVICE_ID" > "$ENV_FILE"
    echo "export SOC_ID=$SOC_ID" >> "$ENV_FILE"
    echo "export APP_PASSPHRASE=$APP_PASSPHRASE" >> "$ENV_FILE"
    chmod 600 "$ENV_FILE"
fi

# Show current values
echo "========================================"
echo "  Z-TPK Decentralized AI Chat Engine"
echo "========================================"
echo "  DEVICE_ID:     $DEVICE_ID"
echo "  SOC_ID:        $SOC_ID"
echo "  APP_PASSPHRASE: ${APP_PASSPHRASE:0:16}..."
echo "  Saved to:      $ENV_FILE"
echo "========================================"
echo ""
echo "Starting AI Chat Server..."
echo "Web interface: http://localhost:3000"
echo "WebSocket:     ws://localhost:3000"
echo "API:           http://localhost:3000/api/*"
echo ""
echo "Press Ctrl+C to stop."
echo ""

# Start the chat server directly
cd "$HOME/ztpk-framework"
export SOC_ID="$SOC_ID"
export DEVICE_ID="$DEVICE_ID"
export APP_PASSPHRASE="$APP_PASSPHRASE"
node chat-server.js
