import React from 'react';
import { Play, ShoppingBag, Dices, Shield, Zap, Coins, Trophy } from 'lucide-react';
import { PlayerSaveData } from '../types';

interface StartMenuModalProps {
  saveData: PlayerSaveData;
  onStartGame: () => void;
  onOpenShop: () => void;
}

export const StartMenuModal: React.FC<StartMenuModalProps> = ({
  saveData,
  onStartGame,
  onOpenShop,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl w-full max-w-lg p-6 sm:p-8 flex flex-col items-center text-center shadow-2xl relative overflow-hidden">
        {/* Ambient Top Glow */}
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-64 h-64 bg-cyan-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/80 border border-cyan-500/30 text-cyan-400 text-xs font-bold tracking-wider uppercase mb-3">
          <Dices className="w-3.5 h-3.5" />
          <span>3D Roguelike Survivor</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white font-display">
          DICE DEFENSE
        </h1>
        <p className="text-sm font-semibold text-cyan-400 mt-1">
          サイコロ防衛戦：3Dインクリメンタル × ローグライク
        </p>

        <p className="text-xs sm:text-sm text-slate-300 mt-3 max-w-sm leading-relaxed">
          奥から迫る敵の大群に3Dサイコロをスワイプ投擲！
          出目（1〜6）に応じた大ダメージ＆3択スキルで最強ビルドを構築せよ！
        </p>

        {/* Feature Highlights */}
        <div className="grid grid-cols-3 gap-2 w-full mt-5">
          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 flex flex-col items-center text-center">
            <Dices className="w-5 h-5 text-amber-400 mb-1" />
            <span className="text-[11px] font-bold text-white">出目判定</span>
            <span className="text-[10px] text-slate-400 mt-0.5">出目6でクリティカル</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 flex flex-col items-center text-center">
            <Zap className="w-5 h-5 text-cyan-400 mb-1" />
            <span className="text-[11px] font-bold text-white">スキルビルド</span>
            <span className="text-[10px] text-slate-400 mt-0.5">電撃・爆弾・巨大化</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 flex flex-col items-center text-center">
            <Shield className="w-5 h-5 text-purple-400 mb-1" />
            <span className="text-[11px] font-bold text-white">永続強化</span>
            <span className="text-[10px] text-slate-400 mt-0.5">カードプール自体を解放</span>
          </div>
        </div>

        {/* Player Record Bar */}
        <div className="w-full flex items-center justify-between mt-5 px-4 py-2.5 rounded-xl bg-slate-950/50 border border-slate-800 text-xs">
          <div className="flex items-center gap-1.5 text-slate-400">
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>最高記録:</span>
            <span className="font-bold text-white font-mono">Wave {saveData.highScoreWave}</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-400">
            <Coins className="w-4 h-4 text-amber-400" />
            <span>所持金:</span>
            <span className="font-bold text-amber-300 font-mono">{saveData.coins.toLocaleString()} G</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-3 w-full mt-6">
          <button
            onClick={onStartGame}
            className="flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-base tracking-wide shadow-xl shadow-cyan-500/25 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>防衛戦を開始する</span>
          </button>

          <button
            onClick={onOpenShop}
            className="flex items-center justify-center gap-2 py-3 px-6 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-sm transition-all hover:scale-[1.01] active:scale-[0.98] cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-purple-400" />
            <span>恒久研究ラボ（永続強化＆プール解放）</span>
          </button>
        </div>

        {/* How to play footnote */}
        <p className="text-[11px] text-slate-400 mt-4">
          操作方法: 画面下部を長押しスワイプして狙いを定めて放す、または敵をタップして即時投擲
        </p>
      </div>
    </div>
  );
};
