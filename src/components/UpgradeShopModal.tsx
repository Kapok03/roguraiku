import React, { useState } from 'react';
import { META_UPGRADES, getUpgradeCost, saveSaveData } from '../gameState';
import { PlayerSaveData, MetaUpgrade } from '../types';
import { sound } from '../audio';
import {
  Coins,
  Shield,
  Swords,
  Crosshair,
  Zap,
  Sparkles,
  Bomb,
  Snowflake,
  Skull,
  Activity,
  RefreshCw,
  Layers,
  X,
  Check,
} from 'lucide-react';

interface UpgradeShopModalProps {
  saveData: PlayerSaveData;
  onUpdateSave: (newSave: PlayerSaveData) => void;
  onClose: () => void;
}

export const UpgradeShopModal: React.FC<UpgradeShopModalProps> = ({
  saveData,
  onUpdateSave,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'base' | 'unlock'>('base');

  const filteredUpgrades = META_UPGRADES.filter((u) => u.category === activeTab);

  const handlePurchase = (upgrade: MetaUpgrade) => {
    const currentLevel = saveData.upgrades[upgrade.id] || 0;
    if (currentLevel >= upgrade.maxLevel) return;

    const cost = getUpgradeCost(upgrade, currentLevel);
    if (saveData.coins < cost) return;

    const updatedCoins = saveData.coins - cost;
    const updatedUpgrades = {
      ...saveData.upgrades,
      [upgrade.id]: currentLevel + 1,
    };

    const newSave: PlayerSaveData = {
      ...saveData,
      coins: updatedCoins,
      upgrades: updatedUpgrades,
    };

    sound.soundCoin();
    saveSaveData(newSave);
    onUpdateSave(newSave);
  };

  const getUpgradeIcon = (iconName: string) => {
    switch (iconName) {
      case 'Shield': return <Shield className="w-5 h-5 text-emerald-400" />;
      case 'Swords': return <Swords className="w-5 h-5 text-rose-400" />;
      case 'Coins': return <Coins className="w-5 h-5 text-amber-400" />;
      case 'Crosshair': return <Crosshair className="w-5 h-5 text-sky-400" />;
      case 'Zap': return <Zap className="w-5 h-5 text-yellow-400" />;
      case 'Sparkles': return <Sparkles className="w-5 h-5 text-purple-400" />;
      case 'Bomb': return <Bomb className="w-5 h-5 text-rose-500" />;
      case 'Snowflake': return <Snowflake className="w-5 h-5 text-cyan-400" />;
      case 'Skull': return <Skull className="w-5 h-5 text-emerald-400" />;
      case 'Activity': return <Activity className="w-5 h-5 text-indigo-400" />;
      case 'RefreshCw': return <RefreshCw className="w-5 h-5 text-amber-400" />;
      case 'Layers': return <Layers className="w-5 h-5 text-violet-400" />;
      default: return <Zap className="w-5 h-5 text-slate-300" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white font-display">
              恒久研究ラボ（永続強化）
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              獲得したコインで拠点を永続強化＆ローグライクカードプールを解放
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-950/60 border border-amber-600/40 text-amber-300 font-bold text-sm">
              <Coins className="w-4 h-4 text-amber-400" />
              <span className="font-mono tabular-nums">{saveData.coins.toLocaleString()} G</span>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex border-b border-slate-800 bg-slate-950/40 px-6 pt-2 gap-2">
          <button
            onClick={() => setActiveTab('base')}
            className={`px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer ${
              activeTab === 'base'
                ? 'border-cyan-400 text-cyan-300 bg-cyan-950/20'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            基礎ステータス強化
          </button>
          <button
            onClick={() => setActiveTab('unlock')}
            className={`px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer ${
              activeTab === 'unlock'
                ? 'border-purple-400 text-purple-300 bg-purple-950/20'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            ローグライク拡張・プール解放
          </button>
        </div>

        {/* Upgrades List */}
        <div className="p-4 sm:p-6 overflow-y-auto custom-scrollbar flex-1 space-y-3">
          {filteredUpgrades.map((upgrade) => {
            const currentLevel = saveData.upgrades[upgrade.id] || 0;
            const isMax = currentLevel >= upgrade.maxLevel;
            const cost = getUpgradeCost(upgrade, currentLevel);
            const canAfford = saveData.coins >= cost && !isMax;

            return (
              <div
                key={upgrade.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-slate-700 transition-colors gap-3"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-700/60 shrink-0">
                    {getUpgradeIcon(upgrade.icon)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-white text-base">{upgrade.jpName}</h4>
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {isMax ? 'MAX' : `Lv.${currentLevel} / ${upgrade.maxLevel}`}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{upgrade.description}</p>
                    <div className="text-xs text-cyan-400 font-semibold mt-1.5">
                      効果: {upgrade.effectLabel(currentLevel)}
                      {!isMax && (
                        <span className="text-slate-500 font-normal">
                          {' '}➔ {upgrade.effectLabel(currentLevel + 1)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 shrink-0">
                  {!isMax ? (
                    <>
                      <div className="flex items-center gap-1 text-xs text-amber-400 font-mono font-bold">
                        <Coins className="w-3.5 h-3.5" />
                        <span>{cost.toLocaleString()} G</span>
                      </div>
                      <button
                        onClick={() => handlePurchase(upgrade)}
                        disabled={!canAfford}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                          canAfford
                            ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 hover:scale-105 active:scale-95 shadow-md shadow-cyan-500/20'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/40'
                        }`}
                      >
                        {upgrade.category === 'unlock' && upgrade.maxLevel === 1 ? '解放する' : '強化する'}
                      </button>
                    </>
                  ) : (
                    <div className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-950/60 border border-emerald-600/40 text-emerald-400 text-xs font-bold">
                      <Check className="w-3.5 h-3.5" />
                      <span>強化完了</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between text-xs text-slate-400">
          <span>※ 購入した永続強化と解放カードは次回の防衛にも引き継がれます</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold transition-colors cursor-pointer"
          >
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
};
