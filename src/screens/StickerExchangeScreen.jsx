import { useEffect, useRef, useState } from 'react';
import CollectionHeader, { SeriesFilters } from '../components/CollectionHeader.jsx';
import { STICKERS, getSeriesValue } from '../data/stickers.js';

// 交換先のポイントには手数料が含まれる。
function calcExchange(giveSeries, receiveSeries) {
  const sourceValue = getSeriesValue(giveSeries);
  const targetValue = getSeriesValue(receiveSeries) * 2;
  return sourceValue >= targetValue
    ? { giveCount: 1, receiveCount: Math.floor(sourceValue / targetValue) }
    : { giveCount: Math.ceil(targetValue / sourceValue), receiveCount: 1 };
}

function ExchangeTile({ sticker, selected, onSelect, count, note, short }) {
  return (
    <button type="button" className="exchange-tile" aria-pressed={selected} onClick={onSelect}>
      <div className="exchange-tile-meta">
        <span>{getSeriesValue(sticker.series)}pt</span>
        {count != null && <span>×{count}</span>}
      </div>
      <img src={sticker.imagePath} alt="" loading="lazy" />
      <span className="exchange-tile-name">{sticker.name}</span>
      {note && <small data-short={short || undefined}>{note}</small>}
    </button>
  );
}

export default function StickerExchangeScreen({ state, onBack, onExchange }) {
  const [receiveTab, setReceiveTab] = useState('normal');
  const [receiveSticker, setReceiveSticker] = useState(null);
  const [giveSticker, setGiveSticker] = useState(null);
  const [resultMsg, setResultMsg] = useState(null);
  const resultTimer = useRef(null);
  useEffect(() => () => clearTimeout(resultTimer.current), []);

  const stickerCounts = state.stickerCounts ?? {};
  const countOf = id => stickerCounts[id] ?? 0;
  const ownedStickers = STICKERS.filter(sticker => countOf(sticker.id) >= 1);
  const receiveStickers = STICKERS.filter(sticker => sticker.series === receiveTab);
  const exchange = receiveSticker && giveSticker && calcExchange(giveSticker.series, receiveSticker.series);
  const canExchange = Boolean(exchange && countOf(giveSticker.id) >= exchange.giveCount);

  function handleExchange() {
    if (!canExchange) return;
    const success = onExchange(giveSticker.id, receiveSticker.id, exchange.giveCount, exchange.receiveCount);
    if (success) {
      setResultMsg({
        type: 'success',
        text: `${giveSticker.name} ×${exchange.giveCount} → ${receiveSticker.name} ×${exchange.receiveCount} ゲット！`,
      });
      if (countOf(giveSticker.id) <= exchange.giveCount) setGiveSticker(null);
    } else {
      setResultMsg({ type: 'error', text: 'こうかんできませんでした' });
    }
    clearTimeout(resultTimer.current);
    resultTimer.current = setTimeout(() => setResultMsg(null), 2500);
  }

  return (
    <main className="collection-page">
      <CollectionHeader title="シール交換屋さん" onBack={onBack} />
      <div className="collection-body exchange-content">
        <section className="exchange-panel">
          <div className="collection-section-heading"><h2>あげるシール</h2><span>{ownedStickers.length} 種類</span></div>
          {ownedStickers.length > 0 ? (
            <div className="exchange-grid">
              {ownedStickers.map(sticker => {
                const selected = giveSticker?.id === sticker.id;
                const count = countOf(sticker.id);
                const rate = receiveSticker && calcExchange(sticker.series, receiveSticker.series);
                return <ExchangeTile key={sticker.id} sticker={sticker} selected={selected} count={count}
                  onSelect={() => setGiveSticker(selected ? null : sticker)}
                  short={rate && count < rate.giveCount}
                  note={rate && (rate.giveCount === 1 ? `→ ×${rate.receiveCount}` : `${rate.giveCount} まい必要`)} />;
              })}
            </div>
          ) : <p className="exchange-empty">シールをゲットしてからこうかんしよう。</p>}
        </section>

        <section className="exchange-panel">
          <div className="collection-section-heading"><h2>ほしいシール</h2></div>
          <SeriesFilters value={receiveTab} onChange={id => { setReceiveTab(id); setReceiveSticker(null); }} />
          <div className="exchange-grid">
            {receiveStickers.map(sticker => {
              const selected = receiveSticker?.id === sticker.id;
              const rate = giveSticker && calcExchange(giveSticker.series, sticker.series);
              return <ExchangeTile key={sticker.id} sticker={sticker} selected={selected}
                onSelect={() => setReceiveSticker(selected ? null : sticker)}
                note={rate && `×${rate.receiveCount} もらえる`} />;
            })}
          </div>
        </section>
      </div>
      <footer className="exchange-footer">
        <div className="exchange-footer-inner">
          {resultMsg && <p className="exchange-result" role="status" data-type={resultMsg.type}>{resultMsg.text}</p>}
          <div className="exchange-summary" aria-live="polite">
            {exchange ? (
              <>
                <span><strong>{giveSticker.name} ×{exchange.giveCount}</strong> → <strong>{receiveSticker.name} ×{exchange.receiveCount}</strong></span>
                {!canExchange && <small>あげるシールがあと {exchange.giveCount - countOf(giveSticker.id)} まい必要です</small>}
              </>
            ) : <span>{giveSticker ? 'ほしいシールをえらんでね' : 'あげるシールをえらんでね'}</span>}
          </div>
          <button type="button" className="collection-primary" onClick={handleExchange} disabled={!canExchange}>こうかんする</button>
        </div>
      </footer>
    </main>
  );
}
