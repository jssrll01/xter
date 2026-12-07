#!/usr/bin/env bash
cd "$(dirname "$0")/backend" || exit 1
if [ "${1:-}" = "--bg" ]; then
  nohup node server.js > server.log 2>&1 &
  echo $! > server.pid; sleep 1
  echo "[XTer] started in background (pid $(cat server.pid)); log: backend/server.log"
else
  exec node server.js
fi
