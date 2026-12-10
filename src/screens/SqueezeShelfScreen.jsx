import { useState, useEffect, useRef } from 'react';
import CollectionHeader from '../components/CollectionHeader.jsx';
import { SQUEEZES } from '../data/squeeze.js';
import {
  playSqueezeSquish, playSqueezeBounce, playSqueezePop,
} from '../utils/sound.js';

const GAUGE_FILL_MS = 1400;
const GAUGE_DECAY_MS = 2000;
const SQUISH_SFX_INTERVAL = 120;

const RARE_SQUEEZES = SQUEEZES.filter(s => s.rarity === 'rare');
const NORMAL_SQUEEZES = SQUEEZES.filter(s => s.rarity === 'normal');

// ===== にぎって遊べる拡大モーダル =====
function SqueezePlayModal({ squeeze, count, onClose }) {
  const [gauge, setGauge] = useState(0);
  const [holding, setHolding] = useState(false);
  const [popped, setPopped] = useState(false);
  const [particles, setParticles] = useState([]);

  const holdingRef = useRef(false);
  const gaugeRef = useRef(0);
  const rafRef = useRef(null);
  const lastTsRef = useRef(0);
  const sfxTsRef = useRef(0);
  const timerRef = useRef(null);

  useEffect(() => {
    lastTsRef.current = performance.now();
    const step = ts => {
      const dt = ts - lastTsRef.current;
      lastTsRef.current = ts;
      const g = gaugeRef.current;
      const next = holdingRef.current
        ? Math.min(1, g + dt / GAUGE_FILL_MS)
        : Math.max(0, g - dt / GAUGE_DECAY_MS);

      if (next >= 1 && gaugeRef.current < 1) {
        // ポンッ! → 小さく弾けてぷるんと戻る(何も消費しない)
        holdingRef.current = false;
        setHolding(false);
        setPopped(true);
        playSqueezePop();
        setParticles(Array.from({ length: 14 }, (_, i) => {
          const angle = (i / 14) * Math.PI * 2;
          const dist = 50 + Math.random() * 60;
          return {
            id: `${Date.now()}-${i}`,
            dx: Math.cos(angle) * dist,
            dy: Math.sin(angle) * dist,
            color: ['#f472b6', '#22d3ee', '#fbbf24', '#a78bfa', '#34d399'][i % 5],
            size: 6 + Math.random() * 8,
          };
        }));
        timerRef.current = setTimeout(() => {
          setPopped(false);
          setParticles([]);
        }, 800);
        gaugeRef.current = 0;
        setGauge(0);
      } else {
        gaugeRef.current = next;
        setGauge(next);
      }

      if (holdingRef.current && ts - sfxTsRef.current > SQUISH_SFX_INTERVAL) {
        sfxTsRef.current = ts;
        playSqueezeSquish();
      }
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafRef.current);
      clearTimeout(timerRef.current);
    };
  }, []);

  function startHold() {
    holdingRef.current = true;
    setHolding(true);
  }
  function endHold() {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    setHolding(false);
    playSqueezeBounce();
  }

  const closeButton = useRef(null);
  useEffect(() => { closeButton.current?.focus(); }, []);

  const squishScaleY = 1 - gauge * 0.45;
  const squishScaleX = 1 + gauge * 0.3;

  return (
    <div className="collection-overlay squeeze-overlay" role="dialog" aria-modal="true" aria-labelledby="squeeze-name"
         onClick={onClose} onKeyDown={event => { if (event.key === 'Escape') onClose(); }}>
      <div className="squeeze-play-sheet"
           onClick={e => e.stopPropagation()}
           style={{ touchAction: 'none' }}>
        <h2 id="squeeze-name">{squeeze.name}</h2>
        <p className="squeeze-play-count">
          {squeeze.rarity === 'rare' ? '⭐ レア' : 'ノーマル'}・{count}こ持ってる
        </p>

        <div className="relative"
             onPointerDown={startHold}
             onPointerUp={endHold}
             onPointerLeave={endHold}
             onPointerCancel={endHold}
             onContextMenu={e => e.preventDefault()}
             style={{
               cursor: 'pointer',
               WebkitUserSelect: 'none', userSelect: 'none', WebkitTouchCallout: 'none',
             }}>
          {particles.map(p => (
            <div key={p.id} style={{
              position: 'absolute',
              width: p.size, height: p.size, borderRadius: '50%',
              background: p.color,
              top: '50%', left: '50%',
              animation: 'shelfParticle 0.7s ease-out forwards',
              '--px': `${p.dx}px`, '--py': `${p.dy}px`,
              zIndex: 5, pointerEvents: 'none',
            }}/>
          ))}
          <div style={{
            width: 'min(210px, 60vw)', height: 'min(210px, 60vw)', borderRadius: 24,
            background: 'white',
            boxShadow: squeeze.rarity === 'rare'
              ? '0 0 0 4px #ead1a4, 0 12px 40px #b0863840'
              : '0 0 0 4px #d8c4e8, 0 12px 40px #795ba436',
            transform: popped
              ? 'scale(1.12)'
              : `scaleY(${squishScaleY}) scaleX(${squishScaleX})`,
            transformOrigin: 'center bottom',
            transition: holding ? 'transform 0.05s linear' : 'transform 0.3s cubic-bezier(0.34,1.8,0.64,1)',
            overflow: 'hidden', pointerEvents: 'none',
          }}>
            <img src={squeeze.imagePath} alt={squeeze.name}
                 style={{ width: '100%', height: '100%', objectFit: 'contain' }}/>
          </div>
        </div>

        <p className="squeeze-instruction">
          {holding ? '💪 ぎゅ〜〜っ!' : popped ? '💥 ポンッ!' : '👇 ながおしでにぎってあそぼう!'}
        </p>

        <button ref={closeButton} type="button" onClick={onClose} className="collection-primary">
          とじる
        </button>
      </div>
      <style>{`
        @keyframes shelfParticle {
          from { transform: translate(-50%,-50%) scale(1); opacity: 1; }
          to   { transform: translate(calc(-50% + var(--px)), calc(-50% + var(--py))) scale(0.1); opacity: 0; }
        }
      `}</style>
    </div>
  );
}

