import type { RunCheckpoint } from './game';
import { baseStats, type RunStats } from './stats';
import { CARDS, CARD_MAP } from './cards';
import { STATS } from '../config/cards';
import { CLEAR_REWARD, DICE_RESEARCH, UPGRADES as U, WAVE_BONUS } from '../config/balance';

export interface MetaUpgrade {
  id: string;
  name: string;
  icon: string;
  maxLv: number;
  baseCost: number;
  growth: number;
  /** text for the effect at total level lv */
  effect: (lv: number) => string;
  apply: (s: RunStats, lv: number) => void;
  reqWave?: number;
  /** needs this threat level cleared (危険度 N クリア) */
  reqClear?: number;
  group: 'attack' | 'defense' | 'economy' | 'tactics';
}

/** number shown on the upgrade screen (keeps 0.15 etc. readable) */
const n = (v: number) => String(Math.round(v * 100) / 100);

/** effect text + how it changes the run stats; costs / levels / per-level values live in config/balance.ts */
const EFFECTS: Record<string, Pick<MetaUpgrade, 'name' | 'icon' | 'group' | 'effect' | 'apply'>> = {
  m_atk: { name: '投擲訓練', icon: 'sword', group: 'attack', effect: (lv) => `攻撃力 +${n(lv * U.m_atk.perLv)}%`, apply: (s, lv) => { s.atk *= 1 + (U.m_atk.perLv / 100) * lv; } },
  m_reload: { name: '装填機構', icon: 'timer', group: 'attack', effect: (lv) => `装填速度 +${n(lv * U.m_reload.perLv)}%`, apply: (s, lv) => { s.reloadTime /= 1 + (U.m_reload.perLv / 100) * lv; } },
  m_stock: { name: 'ダイス袋', icon: 'bag', group: 'attack', effect: (lv) => `最大ストック +${n(lv * U.m_stock.perLv)}`, apply: (s, lv) => { s.maxStock += U.m_stock.perLv * lv; } },
  m_crit: { name: '六の目修行', icon: 'crown', group: 'attack', effect: (lv) => `出目6のダメージ +${n(lv * U.m_crit.perLv)}%`, apply: (s, lv) => { s.sixMul *= 1 + (U.m_crit.perLv / 100) * lv; } },
  m_size: { name: '大型ダイス', icon: 'expand', group: 'attack', effect: (lv) => `ダイスの大きさ +${n(lv * U.m_size.perLv)}%`, apply: (s, lv) => { s.size *= 1 + (U.m_size.perLv / 100) * lv; } },
  m_multi: { name: '二刀流の極意', icon: 'multi', group: 'attack', effect: (lv) => (lv ? '最初から1投で2個' : '最初から1投で2個投げる（巨大サイコロには無効）'), apply: (s, lv) => { s.dicePerThrow += U.m_multi.perLv * lv; } },
  m_shield: { name: '盾砕きの技', icon: 'hammer', group: 'attack', effect: (lv) => `敵のシールドへのダメージ +${n(lv * U.m_shield.perLv)}%`, apply: (s, lv) => { s.shieldDmg *= 1 + (U.m_shield.perLv / 100) * lv; } },
  m_hp: { name: 'ライフ上限', icon: 'heart', group: 'defense', effect: (lv) => `最大ライフ +${n(lv * U.m_hp.perLv)}%`, apply: (s, lv) => { s.wallMaxHp *= 1 + (U.m_hp.perLv / 100) * lv; } },
  m_regen: { name: '回復の加護', icon: 'plus', group: 'defense', effect: (lv) => `毎秒 最大ライフの${n(lv * U.m_regen.perLv)}%回復`, apply: (s, lv) => { s.regen += (U.m_regen.perLv / 100) * lv; } },
  m_armor: { name: '守りの心得', icon: 'shield', group: 'defense', effect: (lv) => `ライフ減少 -${n(lv * U.m_armor.perLv)}%`, apply: (s, lv) => { s.armor = 1 - (1 - s.armor) * (1 - (U.m_armor.perLv / 100) * lv); } },
  m_revive: { name: '不屈の魂', icon: 'heart', group: 'defense', effect: (lv) => (lv ? `ライフが0になっても1ランに${lv * U.m_revive.perLv}回 全回復して復活` : 'ライフが0になっても1回だけ全回復して復活する'), apply: (s, lv) => { s.revives += U.m_revive.perLv * lv; } },
  m_gold: { name: '徴税官', icon: 'coin', group: 'economy', effect: (lv) => `獲得コイン +${n(lv * U.m_gold.perLv)}%`, apply: (s, lv) => { s.goldMul *= 1 + (U.m_gold.perLv / 100) * lv; } },
  m_xp: { name: '戦術書庫', icon: 'book', group: 'economy', effect: (lv) => `獲得経験値 +${n(lv * U.m_xp.perLv)}%`, apply: (s, lv) => { s.xpMul *= 1 + (U.m_xp.perLv / 100) * lv; } },
  m_luck: { name: '幸運のお守り', icon: 'clover', group: 'economy', effect: (lv) => `幸運 +${n(lv * U.m_luck.perLv)}（レアカード出現率UP）`, apply: (s, lv) => { s.luck += U.m_luck.perLv * lv; } },
  m_reroll: { name: '作戦会議', icon: 'reroll', group: 'tactics', effect: (lv) => `リロール ${n(lv * U.m_reroll.perLv)}回/ラン`, apply: (s, lv) => { s.rerolls += U.m_reroll.perLv * lv; } },
  m_banish: { name: '禁書指定', icon: 'ban', group: 'tactics', effect: (lv) => `除外 ${n(lv * U.m_banish.perLv)}回/ラン（そのカードは二度と出ない）`, apply: (s, lv) => { s.banishes += U.m_banish.perLv * lv; } },
  m_choice: { name: '参謀', icon: 'cards', group: 'tactics', effect: (lv) => (lv ? `カード選択肢 ${3 + lv * U.m_choice.perLv}枚` : 'カード選択肢を増やす'), apply: (s, lv) => { s.choices += U.m_choice.perLv * lv; } },
  m_slot: { name: '魔導回路', icon: 'chip', group: 'tactics', effect: (lv) => `スキル枠 ${4 + lv * U.m_slot.perLv}`, apply: (s, lv) => { s.skillSlots += U.m_slot.perLv * lv; } },
  m_auto: { name: '自動装填手', icon: 'auto', group: 'tactics', effect: (lv) => (lv ? 'ストック満タン時に自動投擲' : 'ストック満タン時に自動で投擲'), apply: (s, lv) => { s.autoThrow = lv > 0; } },
  m_start: { name: '先行投資', icon: 'star', group: 'tactics', effect: (lv) => `開始時に ${n(lv * U.m_start.perLv)}回 レベルアップ`, apply: () => {} },
  m_pick: { name: '英雄の選択', icon: 'trophy', group: 'tactics', effect: (lv) => (lv ? 'ゲーム開始時に全スキルから1つ選べる' : 'ゲーム開始時に全スキルから好きなものを1つ選んで始められる'), apply: (s, lv) => { s.startPick = lv > 0; } },
};

