import React from 'react';
import { Volume2, VolumeX, ShoppingBag, Pause, Play, Shield, Coins, Sparkles, Crosshair } from 'lucide-react';
import { FloatingText, GameEngine } from '../gameEngine';

interface HUDProps {
  engine: GameEngine | null;
  baseHp: number;
  maxBaseHp: number;
  wave: number;
  waveProgress: number;
  coins: number;
  exp: number;
  expToNext: number;
  level: number;
  bossInfo: { name: string; hp: number; maxHp: number } | null;
  isPaused: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onTogglePause: () => void;
  onOpenShop: () => void;
  floatingTexts: FloatingText[];
}

export const HUD: React.FC<HUDProps> = ({
  engine,
  baseHp,
  maxBaseHp,
  wave,
  waveProgress,
  coins,
  exp,
  expToNext,
  level,
  bossInfo,
  isPaused,
  soundEnabled,
  onToggleSound,
  onTogglePause,
  onOpenShop,
  floatingTexts,
}) => {
  const hpRatio = Math.max(0, Math.min(1, baseHp / (maxBaseHp || 1)));
  const expRatio = Math.max(0, Math.min(1, exp / (expToNext || 1)));

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-3 sm:p-5 overflow-hidden z-20">
      {/* Top Header Bar */}
      <div className="flex items-start justify-between gap-2 sm:gap-4 w-full">
        {/* Wave & Defense Info (Left) */}
        <div className="flex flex-col gap-1.5 p-2.5 sm:p-3 rounded-2xl bg-slate-900/85 backdrop-blur-md border border-slate-800 shadow-xl pointer-events-auto min-w-[130px] sm:min-w-[160px]">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-cyan-400 font-display text-sm sm:text-base">WAVE {wave}</span>
            <span className="text-[11px] text-slate-400 font-mono">{waveProgress}%</span>
          </div>
          <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
            <div
              className="h-full bg-cyan-400 transition-all duration-300 rounded-full"
              style={{ width: `${waveProgress}%` }}
            />
          </div>
        </div>

        {/* Base HP (Center) */}
        <div className="flex flex-col items-center gap-1 p-2 sm:p-3 rounded-2xl bg-slate-900/85 backdrop-blur-md border border-slate-800 shadow-xl pointer-events-auto max-w-[280px] sm:max-w-xs w-full">
          <div className="flex items-center justify-between w-full text-xs font-bold">
            <div className="flex items-center gap-1.5 text-slate-300">
              <Shield className={`w-4 h-4 ${hpRatio < 0.3 ? 'text-rose-500 animate-pulse' : 'text-emerald-400'}`} />
              <span className="text-[11px] sm:text-xs">拠点耐久力</span>
            </div>
            <span className="font-mono text-xs text-white">
              {baseHp} / {maxBaseHp}
            </span>
          </div>
          <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
            <div
              className={`h-full transition-all duration-300 rounded-full ${
                hpRatio > 0.5 ? 'bg-emerald-500' : hpRatio > 0.25 ? 'bg-amber-500' : 'bg-rose-500 animate-pulse'
              }`}
              style={{ width: `${hpRatio * 100}%` }}
            />
          </div>
        </div>

        {/* EXP, Coins & Quick Tools (Right) */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <div className="hidden sm:flex flex-col gap-1.5 p-2.5 sm:p-3 rounded-2xl bg-slate-900/85 backdrop-blur-md border border-slate-800 shadow-xl min-w-[150px]">
            <div className="flex items-center justify-between text-xs font-bold">
              <div className="flex items-center gap-1 text-amber-300">
                <Coins className="w-3.5 h-3.5 text-amber-400" />
                <span className="font-mono text-xs">{coins.toLocaleString()} G</span>
              </div>
              <div className="flex items-center gap-1 text-purple-300">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Lv.{level}</span>
              </div>
            </div>
            <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
              <div
                className="h-full bg-purple-500 transition-all duration-200 rounded-full"
                style={{ width: `${expRatio * 100}%` }}
              />
            </div>
          </div>

          {/* Quick Buttons */}
          <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-slate-900/85 backdrop-blur-md border border-slate-800 shadow-xl">
            <button
              onClick={onOpenShop}
              title="永続強化ショップ"
              className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-purple-400" />
            </button>
            <button
              onClick={onToggleSound}
              title={soundEnabled ? '消音' : 'サウンドON'}
              className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-cyan-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
            </button>
            <button
              onClick={onTogglePause}
              title={isPaused ? '再開' : 'ポーズ'}
              className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {isPaused ? <Play className="w-4 h-4 text-emerald-400" /> : <Pause className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Mobile Status Strip */}
      <div className="sm:hidden flex items-center justify-between px-3 py-1.5 mt-1 rounded-xl bg-slate-900/70 border border-slate-800/80 text-xs">
        <div className="flex items-center gap-1 text-amber-300 font-mono font-bold">
          <Coins className="w-3.5 h-3.5 text-amber-400" />
          <span>{coins.toLocaleString()} G</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-purple-300 font-bold text-xs">Lv.{level}</span>
          <div className="w-20 h-1.5 bg-slate-950 rounded-full overflow-hidden">
            <div className="h-full bg-purple-500" style={{ width: `${expRatio * 100}%` }} />
          </div>
        </div>
      </div>

      {/* Boss Health Bar Overlay (Center Top when Boss is Active) */}
      {bossInfo && (
        <div className="self-center mt-2 flex flex-col items-center p-3 rounded-2xl bg-slate-950/90 border border-amber-500/50 shadow-2xl max-w-md w-full animate-in slide-in-from-top duration-300 pointer-events-auto">
          <div className="flex items-center justify-between w-full text-xs font-bold text-amber-400 mb-1">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              {bossInfo.name}
            </span>
            <span className="font-mono text-white">
              {bossInfo.hp} / {bossInfo.maxHp}
            </span>
          </div>
          <div className="w-full h-3 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all duration-200"
              style={{ width: `${Math.max(0, Math.min(100, (bossInfo.hp / bossInfo.maxHp) * 100))}%` }}
            />
          </div>
        </div>
      )}

      {/* Floating 3D Projected Damage Numbers */}
      {engine &&
        floatingTexts.map((ft) => {
          const coords = engine.getScreenCoordinates(ft.x, ft.y, ft.z);
          if (!coords.visible) return null;
          return (
            <div
              key={ft.id}
              className={`absolute font-black pointer-events-none select-none transition-opacity duration-300 ${
                ft.isCrit ? 'text-amber-300 text-lg sm:text-xl drop-shadow-[0_2px_8px_rgba(234,179,8,0.8)] scale-110' : 'text-white text-sm sm:text-base drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]'
              }`}
              style={{
                left: `${coords.x}px`,
                top: `${coords.y}px`,
                transform: 'translate(-50%, -100%)',
                opacity: Math.max(0, 1 - ft.life / 0.85),
              }}
            >
              {ft.text}
            </div>
          );
        })}

      {/* Bottom Controls / Aiming Hint */}
      <div className="self-center flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900/80 backdrop-blur-sm border border-slate-800 text-[11px] sm:text-xs text-slate-300 shadow-lg pointer-events-none mb-2">
        <Crosshair className="w-3.5 h-3.5 text-cyan-400" />
        <span>画面下部から奥へスワイプでダイス投擲 / 敵をタップで狙い撃ち</span>
      </div>
    </div>
  );
};
