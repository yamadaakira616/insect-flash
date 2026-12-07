import React, { useEffect, useRef, useState } from 'react';
import { rollGacha, rollGachaLegend, rollGachaUltimate, SERIES, STICKERS } from '../data/stickers.js';
import { GACHA_COST } from '../utils/gameLogic.js';
import { playGachaSlowTick, playGachaReveal } from '../utils/sound.js';
import '../gacha-reveal.css';

const picks = STICKERS.filter(sticker => sticker.collection === 'atelier-picks');
const seriesLabels = Object.fromEntries(SERIES.map(({ id, label }) => [id, label]));
const chimes = {
  'bonbon-drop': 'rare', marshmallow: 'rare', 'shaka-shaka': 'superRare',
  'water-seal': 'ultra', oshiri: 'ultra', special: 'legend', ultimate: 'legend',
};

function drawSticker() {
  const roll = Math.random();
  if (roll < 0.01) return rollGachaUltimate();
  if (roll < 0.018) return rollGachaLegend();
  return rollGacha();
}

function CapsuleMachine() {
  return (
    <div className="capsule-machine" aria-hidden="true">
      <div className="capsule-machine__chamber">
        {['peach', 'mint', 'grape', 'lemon', 'rose', 'sky'].map(color => (
          <span key={color} className={`capsule-machine__ball ball-${color}`}>✦</span>
        ))}
      </div>
      <div className="capsule-machine__lid" />
      <div className="capsule-machine__cabinet">
        <i className="capsule-machine__knob" /><i className="capsule-machine__chute" />
      </div>
    </div>
  );
}

function PrizeStage({ sticker, phase, skipMotion }) {
  const open = phase === 'result';
  return (
    <div className={`capsule-stage capsule-stage--${phase}`} data-series={sticker.series} data-skip-motion={skipMotion} aria-hidden="true">
      <div className="capsule-stage__halo" />
      {open && Array.from({ length: 12 }, (_, i) => (
        <i className="capsule-stage__spark" key={i} style={{ '--angle': `${i * 30}deg`, '--distance': i % 2 ? '5.7rem' : '6.5rem' }} />
      ))}
      <div className="capsule-shell"><i className="capsule-shell__top" /><i className="capsule-shell__base" /></div>
      {open && <img className="capsule-stage__prize" src={sticker.imagePath} alt="" />}
    </div>
  );
}

function PicksShelf() {
  if (!picks.length) return null;
  return (
    <section className="capsule-picks" aria-label="新しいシールの見本">
      <h2>仲間入りしたシール</h2>
      <ul>{picks.map(sticker => (
        <li key={sticker.id}><img src={sticker.imagePath} alt="" /><span>{sticker.name}</span></li>
      ))}</ul>
    </section>
  );
}

export default function GachaScreen({ state, onBack, onPull }) {
  const [phase, setPhase] = useState('idle');
  const [prize, setPrize] = useState(null);
  const [skipMotion, setSkipMotion] = useState(false);
  const pending = useRef(false);
  const timer = useRef(null);
  const resultTitle = useRef(null);
  const pullButton = useRef(null);
  const canPull = state.coins >= GACHA_COST;

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (phase === 'result') resultTitle.current?.focus({ preventScroll: true });
  }, [phase]);

  function reveal(sticker, immediate = false) {
    if (!pending.current) return;
    clearTimeout(timer.current);
    pending.current = false;
    setSkipMotion(immediate);
    setPhase('result');
    playGachaReveal(chimes[sticker.series] ?? 'common');
  }

  function handlePull() {
    if (pending.current || phase !== 'idle' || !canPull) return;
    pending.current = true;
    const sticker = drawSticker();
    const previousCount = state.stickerCounts?.[sticker.id] ?? 0;
    onPull(sticker);
    setPrize({ sticker, count: previousCount + 1 });
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      reveal(sticker, true);
    } else {
      setPhase('opening');
      playGachaSlowTick();
      timer.current = setTimeout(() => reveal(sticker), 1100);
    }
  }

  function resetToIdle() {
    setPrize(null);
    setSkipMotion(false);
    setPhase('idle');
    requestAnimationFrame(() => pullButton.current?.focus({ preventScroll: true }));
  }

  return (
    <main className="capsule-shop">
      <header className="capsule-nav">
        <button type="button" onClick={onBack} className="capsule-back" aria-label="ホームにもどる">←</button>
        <h1>シールガチャ</h1>
        <span className="capsule-balance"><span aria-hidden="true">🪙</span> {state.coins.toLocaleString()}<small> コイン</small></span>
      </header>
      <div className="capsule-content">
        <section className="capsule-desk">
          {phase === 'idle' ? (
            <>
              <CapsuleMachine />
              <button ref={pullButton} type="button" className="capsule-cta" onClick={handlePull} disabled={!canPull}>
                ガチャを引く <small>{GACHA_COST}コイン</small>
              </button>
              {!canPull && <p className="capsule-message">あと{GACHA_COST - state.coins}コインで引けます</p>}
            </>
          ) : (
            <>
              <PrizeStage phase={phase} sticker={prize.sticker} skipMotion={skipMotion} />
              {phase === 'opening' ? (
                <div className="capsule-actions"><p role="status">カプセルを開けています…</p>
                  <button type="button" className="capsule-secondary" onClick={() => reveal(prize.sticker, true)}>演出をスキップ</button>
                </div>
              ) : (
                <div className="capsule-receipt">
                  <p className="capsule-series">{seriesLabels[prize.sticker.series]}</p>
                  <h2 tabIndex={-1} ref={resultTitle}>{prize.sticker.name}</h2>
                  <p className="capsule-message">{prize.count === 1 ? 'はじめての1まい！ シールずかんに登録したよ。' : `これで${prize.count}まい！ シールずかんに追加したよ。`}</p>
                  <button type="button" className="capsule-cta" onClick={onBack}>ホームへ</button>
                  {canPull && <button type="button" className="capsule-secondary" onClick={resetToIdle}>ガチャの入口へ</button>}
                </div>
              )}
            </>
          )}
        </section>
        {phase === 'idle' && <PicksShelf />}
      </div>
    </main>
  );
}
