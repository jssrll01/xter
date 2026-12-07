import { useState, useRef, useCallback, useEffect } from 'react';
import Terminal from './components/Terminal.jsx';
import TabBar from './components/TabBar.jsx';
import LoginScreen from './components/LoginScreen.jsx';
import Toolbar from './components/Toolbar.jsx';
import NetPanel from './components/NetPanel.jsx';
import * as I from './components/Icons.jsx';

const MAX_TABS = 5;
const LABEL = { connected: 'Connected', connecting: 'Connecting', reconnecting: 'Reconnecting', offline: 'Offline' };
const load = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const drop = (k) => { try { localStorage.removeItem(k); } catch {} };
const defaultUrl = () => (window.location.protocol === 'https:' ? 'wss://' : 'ws://') + window.location.host;

export default function App() {
  const [config, setConfig] = useState(() => {
    const token = load('xter.token', '');
    const url = load('xter.url', '');
    return token && url ? { url, token } : null;
  });
  const [authError, setAuthError] = useState('');
  const [theme, setTheme] = useState(() => load('xter.theme', 'dark'));
  const [fontSize, setFontSize] = useState(() => parseInt(load('xter.font', '14'), 10) || 14);
  const nextId = useRef(2);
  const [tabs, setTabs] = useState([{ id: 1, title: 'Shell 1' }]);
  const [activeId, setActiveId] = useState(1);
  const [statuses, setStatuses] = useState({});
  const [mods, setMods] = useState({ ctrl: false, alt: false });
  const modsRef = useRef(mods);
  const apis = useRef({});

  useEffect(() => { document.documentElement.dataset.theme = theme; save('xter.theme', theme); }, [theme]);
  useEffect(() => { save('xter.font', String(fontSize)); }, [fontSize]);

  const toggleMod = (k) => { modsRef.current = { ...modsRef.current, [k]: !modsRef.current[k] }; setMods(modsRef.current); };

  const applyMods = useCallback((d) => {
    const m = modsRef.current;
    if (!m.ctrl && !m.alt) return d;
    let out = d;
    if (m.ctrl && d.length === 1) {
      const c = d.toUpperCase().charCodeAt(0);
      if (c >= 64 && c <= 95) out = String.fromCharCode(c - 64);
      else if (d === ' ') out = '\x00';
    }
    if (m.alt) out = '\x1b' + out;
    modsRef.current = { ctrl: false, alt: false };
    setMods(modsRef.current);
    return out;
  }, []);

  const sendKey = (data) => { const api = apis.current[activeId]; if (api) { api.send(data); api.focus(); } };
  const setStatus = useCallback((id, s) => setStatuses((p) => (p[id] === s ? p : { ...p, [id]: s })), []);
  const registerApi = useCallback((id, api) => { if (api) apis.current[id] = api; else delete apis.current[id]; }, []);
  const handleAuthFail = useCallback(() => { drop('xter.token'); setAuthError('Authentication failed - check your token.'); setConfig(null); }, []);

  const addTab = () => {
    if (tabs.length >= MAX_TABS) return;
    const id = nextId.current++;
    setTabs((t) => [...t, { id, title: 'Shell ' + id }]);
    setActiveId(id);
  };
  const closeTab = (id) => {
    setStatuses((s) => { const n = { ...s }; delete n[id]; return n; });
    if (tabs.length === 1) { const nid = nextId.current++; setTabs([{ id: nid, title: 'Shell ' + nid }]); setActiveId(nid); return; }
    const idx = tabs.findIndex((t) => t.id === id);
    const rest = tabs.filter((t) => t.id !== id);
    setTabs(rest);
    if (id === activeId) setActiveId(rest[Math.max(0, idx - 1)].id);
  };
  const renameTab = (id) => {
    const t = tabs.find((x) => x.id === id);
    const name = window.prompt('Rename tab', t ? t.title : '');
    if (name && name.trim()) setTabs((ts) => ts.map((x) => (x.id === id ? { ...x, title: name.trim().slice(0, 24) } : x)));
  };
  const login = (url, token) => { save('xter.url', url); save('xter.token', token); setAuthError(''); setConfig({ url, token }); };
  const logout = () => { drop('xter.token'); setConfig(null); };

  if (!config) return <LoginScreen initialUrl={load('xter.url', defaultUrl())} error={authError} onLogin={login} />;
  const status = statuses[activeId] || 'connecting';

  return (
    <div className="app">
      <header className="header">
        <div className="logo"><span className="logo-mark">&gt;_$</span><span className="logo-text">xter</span></div>
        <span className={'status status-' + status}>{LABEL[status]}</span>
        <div className="header-actions">
          <button onClick={() => setFontSize((f) => Math.max(8, f - 1))} title="Smaller font"><I.ZoomOut /></button>
          <button onClick={() => setFontSize((f) => Math.min(32, f + 1))} title="Larger font"><I.ZoomIn /></button>
          <button onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}>{theme === 'dark' ? <I.Sun /> : <I.Moon />}</button>
          <button onClick={logout} title="Log out"><I.Power /></button>
        </div>
      </header>
      <NetPanel
        status={status}
        onPing={() => { const a = apis.current[activeId]; if (a) a.raw({ type: 'ping', t: performance.now() }); }}
      />
      <TabBar tabs={tabs} activeId={activeId} statuses={statuses} canAdd={tabs.length < MAX_TABS}
        onSelect={setActiveId} onAdd={addTab} onClose={closeTab} onRename={renameTab} />
      <main className="terminals">
        {tabs.map((t) => (
          <Terminal key={t.id} id={t.id} active={t.id === activeId} config={config} fontSize={fontSize} theme={theme}
            applyMods={applyMods} onStatus={setStatus} registerApi={registerApi} onAuthFail={handleAuthFail} />
        ))}
      </main>
      <Toolbar mods={mods} onKey={sendKey} onToggle={toggleMod} />
    </div>
  );
}
