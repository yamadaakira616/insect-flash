import React, { useState } from 'react';
import { getLevelConfig, TOTAL_LEVELS } from '../utils/gameLogic.js';
import { EXAM_STANDARDS } from '../data/examStandards.js';
import { getBuddy } from '../data/room.js';
import '../learning-ui.css';

const WORLDS = [
  { id: 1, name: 'はなのせかい', tone: 'rose', buddy: 'room-bunny' },
  { id: 2, name: 'まほうのせかい', tone: 'mint', buddy: 'room-kitten' },
  { id: 3, name: 'ほしのせかい', tone: 'lilac', buddy: 'room-penguin' },
];

const levelGroups = WORLDS.map(world => ({
  ...world,
  levels: Array.from({ length: TOTAL_LEVELS }, (_, i) => getLevelConfig(i + 1))
    .filter(config => config.world === world.id),
}));

export default function LevelSelectScreen({ state, onSelect, onBack }) {
  const [tab, setTab] = useState('practice');
  const isPractice = tab === 'practice';
  const buddy = getBuddy(state.buddyId);

  function switchTab(event) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 'practice' : event.key === 'End' ? 'exam' : isPractice ? 'exam' : 'practice';
    setTab(next);
    event.currentTarget.querySelector('#lesson-tab-' + next)?.focus();
  }

  return (
    <main className="learning-page">
      <header className="learning-header">
        <button type="button" className="round-back" aria-label="ホームへもどる" onClick={onBack}>←</button>
        <div><h1>フラッシュ暗算</h1></div>
      </header>
      <div className="learning-body">
        <div className="mode-tabs" role="tablist" aria-label="れんしゅうの種類" onKeyDown={switchTab}>
          <button type="button" role="tab" id="lesson-tab-practice" aria-selected={isPractice} aria-controls="lesson-panel" tabIndex={isPractice ? 0 : -1} onClick={() => setTab('practice')}>5問れんしゅう</button>
          <button type="button" role="tab" id="lesson-tab-exam" aria-selected={!isPractice} aria-controls="lesson-panel" tabIndex={isPractice ? -1 : 0} onClick={() => setTab('exam')}>検定チャレンジ</button>
        </div>
        <div id="lesson-panel" role="tabpanel" aria-labelledby={'lesson-tab-' + tab}>
          <section className="lesson-hero">
            <div className="lesson-hero-copy">
              <h2>{isPractice ? 'レベルをえらぶ' : '級をえらぶ'}</h2>
              {isPractice ? (
                <>
                  <p>3問せいかいで次のレベルへ。</p>
                  <button type="button" className="room-start" onClick={() => onSelect(state.level)}>Lv.{state.level} からつづける →</button>
                </>
              ) : (
                <p>15問中10問せいかいで目標達成。好きな級からえらべます。</p>
              )}
            </div>
            <img src={buddy.imagePath} alt="" width="136" height="136" />
          </section>
          {isPractice ? (
            <>
              <p className="lesson-help">🏅 は検定の桁数・口数・合計時間に合わせたレベルです。</p>
              {levelGroups.map(world => {
                const cleared = world.levels.filter(config => state.levelStars[config.level] > 0).length;
                return (
                  <section className="world-section" key={world.id} data-tone={world.tone}>
                    <div className="world-heading">
                      <img src={getBuddy(world.buddy).imagePath} alt="" width="46" height="46" loading="lazy" />
                      <div><h2>{world.name}</h2><span>{cleared} / {world.levels.length} クリア</span></div>
                      <progress value={cleared} max={world.levels.length} aria-label={world.name + 'のクリア数'} />
                    </div>
                    <div className="level-grid">
                      {world.levels.map(config => {
                        const { level, label, totalMs, digits, count, examGrade } = config;
                        const stars = state.levelStars[level] ?? 0;
                        const locked = level > state.level;
                        return (
                          <button type="button" key={level} data-current={level === state.level} disabled={locked} className={`level-tile ${examGrade ? 'exam-milestone' : ''}`} onClick={() => onSelect(level)}
                            aria-label={`レベル${level}、${label}、合計${totalMs / 1000}秒${examGrade ? `、${examGrade}条件` : ''}${locked ? '、未解放' : ''}`}>
                            <strong>{locked ? '🔒 ' : ''}Lv.{level}</strong>
                            <span>{digits}けた・{count}口</span>
                            <small>{Number((totalMs / 1000).toFixed(2))}秒</small>
                            {examGrade && <b>🏅 {examGrade}</b>}
                            <span className="tile-stars" aria-label={`${stars}つぼし`}>{'★'.repeat(stars)}{'☆'.repeat(3 - stars)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </>
          ) : (
            <>
              <p className="lesson-help">全国珠算教育連盟のフラッシュ暗算を参考にした練習です。答えは数字で入力し、解答時間は1問10秒です。通常の星とは別に記録します。</p>
              <div className="exam-grid">
                {EXAM_STANDARDS.map(config => {
                  const best = state.examRecords?.[config.level]?.best;
                  return (
                    <button type="button" key={config.level} className="exam-card" onClick={() => onSelect(config.level, 'exam')}>
                      <span className="exam-medal" aria-hidden="true">🏅</span>
                      <div>
                        <h3>{config.grade} チャレンジ</h3>
                        <strong>{config.digits}けた・{config.count}口・{config.totalSeconds}秒</strong>
                        <small>Lv.{config.level} と同じ条件 ／ {best != null ? `最高 ${best * 10}点` : '記録なし'}</small>
                      </div>
                      <span aria-hidden="true">→</span>
                    </button>
                  );
                })}
              </div>
              <details className="exam-sources">
                <summary>おうちの方へ：検定との対応について</summary>
                <p>正式な検定や合格認定ではありません。出題する数値は毎回ランダムに作ります。合計秒数には数字間の空白を含み、カウントダウン・解答時間は含みません。画面の描画精度は端末により変わります。</p>
                <p>15問・100点基準と解答10秒は連盟の公式資料を参照。級別の桁数・口数・秒数は対応教材の公開表を参照しています（2004年開始の表）。現行の全条件を保証するものではないため、受検先の教室でもご確認ください。20〜11級・7級と六段以上、一斉実施の30問方式は対象外です。確認日：2026年9月28日。</p>
                <a href="https://www.soroban.or.jp/exam/flash/" target="_blank" rel="noreferrer">全国珠算教育連盟の公式案内 ↗</a>
                <a href="https://www.soroban.or.jp/soroban-wp/wp-content/uploads/2021/08/1c15bd648993d28638cf42d4a9545530.pdf" target="_blank" rel="noreferrer">公式ソフトの説明書 ↗</a>
                <a href="https://nyan.c.ooco.jp/denn.html" target="_blank" rel="noreferrer">対応教材の公開レベル表 ↗</a>
              </details>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