function ShelfCell({ squeeze, count, onOpen }) {
  const owned = count > 0;
  return owned ? (
    <button type="button" className="squeeze-shelf-cell" onClick={event => onOpen(squeeze, event.currentTarget)}>
      <img src={squeeze.imagePath} alt="" loading="lazy" />
      <span className="squeeze-shelf-name">{squeeze.name}</span>
      {count > 1 && <span className="collection-count">×{count}</span>}
    </button>
  ) : (
    <div className="squeeze-shelf-cell squeeze-shelf-hidden" role="img" aria-label="ひみつのスクイーズ">
      <span aria-hidden="true">✧</span>
    </div>
  );
}

export default function SqueezeShelfScreen({ state, onBack, onGacha }) {
  const [playTarget, setPlayTarget] = useState(null);
  const lastTrigger = useRef(null);
  const counts = state.squeezeCounts ?? {};
  const ownedCount = state.squeezeCollection.length;
  const favorites = SQUEEZES.filter(toy => counts[toy.id] > 0).slice(0, 3);
  const preview = favorites.length ? favorites : NORMAL_SQUEEZES.slice(0, 3);

  function openPlay(squeeze, trigger) {
    lastTrigger.current = trigger;
    setPlayTarget(squeeze);
  }

  function closePlay() {
    setPlayTarget(null);
    lastTrigger.current?.focus();
  }

  return (
    <main className="collection-page">
      <CollectionHeader title="スクイーズだな" onBack={onBack} />
      <div className="collection-body">
        <div className="collection-progress squeeze-shelf-progress">
          <div>
            <p>集めたスクイーズ</p>
            <strong>{ownedCount}<span> / {SQUEEZES.length} 種類</span></strong>
            <progress aria-label="スクイーズの収集状況" value={ownedCount} max={SQUEEZES.length} />
          </div>
          <div className="collection-featured squeeze-featured" aria-hidden="true">
            {preview.map(toy => <img key={toy.id} src={toy.imagePath} alt="" />)}
          </div>
        </div>
        {[['レア', RARE_SQUEEZES], ['ノーマル', NORMAL_SQUEEZES]].map(([label, toys]) => (
          <section key={label} className="squeeze-shelf" data-rare={label === 'レア'}>
            <div className="collection-section-heading">
              <h2>{label}</h2><span>{toys.filter(toy => counts[toy.id] > 0).length} / {toys.length} 種類</span>
            </div>
            <div className="squeeze-shelf-grid">
              {toys.map(toy => <ShelfCell key={toy.id} squeeze={toy} count={counts[toy.id] ?? 0} onOpen={openPlay} />)}
            </div>
          </section>
        ))}
        <button type="button" className="collection-primary squeeze-shelf-cta" onClick={onGacha}>スクイーズガチャへ <span aria-hidden="true">→</span></button>
      </div>
      {playTarget && (
        <SqueezePlayModal squeeze={playTarget} count={counts[playTarget.id] ?? 0} onClose={closePlay} />
      )}
    </main>
  );
}
