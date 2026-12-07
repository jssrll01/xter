import * as I from './Icons.jsx';

export default function TabBar({ tabs, activeId, statuses, canAdd, onSelect, onAdd, onClose, onRename }) {
  return (
    <nav className="tabbar">
      <div className="tabs">
        {tabs.map((t) => (
          <div key={t.id} className={'tab' + (t.id === activeId ? ' active' : '')} onClick={() => onSelect(t.id)} onDoubleClick={() => onRename(t.id)}>
            <span className={'dot dot-' + (statuses[t.id] || 'connecting')} />
            <span className="tab-title">{t.title}</span>
            {t.id === activeId && <button className="tab-btn" title="Rename" onClick={(e) => { e.stopPropagation(); onRename(t.id); }}><I.Pencil /></button>}
            <button className="tab-btn" title="Close" onClick={(e) => { e.stopPropagation(); onClose(t.id); }}><I.X /></button>
          </div>
        ))}
      </div>
      <button className="add-tab" onClick={onAdd} disabled={!canAdd} title="New tab"><I.Plus /></button>
    </nav>
  );
}
