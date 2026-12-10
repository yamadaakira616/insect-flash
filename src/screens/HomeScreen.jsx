import { useId } from 'react';
import MyRoom from '../components/MyRoom.jsx';
import { STICKERS } from '../data/stickers.js';
import { SQUEEZES } from '../data/squeeze.js';
import { GACHA_COST, SQUEEZE_GACHA_COST, TOTAL_LEVELS } from '../utils/gameLogic.js';
import '../atelier-home.css';

const ASSETS = import.meta.env.BASE_URL + 'assets/';
const sections = [
  { id: 'practice', label: 'れんしゅう', icon: '✦' },
  { id: 'collection', label: 'あつめる', icon: '◇' },
  { id: 'room', label: 'お部屋', icon: '⌂' },
  { id: 'records', label: 'きろく', icon: '▤' },
];
const picks = STICKERS.filter(sticker => sticker.collection === 'atelier-picks');

function Arrow() {
  return <span className="atelier-arrow" aria-hidden="true">→</span>;
}

function Coin() {
  return <span className="atelier-coin" aria-hidden="true">✦</span>;
}

function DailyBonus({ state, today, onClaim, onGrowth, storageError }) {
  const reward = state.growth?.loginDays?.[today];
  const rewardLabel = reward?.claimed ? 'きょうは受け取り済み' : `${reward?.coins ?? 100}コインを受け取る`;
  return (
    <section className="atelier-daily" aria-labelledby="atelier-daily-title">
      <div className="atelier-daily-title">
        <span className="atelier-gift" aria-hidden="true"><Coin /></span>
        <div>
          <h2 id="atelier-daily-title">ログインボーナス</h2>
          <p>{reward?.claimed ? `${reward.coins}コインをもらったよ` : 'きょうのプレゼント'}</p>
        </div>
      </div>
      <button type="button" disabled={!reward || reward.claimed} onClick={onClaim}>{rewardLabel}</button>
      {storageError && <p className="atelier-save-warning" role="alert">端末に保存できませんでした。<button type="button" onClick={onGrowth}>せいちょうノートで記録を保存</button></p>}
    </section>
  );
}

function PracticeCards({ onStudy, onWorksheet }) {
  return (
    <div className="atelier-method-grid">
      <button className="atelier-method atelier-method--abacus" type="button" onClick={onStudy}>
        <span className="atelier-method-copy"><strong>1〜100のそろばん</strong><small>れんしゅう・1分チャレンジ</small></span>
        <img src={ASSETS + 'room-items/toy-abacus.webp'} alt="" width="140" height="140" />
        <Arrow />
      </button>
      <button className="atelier-method atelier-method--worksheet" type="button" onClick={onWorksheet}>
        <span className="atelier-method-copy"><strong>100問けいさん</strong><small>5分テスト・じっくり練習</small></span>
        <span className="atelier-number-sheet" aria-hidden="true"><i /><i /><i /><b>＋</b></span>
        <Arrow />
      </button>
    </div>
  );
}

function Collection({ state, onEncyclopedia, onGacha, onStickerBook, onExchange, onSqueezeGacha, onSqueezeShelf }) {
  const owned = state.collection.length;
  return (
    <section className="atelier-pane" aria-labelledby="atelier-collection">
      <h2 id="atelier-collection">コレクション</h2>
      <div className="atelier-collection-grid">
        <article className="atelier-collection-card atelier-collection-card--stickers">
          <div className="atelier-collection-copy">
            <h3>シールガチャ</h3>
            <p>お気に入りを見つけよう</p>
            <button type="button" className="atelier-action" onClick={onGacha}>ガチャ <small>{GACHA_COST}コイン</small><Arrow /></button>
          </div>
          <div className="atelier-collection-art" aria-hidden="true">
            {picks.slice(0, 3).map(sticker => <img key={sticker.id} src={sticker.imagePath} alt="" loading="lazy" />)}
          </div>
        </article>
        <article className="atelier-collection-card atelier-collection-card--squeeze">
          <div className="atelier-collection-copy">
            <h3>スクイーズ</h3>
            <p>にぎって楽しむコレクション</p>
            <button type="button" className="atelier-action" onClick={onSqueezeGacha} disabled={state.coins < SQUEEZE_GACHA_COST}>スクイーズガチャ <small>{SQUEEZE_GACHA_COST}コイン</small><Arrow /></button>
            {state.coins < SQUEEZE_GACHA_COST && <p className="atelier-shortfall">あと{(SQUEEZE_GACHA_COST - state.coins).toLocaleString()}コイン</p>}
          </div>
          <img className="atelier-squeeze-preview" src={SQUEEZES[0].imagePath} alt="" loading="lazy" />
        </article>
      </div>
      <div className="atelier-link-list">
        <button type="button" onClick={onEncyclopedia}><span>シールずかん <small>{owned} / {STICKERS.length} まい</small></span><Arrow /></button>
        <button type="button" onClick={onStickerBook}><span>シールブック<small>お気に入りをはって飾る</small></span><Arrow /></button>
        <button type="button" onClick={onExchange}><span>シール交換屋さん</span><Arrow /></button>
        <button type="button" onClick={onSqueezeShelf}><span>スクイーズだな</span><Arrow /></button>
      </div>
    </section>
  );
}

