const KEYS = [
  { l: 'Esc', d: '\x1b' }, { l: 'Tab', d: '\t' },
  { l: 'Ctrl', mod: 'ctrl' }, { l: 'Alt', mod: 'alt' },
  { l: '^C', d: '\x03' }, { l: '^D', d: '\x04' },
  { l: '←', d: '\x1b[D' }, { l: '↓', d: '\x1b[B' }, { l: '↑', d: '\x1b[A' }, { l: '→', d: '\x1b[C' },
  { l: '|', d: '|' }, { l: '~', d: '~' }, { l: '/', d: '/' }, { l: '-', d: '-' },
];
export default function Toolbar({ mods, onKey, onToggle }) {
  return (
    <div className="toolbar">
      {KEYS.map((k) => (
        <button key={k.l} type="button" className={k.mod && mods[k.mod] ? 'on' : ''}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => (k.mod ? onToggle(k.mod) : onKey(k.d))}>{k.l}</button>
      ))}
    </div>
  );
}
