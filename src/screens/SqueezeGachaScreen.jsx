import { useState, useEffect, useRef } from 'react';
import Confetti from '../components/Confetti.jsx';
import GachaHeader from '../components/GachaHeader.jsx';
import '../gacha-reveal.css';
import '../squeeze-gacha.css';
import { rollSqueezeGacha, SQUEEZES, SQUEEZE_RARITY } from '../data/squeeze.js';
import { SQUEEZE_GACHA_COST } from '../utils/gameLogic.js';
import {
  playSqueezeSquish, playSqueezeBounce, playSqueezePop, playSqueezeRare,
} from '../utils/sound.js';

const RARITY_LABELS = Object.fromEntries(SQUEEZE_RARITY.map(r => [r.id, r.label]));
const shelfSamples = ['sq-n17', 'sq-n48', 'sq-n20'].map(id => SQUEEZES.find(item => item.id === id));

const GAUGE_FILL_MS = 1800;   // 長押しでゲージ満タンまでの時間
const GAUGE_DECAY_MS = 2600;  // 離した時にゲージが空になるまでの時間
const SQUISH_SFX_INTERVAL = 120;

function genPopParticles(rare) {
  const colors = rare
    ? ['#fbbf24', '#f59e0b', '#fde68a', '#fff7cc', '#fb923c']
    : ['#22d3ee', '#67e8f9', '#a5f3fc', '#f472b6', '#a78bfa', '#34d399'];
  return Array.from({ length: rare ? 32 : 22 }, (_, i) => {
    const angle = (i / (rare ? 32 : 22)) * Math.PI * 2;
    const dist = 60 + Math.random() * 110;
    return {
      id: i,
      dx: Math.cos(angle) * dist,
      dy: Math.sin(angle) * dist,
      color: colors[i % colors.length],
      size: 8 + Math.random() * 12,
    };
  });
}

