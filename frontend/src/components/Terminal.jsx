import { useEffect, useRef } from 'react';
import { Terminal as XTerm } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { WebLinksAddon } from '@xterm/addon-web-links';
import '@xterm/xterm/css/xterm.css';
import { STATS } from '../stats.js';
import { banner } from '../banner.js';

const THEMES = {
  dark: { background: '#030504', foreground: '#d1fadf', cursor: '#00e676', selectionBackground: '#0f5132' },
  light: { background: '#ffffff', foreground: '#1f2328', cursor: '#0969da', selectionBackground: '#b6d6fb' },
};

export default function Terminal({ id, active, config, fontSize, theme, applyMods, onStatus, registerApi, onAuthFail }) {
  const hostRef = useRef(null);
  const termRef = useRef(null);
  const fitNow = useRef(() => {});
  const live = useRef({});
  live.current = { active, applyMods, onStatus, onAuthFail, fontSize, theme };

  useEffect(() => {
    const term = new XTerm({
      fontSize: live.current.fontSize,
      fontFamily: 'Menlo, Consolas, "DejaVu Sans Mono", monospace',
      cursorBlink: true, scrollback: 5000, allowProposedApi: true,
      theme: THEMES[live.current.theme],
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.loadAddon(new WebLinksAddon());
    term.open(hostRef.current);
    termRef.current = term;

    const fitSync = () => {
      const el = hostRef.current;
      if (!el || el.offsetWidth === 0 || el.offsetHeight === 0) return;
      try { fit.fit(); } catch {}
    };
    let raf = 0;
    const doFit = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fitSync); };
    fitNow.current = doFit;
    fitSync();

    const setStatus = (s) => live.current.onStatus(id, s);
    let ws = null, attempt = 0, timer = null, disposed = false, everOpen = false, ended = false;
    const send = (obj) => { if (ws && ws.readyState === 1) { const s = JSON.stringify(obj); STATS.tx += s.length; ws.send(s); } };

    const scheduleReconnect = () => {
      if (disposed) return;
      const delay = Math.min(30000, 1000 * 2 ** attempt);
      attempt++;
      setStatus(attempt >= 5 ? 'offline' : 'reconnecting');
      timer = setTimeout(connect, delay);
    };

    function connect() {
      if (disposed) return;
      if (!everOpen && attempt === 0) setStatus('connecting');
      const q = 'token=' + encodeURIComponent(config.token) + '&cols=' + term.cols + '&rows=' + term.rows;
      let sock;
      try { sock = new WebSocket(config.url + '/term?' + q); } catch { scheduleReconnect(); return; }
      ws = sock;
      sock.onopen = () => {
        attempt = 0;
        setStatus('connected');
        send({ type: 'resize', cols: term.cols, rows: term.rows });
        if (everOpen) term.write('\r\n\x1b[32m[reconnected - new shell session]\x1b[0m\r\n');
        else term.write(banner(term.cols));
        everOpen = true;
      };
      sock.onmessage = (e) => {
        try { const m = JSON.parse(e.data); if (m.type === 'output') { STATS.rx += e.data.length; term.write(m.data); } else if (m.type === 'pong') STATS.ms = Math.round(performance.now() - m.t); } catch {}
      };
      sock.onerror = () => {};
      sock.onclose = (ev) => {
        if (disposed || sock !== ws) return;
        if (ev.code === 4001) { setStatus('offline'); live.current.onAuthFail(); return; }
        if (ev.code === 4003) { term.write('\r\n\x1b[31m[too many sessions - close a tab, then press any key]\x1b[0m\r\n'); setStatus('offline'); ended = true; return; }
        if (ev.code === 1000) { term.write('\r\n\x1b[33m[session ended - press any key for a new shell]\x1b[0m\r\n'); setStatus('offline'); ended = true; return; }
        scheduleReconnect();
      };
    }

    term.onData((d) => {
      if (ended) { ended = false; attempt = 0; connect(); return; }
      send({ type: 'input', data: live.current.applyMods(d) });
    });
    term.onResize(({ cols, rows }) => send({ type: 'resize', cols, rows }));
    registerApi(id, { send: (d) => send({ type: 'input', data: d }), raw: (o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }, focus: () => term.focus() });

    const ro = new ResizeObserver(doFit);
    ro.observe(hostRef.current);
    const onOrient = () => setTimeout(doFit, 250);
    window.addEventListener('resize', doFit);
    window.addEventListener('orientationchange', onOrient);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', doFit);

    const onWake = () => {
      if (document.visibilityState === 'hidden' || ended || disposed) return;
      if (!ws || ws.readyState >= 2) { clearTimeout(timer); attempt = 0; connect(); }
    };
    window.addEventListener('online', onWake);
    document.addEventListener('visibilitychange', onWake);
    connect();

    return () => {
      disposed = true;
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('resize', doFit);
      window.removeEventListener('orientationchange', onOrient);
      if (window.visualViewport) window.visualViewport.removeEventListener('resize', doFit);
      window.removeEventListener('online', onWake);
      document.removeEventListener('visibilitychange', onWake);
      registerApi(id, null);
      if (ws) { ws.onclose = null; ws.close(); }
      term.dispose();
      termRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, config.url, config.token]);

  useEffect(() => {
    if (!active) return;
    const r = requestAnimationFrame(() => { fitNow.current(); if (termRef.current) termRef.current.focus(); });
    return () => cancelAnimationFrame(r);
  }, [active]);
  useEffect(() => { if (termRef.current) { termRef.current.options.fontSize = fontSize; fitNow.current(); } }, [fontSize]);
  useEffect(() => { if (termRef.current) termRef.current.options.theme = THEMES[theme]; }, [theme]);

  return (
    <div className={'term-pane' + (active ? ' active' : '')}>
      <div className="term-host" ref={hostRef} />
    </div>
  );
}