export const META_UPGRADES: MetaUpgrade[] = Object.entries(U).map(([id, c]) => ({
  id,
  maxLv: c.maxLv,
  baseCost: c.baseCost,
  growth: c.growth,
  reqWave: c.reqWave,
  reqClear: c.reqClear,
  ...EFFECTS[id],
}));

export const META_MAP: Record<string, MetaUpgrade> = Object.fromEntries(META_UPGRADES.map((m) => [m.id, m]));

export function metaCost(m: MetaUpgrade, lv: number): number {
  return Math.round(m.baseCost * Math.pow(m.growth, lv));
}

export interface DiceType {
  id: string;
  name: string;
  desc: string;
  color: number;
  pip: string;
  unlock?: { cost: number; reqWave: number };
  apply: (s: RunStats) => void;
  startCards?: Record<string, number>;
}

export const DICE_TYPES: DiceType[] = [
  {
    id: 'd_basic', name: '職人のダイス', desc: '癖のない標準的なダイス。', color: 0xf5f1e6, pip: '#1b1b2f',
    apply: () => {},
  },
  {
    id: 'd_twin', name: '双子のダイス', desc: '最初から1投で2個。ただし攻撃力 -40%。ゾロ目と好相性。', color: 0xffd6e8, pip: '#8a1c4a',
    apply: (s) => { s.dicePerThrow += 1; s.atk *= 0.6; },
  },
  {
    id: 'd_gold', name: '黄金のダイス', desc: 'コイン+60%・経験値+15%。攻撃力 -20%。稼ぎ用。', color: 0xffd166, pip: '#7f4f24',
    apply: (s) => { s.goldMul *= 1.6; s.xpMul *= 1.15; s.atk *= 0.8; },
  },
  {
    id: 'd_chaos', name: '混沌のダイス', desc: '出目が 0,0,1,4,8,12。選択肢+1、最大ライフ -30%。', color: 0x3c096c, pip: '#ff9e00',
    apply: (s) => { s.faces = [0, 0, 1, 4, 8, 12]; s.choices += 1; s.wallMaxHp *= 0.7; },
  },
  {
    id: 'd_giant', name: '巨大サイコロ', desc: '1回に1個しか投げられない（二刀流・マルチスロー無効）。代わりに大きさ+200%・貫通無限・攻撃力+50%。装填は30%遅い。',
    color: 0xe63946, pip: '#fff3b0',
    apply: (s) => { s.size *= 3; s.pierce = 999; s.atk *= 1.5; s.reloadTime /= 0.7; s.singleDie = true; },
  },
];

