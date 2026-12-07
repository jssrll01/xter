#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
SUDO=""
if [ "$(id -u)" != "0" ] && command -v sudo >/dev/null 2>&1; then SUDO="sudo"; fi
echo "[XTer] 1/4 System packages..."
if command -v apk >/dev/null 2>&1; then
  $SUDO apk add --no-cache nodejs npm python3 make g++ linux-headers bash util-linux
elif command -v apt-get >/dev/null 2>&1; then
  $SUDO apt-get update -y && $SUDO apt-get install -y nodejs npm python3 make g++ bash util-linux
elif command -v pkg >/dev/null 2>&1; then
  pkg install -y nodejs python make clang
fi
node -e "process.exit(+process.versions.node.split('.')[0]>=18?0:1)" || { echo "Node >= 18 required"; exit 1; }
echo "[XTer] 2/4 Backend..."
( cd backend && npm install --no-audit --no-fund )
[ -d backend/node_modules/node-pty ] && echo "[XTer] node-pty OK" || echo "[XTer] node-pty skipped, using fallback"
echo "[XTer] 3/4 Frontend build..."
( cd frontend && npm install --no-audit --no-fund && npm run build )
echo "[XTer] 4/4 Config..."
if [ ! -f backend/.env ]; then
  TOKEN="$(node -e "console.log(require('crypto').randomBytes(24).toString('hex'))")"
  ( umask 077; printf 'PORT=3001\nHOST=127.0.0.1\nXTER_TOKEN=%s\nMAX_SESSIONS=5\n' "$TOKEN" > backend/.env )
  echo "[XTer] New token created in backend/.env"
fi
chmod +x start.sh stop.sh
echo "DONE. Start: ./start.sh   Token: grep XTER_TOKEN backend/.env"
