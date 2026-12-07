import { useState, useEffect, useRef } from 'react';
import { GACHA_COST, SQUEEZE_GACHA_COST, TOTAL_LEVELS } from '../utils/gameLogic.js';
import { getSeriesValue, STICKERS } from '../data/stickers.js';

import useLocalDate from './useLocalDate.js';
import { initializeGrowth, registerVisit, claimLoginBonus as applyLoginBonus } from '../utils/growthProgress.js';
import { localDateKey } from '../data/room.js';
import { applySessionResult } from '../utils/sessionProgress.js';
import { ROOM_THEMES, ROOM_DECORATIONS, STARTER_BUDDIES } from '../data/room.js';
import { reconcileRoomItems, recordAbacusStudy, setPlacedRoomItems } from '../utils/roomItemProgress.js';
import { collectWorksheetRewards } from '../utils/worksheetProgress.js';

const KEY = 'sticker-book-v2';
const KEY_V1 = 'sticker-book-v1';

const stickerSeriesMap = Object.fromEntries(STICKERS.map(s => [s.id, s.series]));

const DEFAULT_STATE = {
  buddyId: STARTER_BUDDIES[0],
  roomTheme: 'rose',
  roomDecorations: [],
  daily: null,
  examRecords: {},
  lastSessionId: null,
  abacusRecords: { sessions: [] },
  roomItems: { earned: {}, placed: [] },
  level: 1,
  coins: 100,
  stickerCounts: {},   // { [stickerId]: number } 枚数管理
  squeezeCounts: {},   // { [squeezeId]: number } スクイーズ個数管理
  levelStars: {},
  totalStars: 0,
  bestCombo: 0,
  totalPlayed: 0,
  levelPlayCount: {},
  bookPages: Array.from({ length: 10 }, () => ({ placed: [], colorIndex: 0, decos: [] })),
};

// stickerCounts から「所持している（count>=1）シールID配列」を導出
function deriveCollection(stickerCounts) {
  return Object.entries(stickerCounts)
    .filter(([, count]) => count >= 1)
    .map(([id]) => id);
}

// 旧データ（collection配列）からstickerCountsへマイグレーション
function migrateState(parsed) {
  if (parsed.stickerCounts) return parsed;
  const stickerCounts = {};
  if (Array.isArray(parsed.collection)) {
    for (const id of parsed.collection) {
      stickerCounts[id] = 1;
    }
  }
  return { ...parsed, stickerCounts };
}

function normalizeBookPages(rawPages) {
  return Array.from({ length: 10 }, (_, i) => {
    const page = Array.isArray(rawPages) ? rawPages[i] : undefined;
    if (Array.isArray(page)) return { placed: page, colorIndex: i % 5, decos: [] };
    if (!page || typeof page !== 'object') return { placed: [], colorIndex: 0, decos: [] };
    return {
      placed: Array.isArray(page.placed) ? page.placed : [],
      colorIndex: Number.isInteger(page.colorIndex) ? page.colorIndex : 0,
      decos: Array.isArray(page.decos) ? page.decos : [],
    };
  });
}

export function getLevelCoinMultiplier(playCount) {
  if (playCount === 0) return 1.0;
  if (playCount === 1) return 0.75;
  if (playCount === 2) return 0.5;
  return 0.3;
}

const EMPTY_WORKSHEET_HISTORY = [];

