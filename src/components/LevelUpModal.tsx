import React from 'react';
import { RoguelikeCard } from '../types';
import { Sparkles, RefreshCw, Zap, Shield, Bomb, Snowflake, Skull, Activity, Dices, Maximize2, ChevronsUp, Award } from 'lucide-react';

interface LevelUpModalProps {
  cards: RoguelikeCard[];
  onSelectCard: (card: RoguelikeCard) => void;
  onReroll: () => void;
  rerollsLeft: number;
}

const RARITY_THEMES = {
  common: {
    border: 'border-slate-700 hover:border-slate-500',
    bg: 'bg-slate-900/90',
    tag: 'text-slate-400 bg-slate-800',
    label: 'COMMON',
    glow: 'hover:shadow-slate-500/10',
  },
  rare: {
    border: 'border-sky-600/70 hover:border-sky-400',
    bg: 'bg-sky-950/90',
    tag: 'text-sky-300 bg-sky-900/60',
    label: 'RARE',
    glow: 'hover:shadow-sky-500/25',
  },
  epic: {
    border: 'border-purple-600/80 hover:border-purple-400',
    bg: 'bg-purple-950/90',
    tag: 'text-purple-300 bg-purple-900/60',
    label: 'EPIC',
    glow: 'hover:shadow-purple-500/30',
  },
  legendary: {
    border: 'border-amber-500 hover:border-amber-300',
    bg: 'bg-amber-950/90',
    tag: 'text-amber-300 bg-amber-900/60',
    label: 'LEGENDARY',
    glow: 'hover:shadow-amber-500/40',
  },
};

export const LevelUpModal: React.FC<LevelUpModalProps> = ({
  cards,
  onSelectCard,
  onReroll,
  rerollsLeft,
}) => {
  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'Dices': return <Dices className="w-8 h-8 text-amber-400" />;
      case 'Maximize2': return <Maximize2 className="w-8 h-8 text-emerald-400" />;
      case 'ZapFast': return <Zap className="w-8 h-8 text-yellow-400" />;
      case 'ChevronsUp': return <ChevronsUp className="w-8 h-8 text-blue-400" />;
      case 'Award': return <Award className="w-8 h-8 text-amber-400" />;
      case 'Sparkles': return <Sparkles className="w-8 h-8 text-violet-400" />;
      case 'Bomb': return <Bomb className="w-8 h-8 text-rose-500" />;
      case 'Snowflake': return <Snowflake className="w-8 h-8 text-cyan-400" />;
      case 'Skull': return <Skull className="w-8 h-8 text-emerald-500" />;
      case 'Activity': return <Activity className="w-8 h-8 text-indigo-400" />;
      default: return <Shield className="w-8 h-8 text-slate-300" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="text-center mb-6">
        <span className="text-xs font-bold tracking-widest text-cyan-400 uppercase">Level Up Synergy</span>
        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mt-1 font-display">
          強化スキルを選択
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          サイコロの挙動や追加属性をビルドして大群を蹴散らせ
        </p>
      </div>

      <div className={`grid grid-cols-1 sm:grid-cols-2 ${cards.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-4 max-w-5xl w-full`}>
        {cards.map((card) => {
          const theme = RARITY_THEMES[card.rarity] || RARITY_THEMES.common;
          return (
            <button
              key={card.id}
              onClick={() => onSelectCard(card)}
              className={`group flex flex-col text-left p-5 rounded-2xl border-2 transition-all duration-200 transform hover:-translate-y-1 hover:shadow-xl ${theme.border} ${theme.bg} ${theme.glow} cursor-pointer`}
            >
              <div className="flex items-start justify-between w-full mb-4">
                <div className="p-3 rounded-xl bg-slate-900/80 border border-white/10 group-hover:scale-110 transition-transform">
                  {getIcon(card.icon)}
                </div>
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded tracking-wide ${theme.tag}`}>
                  {theme.label}
                </span>
              </div>

              <div className="mt-1">
                <h3 className="text-xl font-bold text-white group-hover:text-cyan-300 transition-colors">
                  {card.jpName}
                </h3>
                <span className="text-xs text-slate-400 block mt-0.5">{card.name}</span>
              </div>

              <p className="text-xs sm:text-sm text-slate-300 mt-3 leading-relaxed flex-1">
                {card.description}
              </p>

              <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs font-semibold text-cyan-400">
                <span>選択して習得</span>
                <span className="opacity-0 group-hover:opacity-100 transition-opacity">➔</span>
              </div>
            </button>
          );
        })}
      </div>

      {rerollsLeft > 0 && (
        <button
          onClick={onReroll}
          className="mt-6 flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-600 text-sm font-semibold text-slate-200 transition-all hover:scale-105 active:scale-95 cursor-pointer"
        >
          <RefreshCw className="w-4 h-4 text-cyan-400" />
          <span>候補を引き直す (残り {rerollsLeft} 回)</span>
        </button>
      )}
    </div>
  );
};
