import { useState, useEffect, useRef } from 'react';
import CollectionHeader, { SeriesFilters } from '../components/CollectionHeader.jsx';
import { STICKERS, SERIES } from '../data/stickers.js';

const stickersBySeries = Object.fromEntries(SERIES.map(({ id }) => [
  id, STICKERS.filter(sticker => sticker.series === id),
]));

export default function EncyclopediaScreen({ state, onBack }) {
  const [tab, setTab] = useState('normal');
  const [detail, setDetail] = useState(null);
  const closeButtonRef = useRef(null);
  const openedFrom = useRef(null);

  useEffect(() => {
    if (detail) closeButtonRef.current?.focus();
  }, [detail]);

  function closeDetail() {
    setDetail(null);
    openedFrom.current?.focus();
  }

  const stickerCount = id => state.stickerCounts?.[id] ?? 0;
  const totalOwned = state.collection.length;
  const counts = Object.fromEntries(Object.entries(stickersBySeries).map(([id, stickers]) => [
    id, `${stickers.filter(sticker => stickerCount(sticker.id) > 0).length}/${stickers.length}`,
  ]));
  const seriesLabel = SERIES.find(series => series.id === tab)?.label;
  const featured = state.collection
    .slice(0, 3)
    .map(id => STICKERS.find(sticker => sticker.id === id))
    .filter(Boolean);
  const preview = featured.length ? featured : STICKERS.slice(0, 3);

  return (
    <main className="collection-page">
      <CollectionHeader title="シールずかん" onBack={onBack}>
        <span className="collection-wallet"><span aria-hidden="true">◉</span> {state.coins.toLocaleString()} <small>コイン</small></span>
      </CollectionHeader>
      <div className="collection-body">
        <div className="collection-progress">
          <div>
            <p>集めたシール</p>
            <strong>{totalOwned}<span> / {STICKERS.length} 種類</span></strong>
            <progress aria-label="シールの収集状況" value={totalOwned} max={STICKERS.length} />
          </div>
          <div className="collection-featured" aria-hidden="true">
            {preview.map(sticker => <img key={sticker.id} src={sticker.imagePath} alt="" />)}
          </div>
        </div>
        <SeriesFilters value={tab} onChange={setTab} counts={counts} />
        <div className="collection-section-heading"><h2>{seriesLabel}</h2><span>{counts[tab]} 種類</span></div>
        <ul className="collection-grid">
          {stickersBySeries[tab].map(sticker => {
            const count = stickerCount(sticker.id);
            return (
              <li key={sticker.id}>
                {count > 0 ? (
                  <button type="button" className="collection-card" onClick={event => { openedFrom.current = event.currentTarget; setDetail(sticker); }}>
                    <div className="collection-card-art" data-series={sticker.series}>
                      <img src={sticker.imagePath} alt="" loading="lazy" />
                      {count > 1 && <span className="collection-count">×{count}</span>}
                    </div>
                    <span className="collection-card-name">{sticker.name}</span>
                  </button>
                ) : (
                  <div className="collection-card collection-card-locked">
                    <div className="collection-card-art" aria-hidden="true"><span className="collection-secret">✧</span></div>
                    <span className="collection-card-name">未入手</span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      {detail && (
        <div className="collection-overlay" role="dialog" aria-modal="true" aria-labelledby="collection-detail-name"
          onClick={closeDetail} onKeyDown={event => { if (event.key === 'Escape') closeDetail(); }}>
          <div className="collection-sheet" onClick={event => event.stopPropagation()}>
            <div className="collection-sheet-header">
              <div><p>{seriesLabel} ・ {stickerCount(detail.id)} まい</p><h2 id="collection-detail-name">{detail.name}</h2></div>
              <button type="button" className="collection-back" ref={closeButtonRef} onClick={closeDetail} aria-label="とじる">×</button>
            </div>
            <div className="collection-detail-art" data-series={detail.series}><img src={detail.imagePath} alt="" /></div>
          </div>
        </div>
      )}
    </main>
  );
}