export function useGameState(worksheetHistory = EMPTY_WORKSHEET_HISTORY) {
  const today = useLocalDate();
  const [storageError, setStorageError] = useState(false);
  const [state, setState] = useState(() => {
    const load = () => {
    try {
      // 公開済みv1のシール配置を新しい10ページ形式へ変換し、収集や記録も引き継ぐ。
      const rawV2 = localStorage.getItem(KEY);
      if (!rawV2) {
        const rawV1 = localStorage.getItem(KEY_V1);
        if (rawV1) {
          const v1 = migrateState(JSON.parse(rawV1));
          const level = (typeof v1.level === 'number' && v1.level >= 1 && v1.level <= TOTAL_LEVELS) ? v1.level : DEFAULT_STATE.level;
          const coins = (typeof v1.coins === 'number' && v1.coins >= 0) ? v1.coins : DEFAULT_STATE.coins;
          const stickerCounts = (typeof v1.stickerCounts === 'object' && v1.stickerCounts !== null) ? v1.stickerCounts : DEFAULT_STATE.stickerCounts;
          const squeezeCounts = (typeof v1.squeezeCounts === 'object' && v1.squeezeCounts !== null) ? v1.squeezeCounts : DEFAULT_STATE.squeezeCounts;
          return { ...DEFAULT_STATE, ...v1, level, coins, stickerCounts, squeezeCounts,
            bookPages: normalizeBookPages(v1.bookPages) };
        }
        return DEFAULT_STATE;
      }
      const raw = rawV2;
      const parsed = JSON.parse(raw);
      const migrated = migrateState(parsed);
      const level = (typeof migrated.level === 'number' && migrated.level >= 1 && migrated.level <= TOTAL_LEVELS)
        ? migrated.level : DEFAULT_STATE.level;
      const coins = (typeof migrated.coins === 'number' && migrated.coins >= 0)
        ? migrated.coins : DEFAULT_STATE.coins;
      const stickerCounts = (typeof migrated.stickerCounts === 'object' && migrated.stickerCounts !== null)
        ? migrated.stickerCounts : DEFAULT_STATE.stickerCounts;
      const squeezeCounts = (typeof migrated.squeezeCounts === 'object' && migrated.squeezeCounts !== null)
        ? migrated.squeezeCounts : DEFAULT_STATE.squeezeCounts;
      const bookPages = normalizeBookPages(migrated.bookPages);
      return { ...DEFAULT_STATE, ...migrated, level, coins, stickerCounts, squeezeCounts, bookPages };
    } catch { return DEFAULT_STATE; }
    };
    const loaded = load();
    const buddyId = STARTER_BUDDIES.includes(loaded.buddyId) ? loaded.buddyId : STARTER_BUDDIES[0];
    const restored = reconcileRoomItems(initializeGrowth({ ...loaded, buddyId }), localDateKey()).state;
    return collectWorksheetRewards(restored, worksheetHistory);
  });

  useEffect(() => {
    setState(s => registerVisit(s, today));
  }, [today]);

  useEffect(() => {
    setState(s => collectWorksheetRewards(s, worksheetHistory));
  }, [worksheetHistory]);

  // collectionはstickerCountsから導出してstateに含める（既存コードとの互換性）
  const stateWithCollection = {
    ...state,
    collection: deriveCollection(state.stickerCounts),
    squeezeCollection: deriveCollection(state.squeezeCounts ?? {}),
  };

  useEffect(() => {
    // localStorageにはカウントのみ保存（導出値collection/squeezeCollectionは保存しない）
    const { collection: _col, squeezeCollection: _sq, ...toSave } = stateWithCollection;
    try { localStorage.setItem(KEY, JSON.stringify(toSave)); setStorageError(false); } catch { setStorageError(true); }
  }, [state]);

  function addCoins(n) {
    setState(s => ({ ...s, coins: s.coins + n }));
  }

  function spendCoins(n) {
    setState(s => ({ ...s, coins: Math.max(0, s.coins - n) }));
  }

  function levelUp() {
    setState(s => ({ ...s, level: Math.min(s.level + 1, TOTAL_LEVELS) }));
  }

  function saveStars(lvl, stars) {
    setState(s => {
      const key = String(lvl);
      const prev = s.levelStars[key] || 0;
      if (stars <= prev) return s;
      const newStars = { ...s.levelStars, [key]: stars };
      const total = Object.values(newStars).reduce((a, b) => a + b, 0);
      return { ...s, levelStars: newStars, totalStars: total };
    });
  }

  function updateBestCombo(combo) {
    setState(s => ({ ...s, bestCombo: Math.max(s.bestCombo, combo) }));
  }

  function incLevelPlayCount(lvl) {
    setState(s => {
      const key = String(lvl);
      const prev = s.levelPlayCount?.[key] ?? 0;
      return {
        ...s,
        levelPlayCount: { ...(s.levelPlayCount || {}), [key]: prev + 1 },
        totalPlayed: s.totalPlayed + 1,
      };
    });
  }

  const pullGachaResultRef = useRef(null);

  function pullGacha(sticker) {
    pullGachaResultRef.current = null;
    setState(s => {
      if (s.coins < GACHA_COST) return s;
      const prevCount = s.stickerCounts[sticker.id] ?? 0;
      const isNew = prevCount === 0;
      pullGachaResultRef.current = { isNew, newCount: prevCount + 1 };
      return {
        ...s,
        coins: s.coins - GACHA_COST,
        stickerCounts: {
          ...s.stickerCounts,
          [sticker.id]: prevCount + 1,
        },
      };
    });
    return pullGachaResultRef.current;
  }

  // setState更新関数内でのref書き込みはReactの最適化次第で遅延するため、
  // 最新stateのミラーrefから結果を先に計算する
  const latestStateRef = useRef(state);
  latestStateRef.current = state;

  function pullSqueezeGacha(squeeze) {
    const prevCount = latestStateRef.current.squeezeCounts?.[squeeze.id] ?? 0;
    const result = { isNew: prevCount === 0, newCount: prevCount + 1 };
    setState(s => ({
      ...s,
      coins: Math.max(0, s.coins - SQUEEZE_GACHA_COST),
      squeezeCounts: {
        ...(s.squeezeCounts ?? {}),
        [squeeze.id]: (s.squeezeCounts?.[squeeze.id] ?? 0) + 1,
      },
    }));
    return result;
  }

  // シール交換
  // giveId: 渡すシールID, receiveId: もらうシールID
  // giveCount: 渡す枚数, receiveCount: もらう枚数
  // 戻り値: true=成功, false=失敗（枚数不足など）
  const exchangeResultRef = useRef(null);

  function exchangeStickers(giveId, receiveId, giveCount, receiveCount) {
    exchangeResultRef.current = false;
    setState(s => {
      const haveCount = s.stickerCounts[giveId] ?? 0;
      if (haveCount < giveCount) return s;

      exchangeResultRef.current = true;
      const newCounts = { ...s.stickerCounts };
      newCounts[giveId] = haveCount - giveCount;
      newCounts[receiveId] = (newCounts[receiveId] ?? 0) + receiveCount;

      return { ...s, stickerCounts: newCounts };
    });
    return exchangeResultRef.current;
  }

  function updateBookPage(pageIndex, update) {
    if (pageIndex < 0 || pageIndex >= 10) return;
    setState(s => {
      const newPages = [...s.bookPages];
      newPages[pageIndex] = { ...newPages[pageIndex], ...update };
      return { ...s, bookPages: newPages };
    });
  }

  function completeSession(result) {
    const date = localDateKey();
    setState(s => reconcileRoomItems(applySessionResult(s, result, date), date, 'flash').state);
  }

  function completeAbacusStudy(result) {
    const date = localDateKey();
    const previous = latestStateRef.current;
    const predicted = recordAbacusStudy(previous, result, date);
    if (predicted.state === previous) return { newItems: [], reward: 0 };
    latestStateRef.current = predicted.state;
    setState(s => recordAbacusStudy(s, result, date).state);
    return { newItems: predicted.newItems, reward: predicted.state.abacusRecords?.sessions?.at(-1)?.reward ?? 0 };
  }

  function claimLoginBonus() {
    const date = localDateKey();
    setState(s => applyLoginBonus(s, date));
  }

  function updateRoom(update) {
    setState(s => {
      const next = { ...s };
      if (ROOM_THEMES.some(t => t.id === update.roomTheme)) next.roomTheme = update.roomTheme;
      if (STARTER_BUDDIES.includes(update.buddyId)) next.buddyId = update.buddyId;
      if (Array.isArray(update.roomDecorations)) next.roomDecorations = [...new Set(update.roomDecorations)].filter(id =>
        ROOM_DECORATIONS.some(d => d.id === id && s.totalPlayed >= d.sessions));
      return Array.isArray(update.roomPlacedItems) ? setPlacedRoomItems(next, update.roomPlacedItems) : next;
    });
  }

  return {
    state: stateWithCollection,
    today,
    storageError,
    claimLoginBonus,
    completeSession,
    completeAbacusStudy,
    updateRoom,
    addCoins,
    spendCoins,
    levelUp,
    saveStars,
    updateBestCombo,
    incLevelPlayCount,
    pullGacha,
    pullSqueezeGacha,
    exchangeStickers,
    updateBookPage,
  };
}
