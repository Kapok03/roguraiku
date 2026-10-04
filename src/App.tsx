import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GameEngine, FloatingText } from './gameEngine';
import {
  GameState,
  PlayerSaveData,
  InGameRunStats,
  RoguelikeCard,
} from './types';
import {
  loadSaveData,
  createInitialRunStats,
  getAvailableCards,
  saveSaveData,
} from './gameState';
import { sound } from './audio';
import { HUD } from './components/HUD';
import { LevelUpModal } from './components/LevelUpModal';
import { UpgradeShopModal } from './components/UpgradeShopModal';
import { GameOverModal } from './components/GameOverModal';
import { StartMenuModal } from './components/StartMenuModal';

export default function App() {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);

  // High level Game State
  const [gameState, setGameState] = useState<GameState>('MENU');
  const [saveData, setSaveData] = useState<PlayerSaveData>(() => loadSaveData());

  // HUD Dynamic Values
  const [baseHp, setBaseHp] = useState<number>(100);
  const [maxBaseHp, setMaxBaseHp] = useState<number>(100);
  const [wave, setWave] = useState<number>(1);
  const [waveProgress, setWaveProgress] = useState<number>(0);
  const [runCoins, setRunCoins] = useState<number>(0);
  const [exp, setExp] = useState<number>(0);
  const [expToNext, setExpToNext] = useState<number>(60);
  const [level, setLevel] = useState<number>(1);
  const [bossInfo, setBossInfo] = useState<{ name: string; hp: number; maxHp: number } | null>(null);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  // Level Up Cards
  const [levelUpChoices, setLevelUpChoices] = useState<RoguelikeCard[]>([]);
  const [rerollsRemaining, setRerollsRemaining] = useState<number>(0);

  // Game Over Info
  const [gameOverInfo, setGameOverInfo] = useState<{ wave: number; kills: number; coins: number }>({
    wave: 1,
    kills: 0,
    coins: 0,
  });

  // Track run stats in state to sync with engine
  const runStatsRef = useRef<InGameRunStats>(createInitialRunStats(saveData));

  // Sync floating texts from engine for HUD overlay
  useEffect(() => {
    let animId: number;
    const updateOverlay = () => {
      if (engineRef.current && (gameState === 'PLAYING' || gameState === 'LEVEL_UP_PAUSE')) {
        setFloatingTexts([...engineRef.current.floatingTexts]);
      }
      animId = requestAnimationFrame(updateOverlay);
    };
    animId = requestAnimationFrame(updateOverlay);
    return () => cancelAnimationFrame(animId);
  }, [gameState]);

  // Roll 3-4 random cards from available pool
  const generateCardChoices = useCallback((data: PlayerSaveData) => {
    const pool = getAvailableCards(data);
    const count = (data.upgrades['feature_fourth_slot'] || 0) > 0 ? 4 : 3;

    // Shuffle pool
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, Math.min(count, shuffled.length));
  }, []);

  // Start or Restart Defense
  const handleStartDefense = () => {
    // Clean up previous engine
    if (engineRef.current) {
      engineRef.current.destroy();
      engineRef.current = null;
    }

    if (!containerRef.current) return;

    const initialRunStats = createInitialRunStats(saveData);
    runStatsRef.current = initialRunStats;

    // Setup reroll count from meta upgrade
    const rerollLvl = saveData.upgrades['feature_reroll'] || 0;
    setRerollsRemaining(rerollLvl);

    const hpLevel = saveData.upgrades['base_hp'] || 0;
    const initialMaxHp = 100 + hpLevel * 35;
    setBaseHp(initialMaxHp);
    setMaxBaseHp(initialMaxHp);
    setWave(1);
    setWaveProgress(0);
    setRunCoins(0);
    setExp(0);
    setExpToNext(60);
    setLevel(1);
    setBossInfo(null);
    setIsPaused(false);

    // Initialize 3D Engine
    const engine = new GameEngine(
      containerRef.current,
      saveData,
      initialRunStats,
      {
        onHpChange: (current, max) => {
          setBaseHp(current);
          setMaxBaseHp(max);
        },
        onExpChange: (cur, next, lvl) => {
          setExp(cur);
          setExpToNext(next);
          setLevel(lvl);
        },
        onCoinGain: () => {
          if (engineRef.current) {
            setRunCoins(engineRef.current.runCoins);
            setSaveData({ ...saveData, coins: engineRef.current.saveData.coins });
          }
        },
        onWaveChange: (w, prog) => {
          setWave(w);
          setWaveProgress(prog);
        },
        onLevelUp: () => {
          // Pause physics
          if (engineRef.current) {
            engineRef.current.isPaused = true;
          }
          setLevelUpChoices(generateCardChoices(saveData));
          setGameState('LEVEL_UP_PAUSE');
        },
        onBossSpawn: (name, hp, max) => {
          setBossInfo({ name, hp, maxHp: max });
        },
        onBossUpdate: (hp, max) => {
          setBossInfo((prev) => (prev ? { ...prev, hp, maxHp: max } : null));
        },
        onBossDefeated: () => {
          setBossInfo(null);
        },
        onGameOver: (finalWave, kills, coins) => {
          setGameOverInfo({ wave: finalWave, kills, coins });
          saveSaveData(saveData);
          setGameState('GAME_OVER');
        },
      }
    );

    engineRef.current = engine;
    setGameState('PLAYING');
  };

  // Card Selection Handler
  const handleSelectCard = (card: RoguelikeCard) => {
    if (engineRef.current) {
      card.apply(engineRef.current.runStats);
      engineRef.current.isPaused = false;
    }
    setGameState('PLAYING');
  };

  // Reroll Cards Handler
  const handleRerollCards = () => {
    if (rerollsRemaining <= 0) return;
    setRerollsRemaining((prev) => prev - 1);
    sound.soundThrow();
    setLevelUpChoices(generateCardChoices(saveData));
  };

  // Sound Toggle
  const handleToggleSound = () => {
    const next = !soundEnabled;
    sound.enabled = next;
    setSoundEnabled(next);
  };

  // Pause Toggle
  const handleTogglePause = () => {
    if (engineRef.current) {
      engineRef.current.isPaused = !engineRef.current.isPaused;
      setIsPaused(engineRef.current.isPaused);
    }
  };

  // Open / Close Shop
  const handleOpenShop = () => {
    if (engineRef.current) {
      engineRef.current.isPaused = true;
    }
    setGameState('UPGRADE_SHOP');
  };

  const handleCloseShop = () => {
    if (engineRef.current && baseHp > 0) {
      engineRef.current.isPaused = false;
      setGameState('PLAYING');
    } else {
      setGameState('MENU');
    }
  };

  const handleUpdateSaveData = (newSave: PlayerSaveData) => {
    setSaveData(newSave);
    if (engineRef.current) {
      engineRef.current.saveData = newSave;
    }
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 font-sans select-none">
      {/* Three.js Canvas Container */}
      <div ref={containerRef} className="absolute inset-0 z-0 w-full h-full" />

      {/* In-Game HUD (shown when playing or during level up pause) */}
      {(gameState === 'PLAYING' || gameState === 'LEVEL_UP_PAUSE') && (
        <HUD
          engine={engineRef.current}
          baseHp={baseHp}
          maxBaseHp={maxBaseHp}
          wave={wave}
          waveProgress={waveProgress}
          coins={saveData.coins}
          exp={exp}
          expToNext={expToNext}
          level={level}
          bossInfo={bossInfo}
          isPaused={isPaused}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          onTogglePause={handleTogglePause}
          onOpenShop={handleOpenShop}
          floatingTexts={floatingTexts}
        />
      )}

      {/* Start Title Screen Modal */}
      {gameState === 'MENU' && (
        <StartMenuModal
          saveData={saveData}
          onStartGame={handleStartDefense}
          onOpenShop={() => setGameState('UPGRADE_SHOP')}
        />
      )}

      {/* Level Up Roguelike 3-4 Card Choice Modal */}
      {gameState === 'LEVEL_UP_PAUSE' && (
        <LevelUpModal
          cards={levelUpChoices}
          onSelectCard={handleSelectCard}
          onReroll={handleRerollCards}
          rerollsLeft={rerollsRemaining}
        />
      )}

      {/* Incremental Upgrade Shop Modal */}
      {gameState === 'UPGRADE_SHOP' && (
        <UpgradeShopModal
          saveData={saveData}
          onUpdateSave={handleUpdateSaveData}
          onClose={handleCloseShop}
        />
      )}

      {/* Game Over Modal */}
      {gameState === 'GAME_OVER' && (
        <GameOverModal
          wave={gameOverInfo.wave}
          kills={gameOverInfo.kills}
          coinsEarned={gameOverInfo.coins}
          saveData={saveData}
          onRetry={handleStartDefense}
          onOpenShop={() => setGameState('UPGRADE_SHOP')}
        />
      )}
    </div>
  );
}