export default function HomeScreen({ state, section = 'practice', onSectionChange, onPlay, onStudy, onWorksheet, onUpdateRoom, today, onClaimLogin, onGrowth, storageError, ...collectionActions }) {
  const mainTitle = useId();
  const level = state.level ?? 1;

  function openSection(id) {
    onSectionChange(id);
    document.documentElement.scrollTop = 0;
  }

  return (
    <div className="atelier-home">
      <header className="atelier-appbar">
        <div className="atelier-brand">
          <span className="atelier-mark" aria-hidden="true">✦</span>
          <h1 id={mainTitle}>シールとあんざんの<wbr />アトリエ</h1>
        </div>
        <nav className="atelier-nav" aria-label="アトリエのメニュー">
          {sections.map(({ id, label, icon }) => (
            <button type="button" key={id} aria-current={section === id ? 'page' : undefined} onClick={() => openSection(id)}>
              <span className="atelier-nav-icon" aria-hidden="true">{icon}</span><span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="atelier-wallet"><Coin /><b>{state.coins.toLocaleString('ja-JP')}</b><span>コイン</span></div>
      </header>
      <main aria-labelledby={mainTitle} className="atelier-content">
        {section === 'practice' && (
          <>
            <section className="atelier-hero" aria-labelledby="atelier-hero-title">
              <picture>
                <source media="(max-width: 640px)" srcSet={ASSETS + 'atelier-design/atelier-evening-mobile.webp'} />
                <img src={ASSETS + 'atelier-design/atelier-evening.webp'} alt="" fetchPriority="high" />
              </picture>
              <div className="atelier-hero-copy">
                <div className="atelier-level"><span aria-hidden="true">✦</span> レベル <b>{level}/{TOTAL_LEVELS}</b></div>
                <h2 id="atelier-hero-title">あんざんで、<br />ときめきを集めよう。</h2>
                <button type="button" className="atelier-action" onClick={onPlay}>フラッシュ暗算であそぶ<Arrow /></button>
              </div>
            </section>
            <DailyBonus {...{ state, today, onClaim: onClaimLogin, onGrowth, storageError }} />
            <section className="atelier-practice" aria-labelledby="atelier-practice">
              <h2 id="atelier-practice">れんしゅうメニュー</h2>
              <PracticeCards {...{ onStudy, onWorksheet }} />
            </section>
            <section className="atelier-discover" aria-labelledby="atelier-discover">
              <div><h2 id="atelier-discover">シールを集めよう</h2><span>{state.collection.length} / {STICKERS.length} まい</span></div>
              <button type="button" onClick={() => openSection('collection')}>ガチャとコレクション <Arrow /></button>
            </section>
          </>
        )}
        {section === 'collection' && <Collection state={state} {...collectionActions} />}
        {section === 'room' && <MyRoom state={state} onUpdate={onUpdateRoom} onPlay={onPlay} onStudy={onStudy} />}
        {section === 'records' && (
          <section className="atelier-pane" aria-labelledby="atelier-records">
            <h2 id="atelier-records">きろく</h2>
            <DailyBonus {...{ state, today, onClaim: onClaimLogin, onGrowth, storageError }} />
            <div className="atelier-records">
              <div><small>フラッシュ暗算</small><strong>Lv. {level}</strong></div>
              <div><small>集めたほし</small><strong>{state.totalStars}</strong></div>
              <div><small>最高コンボ</small><strong>{state.bestCombo}</strong></div>
            </div>
            <div className="atelier-link-list">
              <button type="button" onClick={onGrowth}><span>せいちょうノート<small>練習の記録やクリアした日</small></span><Arrow /></button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
