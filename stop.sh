#!/usr/bin/env bash
cd "$(dirname "$0")/backend" || exit 1
if [ -f server.pid ]; then kill "$(cat server.pid)" 2>/dev/null; rm -f server.pid; else pkill -f "node server.js"; fi
echo "[XTer] stopped"
