import React, { useEffect, useRef, useState } from 'react';
import { rollGacha, rollGachaLegend, rollGachaUltimate, SERIES, STICKERS } from '../data/stickers.js';
import { GACHA_COST } from '../utils/gameLogic.js';
import { playCapsuleCue } from '../utils/sound.js';
import CapsuleTheater from '../components/CapsuleTheater.jsx';
import '../gacha-reveal.css';

const picks = STICKERS.filter(sticker => sticker.collection === 'atelier-picks');
const seriesLabels = Object.fromEntries(SERIES.map(({ id, label }) => [id, label]));
const phaseOrder = ['turning', 'dispense', 'arrival', 'charge', 'unlock', 'burst', 'result'];
const phaseLengths = { turning: 2400, dispense: 1500, arrival: 1450, unlock: 1850, burst: 2000 };
const chargeLengths = { classic: 2100, aurora: 2600, legend: 3200, ultimate: 3900 };
const capsuleSeries = {
  normal: { tier: 'classic', colorName: 'パールホワイト' },
  'bonbon-drop': { tier: 'aurora', colorName: 'チェリーピンク' },
  marshmallow: { tier: 'aurora', colorName: 'ミントグリーン' },
  'shaka-shaka': { tier: 'aurora', colorName: 'すみれ色' },
  'water-seal': { tier: 'aurora', colorName: 'ソーダブルー' },
  oshiri: { tier: 'legend', colorName: 'コーラルオレンジ' },
  special: { tier: 'legend', colorName: 'ゴールド' },
  ultimate: { tier: 'ultimate', colorName: '虹色' },
};
const statusText = {
  turning: 'ガラガラ……どのカプセルかな？',
  dispense: '取り出し口の星が光った！',
  arrival: 'カプセルが落ちてきた！',
  charge: 'カプセルの中に光が集まっていく…',
  unlock: 'ひとつ、ふたつ……星のかぎがそろうよ！',
  burst: '星のとびらが開いた！',
};
const motionQuery = '(prefers-reduced-motion: reduce)';

function drawSticker() {
  const roll = Math.random();
  if (roll < 0.01) return rollGachaUltimate();
  if (roll < 0.018) return rollGachaLegend();
  return rollGacha();
}

function CapsuleMachine({ playing = false }) {
  return (
    <div className="capsule-machine" aria-hidden="true">
      <div className="capsule-machine__chamber">
        {['peach', 'mint', 'grape', 'lemon', 'rose', 'sky'].map(color => (
          <span key={color} className={`capsule-machine__ball ball-${color}`}>✦</span>
        ))}
      </div>
      <div className="capsule-machine__lid" /><i className="machine-crest">✦</i>
      <div className="capsule-machine__cabinet">
        <i className="capsule-machine__knob" />
        <i className="capsule-machine__chute">{playing && <span className="chute-shutter">✦</span>}</i>
      </div>
    </div>
  );
}

