import { useEffect, useRef, useState } from 'react';
import { STATS } from '../stats.js';
import { Activity, ArrowUp, ArrowDown, Clock } from './Icons.jsx';

const rate = (b) => (b < 1024 ? b + ' B/s' : (b / 1024).toFixed(1) + ' KB/s');
const clock = (s) => [s / 3600, (s / 60) % 60, s % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':');

export default function NetPanel({ status, onPing }) {
  const [v, setV] = useState({ up: 0, down: 0, secs: 0, hist: [] });
  const last = useRef({ rx: 0, tx: 0 });
  const t0 = useRef(Date.now());
  const ping = useRef(onPing);
  ping.current = onPing;

  useEffect(() => {
    const id = setInterval(() => {
      const down = STATS.rx - last.current.rx;
      const up = STATS.tx - last.current.tx;
      last.current = { rx: STATS.rx, tx: STATS.tx };
      setV((p) => ({
        up, down,
        secs: Math.floor((Date.now() - t0.current) / 1000),
        hist: STATS.ms == null ? p.hist : [...p.hist, STATS.ms].slice(-30),
      }));
      ping.current();
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const ok = status === 'connected';
  const ms = ok ? STATS.ms : null;
  const tone = ms == null ? '' : ms < 80 ? 'good' : ms < 200 ? 'mid' : 'bad';
  const pts = v.hist.map((m, i) => i * 2 + ',' + (15 - (Math.min(m, 200) / 200) * 13)).join(' ');

  return (
    <div className="netpanel">
      <span className={'np ' + tone}><Activity /> <b>{ms == null ? '--' : ms}</b> ms</span>
      <svg className="spark" width="60" height="16" aria-hidden="true">
        <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      <span><ArrowDown /> <b>{rate(v.down)}</b></span>
      <span><ArrowUp /> <b>{rate(v.up)}</b></span>
      <span><Clock /> {clock(v.secs)}</span>
    </div>
  );
}