for (const d of DICE_TYPES) if (DICE_RESEARCH[d.id]) d.unlock = { ...DICE_RESEARCH[d.id] };

export const DICE_MAP: Record<string, DiceType> = Object.fromEntries(DICE_TYPES.map((d) => [d.id, d]));

export const WAVE_MILESTONES: { wave: number; reward: number }[] = WAVE_BONUS;
export { CLEAR_REWARD };

export interface SaveData {
  version: number;
  coins: number;
  totalCoins: number;
  bestWave: number;
  /** highest threat cleared (-1 none) */
  maxThreatCleared: number;
  bestWaveByThreat: Record<number, number>;
  runs: number;
  clears: number;
  totalKills: number;
  playTime: number;
  upgrades: Record<string, number>;
  research: Record<string, boolean>;
  milestones: Record<string, boolean>;
  selectedDice: string;
  selectedThreat: number;
  settings: { sfx: number; bgm: number; shake: boolean; numbers: boolean; quality: 'high' | 'low' };
  seenTutorial: boolean;
  /** endless mode selected in the hub (unlocked by clearing 危険度5) */
  endless?: boolean;
  /** best wave reached in endless mode */
  bestEndless?: number;
  /** developer mode: free purchases, no wave requirements, in-run debug tools (cleared with the save) */
  debug?: boolean;
  /** snapshot of an unfinished run (credited on next launch if the app was closed mid-run) */
  pending?: { gold: number; wave: number; kills: number } | null;
  /** unfinished run, saved at the start of every wave (offered to continue on next launch) */
  run?: SavedRun | null;
}

export interface SavedRun {
  threat: number;
  endless: boolean;
  dice: string;
  /** play time so far (seconds) */
  runTime: number;
  cp: RunCheckpoint;
}

export function newSave(): SaveData {
  return {
    version: 1,
    coins: 0,
    totalCoins: 0,
    bestWave: 0,
    maxThreatCleared: -1,
    bestWaveByThreat: {},
    runs: 0,
    clears: 0,
    totalKills: 0,
    playTime: 0,
    upgrades: {},
    research: {},
    milestones: {},
    selectedDice: 'd_basic',
    selectedThreat: 0,
    settings: { sfx: 0.8, bgm: 0.5, shake: true, numbers: true, quality: 'high' },
    seenTutorial: false,
  };
}

export function isCardUnlocked(save: SaveData, id: string): boolean {
  const c = CARD_MAP[id];
  return !!c && (!c.unlock || !!save.research[id]);
}

export function isDiceUnlocked(save: SaveData, id: string): boolean {
  const d = DICE_MAP[id];
  return !!d && (!d.unlock || !!save.research[id]);
}

export interface ResearchItem {
  id: string;
  kind: 'card' | 'dice';
  name: string;
  icon: string;
  cost: number;
  reqWave: number;
  desc: string;
  rarity?: string;
}

export function researchList(): ResearchItem[] {
  const items: ResearchItem[] = [];
  for (const c of CARDS) {
    if (!c.unlock) continue;
    items.push({
      id: c.id, kind: 'card', name: c.name, icon: c.icon, cost: c.unlock.cost, reqWave: c.unlock.reqWave,
      desc: c.desc(1), rarity: c.rarity,
    });
  }
  for (const d of DICE_TYPES) {
    if (!d.unlock) continue;
    items.push({ id: d.id, kind: 'dice', name: d.name, icon: 'dice', cost: d.unlock.cost, reqWave: d.unlock.reqWave, desc: d.desc });
  }
  items.sort((a, b) => a.reqWave - b.reqWave || a.cost - b.cost);
  return items;
}

/** Stats at run start (before in-run cards). */
export function metaStats(save: SaveData): RunStats {
  const s = baseStats();
  for (const m of META_UPGRADES) {
    const lv = save.upgrades[m.id] ?? 0;
    if (lv > 0) m.apply(s, lv);
  }
  const dice = DICE_MAP[save.selectedDice] ?? DICE_TYPES[0];
  dice.apply(s);
  return s;
}

/** Final stats: meta base + owned card levels. */
export function computeStats(base: RunStats, owned: Record<string, number>): RunStats {
  const s: RunStats = { ...base, skills: { ...base.skills }, evos: { ...base.evos }, faces: base.faces ? [...base.faces] : null };
  for (const c of CARDS) {
    const lv = owned[c.id] ?? 0;
    if (lv > 0 && c.apply) c.apply(s, lv);
  }
  if (owned.glass) s.wallMaxHp *= 1 - STATS.glass.lifeLossPct / 100;
  if (s.singleDie) s.dicePerThrow = 1;
  s.reloadTime = Math.max(0.18, s.reloadTime);
  return s;
}
