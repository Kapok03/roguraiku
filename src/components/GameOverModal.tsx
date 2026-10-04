import React from 'react';
import { Skull, Coins, Award, RotateCcw, ShoppingBag } from 'lucide-react';
import { PlayerSaveData } from '../types';

interface GameOverModalProps {
  wave: number;
  kills: number;
  coinsEarned: number;
  saveData: PlayerSaveData;
  onRetry: () => void;
  onOpenShop: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  wave,
  kills,
  coinsEarned,
  saveData,
  onRetry,
  onOpenShop,
}) => {
  const isNewHighScore = wave >= saveData.highScoreWave;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 sm:p-8 flex flex-col items-center text-center shadow-2xl relative overflow-hidden">
        {/* Glow backdrop */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-48 h-48 bg-rose-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="p-4 rounded-2xl bg-rose-950/60 border border-rose-500/30 text-rose-400 mb-4">
          <Skull className="w-10 h-10" />
        </div>

        <h2 className="text-2xl sm:text-3xl font-extrabold text-white font-display">
          拠点防衛ライン突破
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          敵の大群が拠点を破壊しました。獲得コインで能力を永続強化しよう！
        </p>

        {isNewHighScore && (
          <div className="mt-3 flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-950/60 border border-amber-500/40 text-amber-300 text-xs font-bold animate-pulse">
            <Award className="w-3.5 h-3.5" />
            <span>最高到達記録更新！</span>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-3 w-full mt-6 p-4 rounded-xl bg-slate-950/70 border border-slate-800">
          <div>
            <span className="text-[11px] text-slate-400 uppercase font-bold block">到達ウェーブ</span>
            <span className="text-2xl font-black text-cyan-400 font-mono tabular-nums">{wave}</span>
          </div>
          <div>
            <span className="text-[11px] text-slate-400 uppercase font-bold block">撃破数</span>
            <span className="text-2xl font-black text-white font-mono tabular-nums">{kills}</span>
          </div>
          <div>
            <span className="text-[11px] text-slate-400 uppercase font-bold block">獲得コイン</span>
            <span className="text-2xl font-black text-amber-400 font-mono tabular-nums">+{coinsEarned}</span>
          </div>
        </div>

        <div className="mt-3 text-xs text-slate-400 flex items-center gap-1.5">
          <span>現在の所持コイン:</span>
          <span className="font-bold text-amber-400 font-mono tabular-nums flex items-center gap-1">
            <Coins className="w-3.5 h-3.5" />
            {saveData.coins.toLocaleString()} G
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 w-full mt-6">
          <button
            onClick={onOpenShop}
            className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm shadow-lg shadow-purple-600/20 transition-all hover:scale-105 active:scale-95 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>永続強化ラボへ</span>
          </button>
          <button
            onClick={onRetry}
            className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm shadow-lg shadow-cyan-500/20 transition-all hover:scale-105 active:scale-95 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>もう一度防衛</span>
          </button>
        </div>
      </div>
    </div>
  );
};
