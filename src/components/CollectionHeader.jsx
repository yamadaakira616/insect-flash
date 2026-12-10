import { SERIES } from '../data/stickers.js';
import '../collection-ui.css';

const colors = {
  normal: '#9f7991', 'bonbon-drop': '#b34472', marshmallow: '#42816e',
  'shaka-shaka': '#8151aa', 'water-seal': '#3975ab', oshiri: '#b56348',
  special: '#9c681a', ultimate: '#8260ad',
};

export function SeriesFilters({ value, onChange, counts }) {
  return (
    <div className="collection-filters" role="group" aria-label="シールのシリーズ">
      {SERIES.map(({ id, label }) => (
        <button key={id} type="button" className="collection-filter" aria-pressed={value === id}
          style={{ '--series-color': colors[id] }} onClick={() => onChange(id)}>
          <span className="collection-series-dot" aria-hidden="true" />
          <span>{label}</span>
          {counts && <span className="collection-filter-count">{counts[id]}</span>}
        </button>
      ))}
    </div>
  );
}

export default function CollectionHeader({ title, onBack, children }) {
  return (
    <header className="collection-header">
      <div className="collection-header-inner">
        <button type="button" className="collection-back" onClick={onBack} aria-label="もどる">←</button>
        <h1>{title}</h1>
        {children}
      </div>
    </header>
  );
}
