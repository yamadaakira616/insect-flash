import { useEffect, useState } from 'react';
import { useGameState } from './hooks/useGameState.js';
import { useWorksheetSession } from './hooks/useWorksheetSession.js';
import GrowthScreen from './screens/GrowthScreen.jsx';
import AbacusStudyScreen from './screens/AbacusStudyScreen.jsx';
import WorksheetScreen from './screens/WorksheetScreen.jsx';
import HomeScreen from './screens/HomeScreen.jsx';
import LevelSelectScreen from './screens/LevelSelectScreen.jsx';
import GameScreen from './screens/GameScreen.jsx';
import GachaScreen from './screens/GachaScreen.jsx';
import EncyclopediaScreen from './screens/EncyclopediaScreen.jsx';
import StickerBookScreen from './screens/StickerBookScreen.jsx';
import StickerExchangeScreen from './screens/StickerExchangeScreen.jsx';
import SqueezeGachaScreen from './screens/SqueezeGachaScreen.jsx';
import SqueezeShelfScreen from './screens/SqueezeShelfScreen.jsx';
import { getBuddy } from './data/room.js';

const SCREEN = {
  HOME: 'HOME',
  GROWTH: 'GROWTH',
  ABACUS: 'ABACUS',
  WORKSHEET: 'WORKSHEET',
  LEVEL_SELECT: 'LEVEL_SELECT',
  GAME: 'GAME',
  GACHA: 'GACHA',
  ENCYCLOPEDIA: 'ENCYCLOPEDIA',
  STICKER_BOOK: 'STICKER_BOOK',
  EXCHANGE: 'EXCHANGE',
  SQUEEZE_GACHA: 'SQUEEZE_GACHA',
  SQUEEZE_SHELF: 'SQUEEZE_SHELF',
};

export default function App() {
  const [screen, setScreen] = useState(SCREEN.HOME);
  const [homeSection, setHomeSection] = useState('practice');
  const [selectedLevel, setSelectedLevel] = useState(null);
  const [gameMode, setGameMode] = useState('practice');
  const [worksheetEntry, setWorksheetEntry] = useState('menu');
  const worksheet = useWorksheetSession();
  const { state, today, storageError, claimLoginBonus, completeSession, completeAbacusStudy, updateRoom, pullGacha, pullSqueezeGacha, exchangeStickers, updateBookPage } = useGameState(worksheet.history);

  useEffect(() => {
    document.documentElement.scrollTop = 0;
  }, [screen]);

  if (screen === SCREEN.HOME) return (
    <HomeScreen
      state={state}
      section={homeSection}
      onSectionChange={setHomeSection}
      today={today}
      storageError={storageError}
      onClaimLogin={claimLoginBonus}
      onGrowth={() => setScreen(SCREEN.GROWTH)}
      onUpdateRoom={updateRoom}
      onPlay={() => setScreen(SCREEN.LEVEL_SELECT)}
      onStudy={() => setScreen(SCREEN.ABACUS)}
      onWorksheet={() => { setWorksheetEntry('menu'); setScreen(SCREEN.WORKSHEET); }}
      onEncyclopedia={() => setScreen(SCREEN.ENCYCLOPEDIA)}
      onGacha={() => setScreen(SCREEN.GACHA)}
      onStickerBook={() => setScreen(SCREEN.STICKER_BOOK)}
      onExchange={() => setScreen(SCREEN.EXCHANGE)}
      onSqueezeGacha={() => setScreen(SCREEN.SQUEEZE_GACHA)}
      onSqueezeShelf={() => setScreen(SCREEN.SQUEEZE_SHELF)}
    />
  );

  if (screen === SCREEN.GROWTH) return (
    <GrowthScreen state={state} today={today} storageError={storageError}
      onClaim={claimLoginBonus} onBack={() => setScreen(SCREEN.HOME)}
      worksheetHistory={worksheet.history}
      onWorksheetHistory={() => { setWorksheetEntry('history'); setScreen(SCREEN.WORKSHEET); }} />
  );

  if (screen === SCREEN.WORKSHEET) return (
    <WorksheetScreen worksheet={worksheet} walletStorageError={storageError} initialView={worksheetEntry} buddyImage={getBuddy(state.buddyId).imagePath}
      onExit={() => setScreen(worksheetEntry === 'history' ? SCREEN.GROWTH : SCREEN.HOME)} />
  );

  if (screen === SCREEN.ABACUS) return (
    <AbacusStudyScreen onExit={() => setScreen(SCREEN.HOME)} onComplete={completeAbacusStudy}
      existingRecords={state.abacusRecords} buddyImage={getBuddy(state.buddyId).imagePath} />
  );

  if (screen === SCREEN.LEVEL_SELECT) return (
    <LevelSelectScreen
      state={state}
      onBack={() => setScreen(SCREEN.HOME)}
      onSelect={(lvl, mode = 'practice') => { setSelectedLevel(lvl); setGameMode(mode); setScreen(SCREEN.GAME); }}
    />
  );

  if (screen === SCREEN.GAME) return (
    <GameScreen
      state={{ ...state, level: selectedLevel || state.level }}
      maxLevel={state.level}
      onBack={() => setScreen(SCREEN.LEVEL_SELECT)}
      mode={gameMode}
      onComplete={completeSession}
      onGrowth={() => setScreen(SCREEN.GROWTH)}
    />
  );

  if (screen === SCREEN.GACHA) return (
    <GachaScreen
      state={state}
      onBack={() => setScreen(SCREEN.HOME)}
      onPull={pullGacha}
    />
  );

  if (screen === SCREEN.SQUEEZE_GACHA) return (
    <SqueezeGachaScreen
      state={state}
      onBack={() => setScreen(SCREEN.HOME)}
      onPull={pullSqueezeGacha}
      onShelf={() => setScreen(SCREEN.SQUEEZE_SHELF)}
    />
  );

  if (screen === SCREEN.SQUEEZE_SHELF) return (
    <SqueezeShelfScreen
      state={state}
      onBack={() => setScreen(SCREEN.HOME)}
      onGacha={() => setScreen(SCREEN.SQUEEZE_GACHA)}
    />
  );

  if (screen === SCREEN.ENCYCLOPEDIA) return (
    <EncyclopediaScreen
      state={state}
      onBack={() => setScreen(SCREEN.HOME)}
    />
  );

  if (screen === SCREEN.STICKER_BOOK) return (
    <StickerBookScreen
      state={state}
      onBack={() => setScreen(SCREEN.HOME)}
      onUpdatePage={updateBookPage}
    />
  );

  if (screen === SCREEN.EXCHANGE) return (
    <StickerExchangeScreen
      state={state}
      onBack={() => setScreen(SCREEN.HOME)}
      onExchange={exchangeStickers}
    />
  );

  return null;
}