export default function SqueezeGachaScreen({ state, onBack, onPull, onShelf }) {
  // phase: idle | drop | squeeze | pop | result
  const [phase, setPhase] = useState('idle');
  const [result, setResult] = useState(null);
  const [isNew, setIsNew] = useState(false);
  const [newCount, setNewCount] = useState(1);
  const [gauge, setGauge] = useState(0);
  const [holding, setHolding] = useState(false);
  const [particles, setParticles] = useState([]);
  const [flash, setFlash] = useState(false);
  const [rareBanner, setRareBanner] = useState(false);

  const pendingRef = useRef(null);   // rollしたスクイーズ(リビールまで非表示)
  const holdingRef = useRef(false);
  const gaugeRef = useRef(0);
  const rafRef = useRef(null);
  const lastTsRef = useRef(0);
  const sfxTsRef = useRef(0);
  const timerRef = useRef(null);
  const poppedRef = useRef(false);
  const resultTitle = useRef(null);

  const canPull = state.coins >= SQUEEZE_GACHA_COST;
  const isRare = result?.rarity === 'rare';

  useEffect(() => () => {
    cancelAnimationFrame(rafRef.current);
    clearTimeout(timerRef.current);
  }, []);

  useEffect(() => {
    if (phase === 'result') resultTitle.current?.focus({ preventScroll: true });
  }, [phase]);

  // ===== ガチャスタート =====
  function handlePull() {
    if (!canPull || phase !== 'idle') return;
    pendingRef.current = rollSqueezeGacha();
    poppedRef.current = false;
    gaugeRef.current = 0;
    setGauge(0);
    setPhase('drop');
    timerRef.current = setTimeout(() => {
      setPhase('squeeze');
      startGaugeLoop();
    }, 900);
  }

  // ===== ゲージループ =====
  function startGaugeLoop() {
    lastTsRef.current = performance.now();
    const step = ts => {
      const dt = ts - lastTsRef.current;
      lastTsRef.current = ts;
      const g = gaugeRef.current;
      const next = holdingRef.current
        ? Math.min(1, g + dt / GAUGE_FILL_MS)
        : Math.max(0, g - dt / GAUGE_DECAY_MS);
      gaugeRef.current = next;
      setGauge(next);

      if (holdingRef.current && ts - sfxTsRef.current > SQUISH_SFX_INTERVAL) {
        sfxTsRef.current = ts;
        playSqueezeSquish();
      }

      if (next >= 1 && !poppedRef.current) {
        poppedRef.current = true;
        doPop();
        return;
      }
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  }

  function startHold() {
    if (phase !== 'squeeze' || poppedRef.current) return;
    holdingRef.current = true;
    setHolding(true);
  }

  function endHold() {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    setHolding(false);
    if (!poppedRef.current) playSqueezeBounce();
  }

  // ===== 破裂 =====
  function doPop() {
    holdingRef.current = false;
    setHolding(false);
    const squeeze = pendingRef.current;
    const rare = squeeze.rarity === 'rare';

    setPhase('pop');
    setParticles(genPopParticles(rare));
    setFlash(true);
    playSqueezePop();
    timerRef.current = setTimeout(() => setFlash(false), 180);

    if (rare) {
      timerRef.current = setTimeout(() => {
        setRareBanner(true);
        playSqueezeRare();
        timerRef.current = setTimeout(() => finishReveal(squeeze), 1500);
      }, 300);
    } else {
      timerRef.current = setTimeout(() => finishReveal(squeeze), 700);
    }
  }

  function finishReveal(squeeze) {
    const { isNew: n, newCount: c } = onPull(squeeze);
    setResult(squeeze);
    setIsNew(n);
    setNewCount(c);
    setParticles([]);
    setRareBanner(false);
    setPhase('result');
  }

  // ===== リセット =====
  function resetToIdle() {
    setPhase('idle');
    setResult(null);
    setIsNew(false);
    setParticles([]);
    setFlash(false);
    setRareBanner(false);
    setGauge(0);
    gaugeRef.current = 0;
    poppedRef.current = false;
    pendingRef.current = null;
  }

  // ===== 描画 =====
  const squishScaleY = 1 - gauge * 0.5;
  const squishScaleX = 1 + gauge * 0.35;
  const wobbling = phase === 'squeeze' && gauge > 0.7;

  return (
    <main className="squeeze-shop" data-phase={phase}>
      <GachaHeader title="スクイーズガチャ" coins={state.coins} onBack={onBack} backLabel="もどる" />
      <div className="capsule-content">
        {phase === 'idle' && (
          <section className="squeeze-stage squeeze-intro">
            <div className="squeeze-display" aria-hidden="true">
              {shelfSamples.map(item => <img key={item.id} src={item.imagePath} alt="" />)}
            </div>
            <p>ながおしでにぎってあけよう！</p>
            <button type="button" onClick={handlePull} disabled={!canPull} className="capsule-cta">
              スクイーズガチャ！ <small>{SQUEEZE_GACHA_COST.toLocaleString()}コイン</small>
            </button>
            {!canPull && (
              <p className="capsule-message">コインが足りません（あと{SQUEEZE_GACHA_COST - state.coins}コイン）</p>
            )}
          </section>
        )}

        {(phase === 'drop' || phase === 'squeeze' || phase === 'pop') && (
          <section className="squeeze-stage squeeze-play">
            <p role="status">
              {phase === 'drop' && 'スクイーズとうじょう！'}
              {phase === 'squeeze' && (gauge > 0.7 ? 'もうすこし……！' : holding ? 'ぎゅ〜〜っ！' : 'ながおしでにぎって！')}
              {phase === 'pop' && '包みが開いた！'}
            </p>
            <button
              type="button"
              className="squeeze-package"
              data-wobble={wobbling}
              data-holding={holding}
              aria-label="長押しでスクイーズをにぎる"
              disabled={phase !== 'squeeze'}
              onPointerDown={startHold}
              onPointerUp={endHold}
              onPointerLeave={endHold}
              onPointerCancel={endHold}
              onKeyDown={event => {
                if (event.key === ' ' || event.key === 'Enter') {
                  event.preventDefault();
                  if (!event.repeat) startHold();
                }
              }}
              onKeyUp={event => {
                if (event.key === ' ' || event.key === 'Enter') endHold();
              }}
              onBlur={endHold}
              onContextMenu={event => event.preventDefault()}
              style={{ '--squeeze-x': squishScaleX, '--squeeze-y': squishScaleY }}
            >
              <span className="squeeze-wrap" aria-hidden="true"><b>?</b></span>
            </button>
            <div className="squeeze-meter" hidden={phase !== 'squeeze'}>
              <label htmlFor="squeeze-pressure">にぎりゲージ</label>
              <progress id="squeeze-pressure" value={gauge} max="1" />
            </div>
            {flash && <div className="squeeze-flash" aria-hidden="true" />}
            {particles.length > 0 && (
              <div className="squeeze-particles" aria-hidden="true">
                {particles.map(p => (
                  <i key={p.id} style={{
                    '--particle-size': p.size + 'px',
                    '--particle-color': p.color,
                    '--px': p.dx + 'px',
                    '--py': p.dy + 'px',
                  }} />
                ))}
              </div>
            )}
            {rareBanner && (
              <div className="squeeze-rare-callout" role="status">
                <i aria-hidden="true">✦</i>
                <strong>レア！！</strong>
                <span>とくべつなスクイーズ</span>
              </div>
            )}
          </section>
        )}

        {isNew && phase === 'result' && <Confetti active={true} />}

        {phase === 'result' && result && (
          <section className="squeeze-stage squeeze-result" data-rarity={result.rarity}>
            <span className="squeeze-rarity">{isRare && <i aria-hidden="true">✦ </i>}{RARITY_LABELS[result.rarity]}</span>
            <div className="squeeze-portrait"><img src={result.imagePath} alt="" /></div>
            <h2 ref={resultTitle} tabIndex={-1}>{result.name}</h2>
            <div className="squeeze-record">
              <strong>{isNew ? 'スクイーズだなに ならべたよ！' : 'すでに持ってるスクイーズ！'}</strong>
              <span>{isNew ? `${state.squeezeCollection.length}こ目をゲット！` : `これで ${newCount} こ目だよ！`}</span>
            </div>
            <button type="button" onClick={canPull ? resetToIdle : onBack} className="capsule-cta">
              {canPull ? 'もう一度にぎる！' : 'コインをためよう！'}
            </button>
            <div className="squeeze-result-links">
              <button type="button" onClick={onShelf} className="capsule-secondary">スクイーズだなを見る</button>
              <button type="button" onClick={onBack} className="capsule-secondary">ホームにもどる</button>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