function MachineShow() {
  return (
    <div className="capsule-carousel capsule-carousel--show" aria-hidden="true">
      <div className="machine-proscenium">
        {Array.from({ length: 9 }, (_, index) => (
          <i key={index} style={{ '--lamp': index, '--arch': Math.abs(index - 4) ** 2 / 16 + 'rem' }} />
        ))}
      </div>
      <div className="machine-footlights" />
      <CapsuleMachine playing />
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

function CapsuleColorKey() {
  return (
    <details className="capsule-color-key">
      <summary>カプセルの色をみる</summary>
      <ul>
        {SERIES.map(({ id, label }) => (
          <li key={id} data-series={id}>
            <i className="capsule-swatch" aria-hidden="true" />
            <span>{label}<small>{capsuleSeries[id]?.colorName}</small></span>
          </li>
        ))}
      </ul>
    </details>
  );
}

export default function GachaScreen({ state, onBack, onPull }) {
  const [phase, setPhase] = useState('idle');
  const [prize, setPrize] = useState(null);
  const [skipMotion, setSkipMotion] = useState(false);
  const pending = useRef(false);
  const resultTitle = useRef(null);
  const canPull = state.coins >= GACHA_COST;
  const series = prize?.sticker.series;
  const tier = capsuleSeries[series]?.tier ?? 'classic';
  const playing = phase !== 'idle' && phase !== 'result';
  const atMachine = phase === 'turning' || phase === 'dispense';
  const scene = phase === 'idle' ? 'idle' : atMachine ? 'machine' : 'theater';
  const phaseLength = phase === 'charge' ? chargeLengths[tier] : phaseLengths[phase];

  function skipShow() {
    setSkipMotion(true);
    setPhase('result');
  }

  useEffect(() => {
    if (!playing) return;
    const pref = window.matchMedia?.(motionQuery);
    if (pref?.matches) {
      skipShow();
      return;
    }
    function onPreferenceChange(event) {
      if (event.matches) skipShow();
    }
    pref?.addEventListener?.('change', onPreferenceChange);
    const stopCue = playCapsuleCue(phase, tier);
    const timer = setTimeout(() => setPhase(phaseOrder[phaseOrder.indexOf(phase) + 1]), phaseLength);
    return () => {
      clearTimeout(timer);
      stopCue?.();
      pref?.removeEventListener?.('change', onPreferenceChange);
    };
  }, [phase, phaseLength, tier, playing]);

  useEffect(() => {
    if (phase === 'result') {
      pending.current = false;
      resultTitle.current?.focus({ preventScroll: true });
    }
  }, [phase, prize]);

  function handlePull(event) {
    if (pending.current || playing || !canPull || event.detail > 1) return;
    pending.current = true;
    const sticker = drawSticker();
    const previousCount = state.stickerCounts?.[sticker.id] ?? 0;
    onPull(sticker);
    setPrize({ sticker, count: previousCount + 1 });
    if (window.matchMedia?.(motionQuery)?.matches) skipShow();
    else {
      setSkipMotion(false);
      setPhase('turning');
    }
  }

  return (
    <main className="capsule-shop" data-phase={phase} data-scene={scene} data-tier={tier} data-series={series}
      style={playing ? { '--phase-duration': phaseLength + 'ms' } : undefined}>
      <header className="capsule-nav">
        <button type="button" onClick={onBack} className="capsule-back" aria-label="ホームにもどる">←</button>
        <h1>シールガチャ</h1>
        <span className="capsule-balance"><span aria-hidden="true">🪙</span> {state.coins.toLocaleString()}<small> コイン</small></span>
      </header>
      <div className="capsule-content">
        <section className="capsule-desk">
          {prize && <link rel="preload" as="image" href={prize.sticker.imagePath} />}
          {phase === 'idle' ? (
            <>
              <div className="capsule-carousel"><CapsuleMachine /></div>
              <button type="button" className="capsule-cta" onClick={handlePull} disabled={!canPull}>
                ガチャを引く <small>{GACHA_COST}コイン</small>
              </button>
              {!canPull && <p className="capsule-message">あと{GACHA_COST - state.coins}コインで引けます</p>}
            </>
          ) : (
            <>
              {atMachine ? (
                <MachineShow />
              ) : (
                <CapsuleTheater phase={phase} tier={tier} sticker={prize.sticker} skipMotion={skipMotion} />
              )}
              {playing ? (
                <div className="capsule-actions"><p role="status">{statusText[phase]}</p>
                  <button type="button" className="capsule-secondary" onClick={skipShow}>演出をスキップ</button>
                </div>
              ) : (
                <div className="capsule-receipt">
                  <p className="capsule-series"><i className="capsule-swatch" aria-hidden="true" />{seriesLabels[series]}</p>
                  <h2 tabIndex={-1} ref={resultTitle}>{prize.sticker.name}</h2>
                  <p className="capsule-message">{prize.count === 1 ? 'はじめての1まい！ シールずかんに登録したよ。' : `これで${prize.count}まい！ シールずかんに追加したよ。`}</p>
                  <button type="button" className="capsule-cta" onClick={handlePull} disabled={!canPull} aria-describedby={canPull ? undefined : 'redraw-shortfall'}>
                    もう一度引く <small>{GACHA_COST}コイン</small>
                  </button>
                  {!canPull && <p id="redraw-shortfall" className="capsule-message">あと{GACHA_COST - state.coins}コインで引けます</p>}
                  <button type="button" className="capsule-secondary" onClick={onBack}>ホームへ</button>
                </div>
              )}
            </>
          )}
        </section>
        {phase === 'idle' && <><CapsuleColorKey /><PicksShelf /></>}
      </div>
    </main>
  );
}
