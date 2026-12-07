'use strict';
require('dotenv').config();
const http = require('http');
const os = require('os');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const express = require('express');
const cors = require('cors');
const { WebSocketServer } = require('ws');

const PORT = parseInt(process.env.PORT || '3001', 10);
const HOST = process.env.HOST || '127.0.0.1';
const TOKEN = process.env.XTER_TOKEN || '';
const MAX_SESSIONS = parseInt(process.env.MAX_SESSIONS || '5', 10);
const HEARTBEAT_MS = 30000;
const DIST = path.join(__dirname, '..', 'frontend', 'dist');

if (TOKEN.length < 16) {
  console.error('[XTer] XTER_TOKEN missing or too short in .env - refusing to start.');
  process.exit(1);
}

let pty = null;
try { pty = require('node-pty'); } catch (err) {
  console.warn('[XTer] node-pty not available; using script(1) fallback (no live resize).');
}

const SHELL = ['/bin/bash', '/usr/bin/bash', '/bin/sh'].find((p) => fs.existsSync(p)) || '/bin/sh';

function tokenOk(t) {
  const a = Buffer.from(String(t || ''));
  const b = Buffer.from(TOKEN);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function clampInt(v, def, min, max) {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
}

function createShell(cols, rows) {
  const env = Object.assign({}, process.env, { TERM: 'xterm-256color', COLORTERM: 'truecolor', COLUMNS: String(cols), LINES: String(rows) });
  delete env.XTER_TOKEN;
  env.PS1 = '\\[\\e[1;32m\\]xter\\[\\e[0m\\]:\\[\\e[36m\\]\\w\\[\\e[0m\\]\\$ ';
  env.PROMPT_COMMAND = 'PS1="\\[\\e[1;32m\\]xter\\[\\e[0m\\]:\\[\\e[36m\\]\\w\\[\\e[0m\\]\\$ "';
  const cwd = os.homedir();
  if (pty) {
    try {
      const p = pty.spawn(SHELL, [], { name: 'xterm-256color', cols, rows, cwd, env });
      return {
        fallback: false,
        write: (d) => p.write(d),
        resize: (c, r) => { try { p.resize(c, r); } catch (_) {} },
        kill: () => { try { p.kill(); } catch (_) {} },
        onData: (cb) => p.onData(cb),
        onExit: (cb) => p.onExit(() => cb()),
      };
    } catch (err) { console.warn('[XTer] node-pty spawn failed, using script fallback.'); }
  }
  const child = spawn('script', ['-qfc', SHELL, '/dev/null'], { cwd, env });
  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.on('error', (e) => console.error('[XTer] script error: ' + e.message));
  return {
    fallback: true,
    write: (d) => { try { child.stdin.write(d); } catch (_) {} },
    resize: () => {},
    kill: () => {
      try { child.kill('SIGHUP'); } catch (_) {}
      setTimeout(() => { try { child.kill('SIGKILL'); } catch (_) {} }, 2000).unref();
    },
    onData: (cb) => { child.stdout.on('data', cb); child.stderr.on('data', cb); },
    onExit: (cb) => { child.on('exit', () => cb()); child.on('error', () => cb()); },
  };
}

const app = express();
app.disable('x-powered-by');
app.use(cors());
let sessions = 0;
app.get('/health', (req, res) => res.json({ status: 'ok', sessions, max: MAX_SESSIONS, pty: !!pty }));
if (fs.existsSync(path.join(DIST, 'index.html'))) app.use(express.static(DIST));
else app.get('/', (req, res) => res.status(503).send('Frontend not built. Run ./install.sh'));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/term' });

wss.on('connection', (ws, req) => {
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  const url = new URL(req.url, 'http://localhost');
  if (!tokenOk(url.searchParams.get('token'))) { ws.close(4001, 'unauthorized'); return; }
  if (sessions >= MAX_SESSIONS) { ws.close(4003, 'too many sessions'); return; }
  sessions++;
  let released = false;
  const release = () => { if (!released) { released = true; sessions--; } };
  const send = (obj) => { if (ws.readyState === 1) ws.send(JSON.stringify(obj)); };
  const cols = clampInt(url.searchParams.get('cols'), 80, 1, 500);
  const rows = clampInt(url.searchParams.get('rows'), 24, 1, 500);
  let shell;
  try { shell = createShell(cols, rows); } catch (err) {
    send({ type: 'output', data: '\r\n[XTer] failed to start shell: ' + err.message + '\r\n' });
    release(); ws.close(1011, 'spawn failed'); return;
  }
  if (shell.fallback) send({ type: 'output', data: '\x1b[33m[XTer] script(1) fallback mode (no live resize).\x1b[0m\r\n' });
  shell.onData((d) => send({ type: 'output', data: d }));
  shell.onExit(() => {
    send({ type: 'output', data: '\r\n[process exited]\r\n' });
    release();
    if (ws.readyState === 1) ws.close(1000, 'exit');
  });
  ws.on('message', (raw) => {
    let m;
    try { m = JSON.parse(raw.toString()); } catch (_) { return; }
    if (!m || typeof m !== 'object') return;
    if (m.type === 'input' && typeof m.data === 'string') shell.write(m.data);
    else if (m.type === 'resize') shell.resize(clampInt(m.cols, 80, 1, 500), clampInt(m.rows, 24, 1, 500));
    else if (m.type === 'ping') send({ type: 'pong', t: m.t });
  });
  const cleanup = () => { shell.kill(); release(); };
  ws.on('close', cleanup);
  ws.on('error', cleanup);
});

const hb = setInterval(() => {
  wss.clients.forEach((ws) => {
    if (!ws.isAlive) { ws.terminate(); return; }
    ws.isAlive = false;
    try { ws.ping(); } catch (_) {}
  });
}, HEARTBEAT_MS);
wss.on('close', () => clearInterval(hb));

server.on('error', (err) => {
  console.error(err.code === 'EADDRINUSE' ? '[XTer] Port ' + PORT + ' in use. Stop the old backend first.' : err);
  process.exit(1);
});
server.listen(PORT, HOST, () => console.log('[XTer] listening on http://' + HOST + ':' + PORT + ' (' + (pty ? 'node-pty' : 'script fallback') + ')'));
function shutdown() { wss.clients.forEach((ws) => ws.close(1001, 'shutdown')); setTimeout(() => process.exit(0), 300); }
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
