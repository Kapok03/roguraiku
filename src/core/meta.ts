import type { RunCheckpoint } from './game';
import { baseStats, type RunStats } from './stats';
import { CARDS, CARD_MAP } from './cards';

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
  group: 'attack' | 'defense' | 'economy' | 'tactics';
}

export const META_UPGRADES: MetaUpgrade[] = [
  {
    id: 'm_atk', name: '投擲訓練', icon: 'sword', maxLv: 100, baseCost: 25, growth: 1.25, group: 'attack',
    effect: (lv) => `攻撃力 +${lv * 12}%`,
    apply: (s, lv) => { s.atk *= 1 + 0.12 * lv; },
  },
  {
    id: 'm_reload', name: '装填機構', icon: 'timer', maxLv: 20, baseCost: 40, growth: 1.34, group: 'attack',
    effect: (lv) => `装填速度 +${lv * 4}%`,
    apply: (s, lv) => { s.reloadTime /= 1 + 0.04 * lv; },
  },
  {
    id: 'm_stock', name: 'ダイス袋', icon: 'bag', maxLv: 3, baseCost: 150, growth: 3.2, group: 'attack',
    effect: (lv) => `最大ストック +${lv}`,
    apply: (s, lv) => { s.maxStock += lv; },
  },
  {
    id: 'm_crit', name: '六の目修行', icon: 'crown', maxLv: 15, baseCost: 70, growth: 1.35, group: 'attack', reqWave: 5,
    effect: (lv) => `出目6のダメージ +${lv * 10}%`,
    apply: (s, lv) => { s.sixMul *= 1 + 0.1 * lv; },
  },
  {
    id: 'm_size', name: '大型ダイス', icon: 'expand', maxLv: 10, baseCost: 90, growth: 1.42, group: 'attack', reqWave: 6,
    effect: (lv) => `ダイスの大きさ +${lv * 4}%`,
    apply: (s, lv) => { s.size *= 1 + 0.04 * lv; },
  },
  {
    id: 'm_multi', name: '二刀流の極意', icon: 'multi', maxLv: 1, baseCost: 6000, growth: 1, group: 'attack', reqWave: 15,
    effect: (lv) => (lv ? '最初から1投で2個' : '最初から1投で2個投げる'),
    apply: (s, lv) => { s.dicePerThrow += lv; },
  },
  {
    id: 'm_hp', name: 'ライフ上限', icon: 'heart', maxLv: 100, baseCost: 22, growth: 1.24, group: 'defense',
    effect: (lv) => `最大ライフ +${lv * 15}%`,
    apply: (s, lv) => { s.wallMaxHp *= 1 + 0.15 * lv; },
  },
  {
    id: 'm_regen', name: '回復の加護', icon: 'plus', maxLv: 15, baseCost: 45, growth: 1.36, group: 'defense',
    effect: (lv) => `毎秒 最大ライフの${(lv * 0.15).toFixed(2)}%回復`,
    apply: (s, lv) => { s.regen += 0.0015 * lv; },
  },
  {
    id: 'm_armor', name: '守りの心得', icon: 'shield', maxLv: 10, baseCost: 80, growth: 1.4, group: 'defense', reqWave: 4,
    effect: (lv) => `ライフ減少 -${lv * 3}%`,
    apply: (s, lv) => { s.armor = 1 - (1 - s.armor) * (1 - 0.03 * lv); },
  },
  {
    id: 'm_gold', name: '徴税官', icon: 'coin', maxLv: 100, baseCost: 30, growth: 1.25, group: 'economy',
    effect: (lv) => `獲得コイン +${lv * 10}%`,
    apply: (s, lv) => { s.goldMul *= 1 + 0.1 * lv; },
  },
  {
    id: 'm_xp', name: '戦術書庫', icon: 'book', maxLv: 15, baseCost: 50, growth: 1.36, group: 'economy',
    effect: (lv) => `獲得経験値 +${lv * 6}%`,
    apply: (s, lv) => { s.xpMul *= 1 + 0.06 * lv; },
  },
  {
    id: 'm_luck', name: '幸運のお守り', icon: 'clover', maxLv: 10, baseCost: 100, growth: 1.45, group: 'economy', reqWave: 5,
    effect: (lv) => `幸運 +${lv}（レアカード出現率UP）`,
    apply: (s, lv) => { s.luck += lv; },
  },
  {
    id: 'm_reroll', name: '作戦会議', icon: 'reroll', maxLv: 5, baseCost: 120, growth: 2.0, group: 'tactics', reqWave: 3,
    effect: (lv) => `リロール ${lv}回/ラン`,
    apply: (s, lv) => { s.rerolls += lv; },
  },
  {
    id: 'm_banish', name: '禁書指定', icon: 'ban', maxLv: 3, baseCost: 300, growth: 2.4, group: 'tactics', reqWave: 7,
    effect: (lv) => `除外 ${lv}回/ラン（そのカードは二度と出ない）`,
    apply: (s, lv) => { s.banishes += lv; },
  },
  {
    id: 'm_choice', name: '参謀', icon: 'cards', maxLv: 1, baseCost: 1500, growth: 1, group: 'tactics', reqWave: 8,
    effect: (lv) => (lv ? 'カード選択肢 4枚' : 'カード選択肢を4枚に'),
    apply: (s, lv) => { s.choices += lv; },
  },
  {
    id: 'm_slot', name: '魔導回路', icon: 'chip', maxLv: 2, baseCost: 2000, growth: 2.5, group: 'tactics', reqWave: 12,
    effect: (lv) => `スキル枠 ${4 + lv}`,
    apply: (s, lv) => { s.skillSlots += lv; },
  },
  {
    id: 'm_auto', name: '自動装填手', icon: 'auto', maxLv: 1, baseCost: 250, growth: 1, group: 'tactics', reqWave: 3,
    effect: (lv) => (lv ? 'ストック満タン時に自動投擲' : 'ストック満タン時に自動で投擲'),
    apply: (s, lv) => { s.autoThrow = lv > 0; },
  },
  {
    id: 'm_start', name: '先行投資', icon: 'star', maxLv: 3, baseCost: 400, growth: 2.6, group: 'tactics', reqWave: 6,
    effect: (lv) => `開始時に ${lv}回 レベルアップ`,
    apply: () => {},
  },
];

export const META_MAP: Record<string, MetaUpgrade> = Object.fromEntries(META_UPGRADES.map((m) => [m.id, m]));

/** past Lv30 the price climbs half as steeply, so late-game runs (危険度6〜10) still buy something */
const SOFT_LV = 30;
export function metaCost(m: MetaUpgrade, lv: number): number {
  if (lv <= SOFT_LV) return Math.round(m.baseCost * Math.pow(m.growth, lv));
  const late = 1 + (m.growth - 1) * 0.5;
  return Math.round(m.baseCost * Math.pow(m.growth, SOFT_LV) * Math.pow(late, lv - SOFT_LV));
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
    unlock: { cost: 400, reqWave: 6 },
    apply: (s) => { s.dicePerThrow += 1; s.atk *= 0.6; },
  },
  {
    id: 'd_lead', name: '鉛のダイス', desc: '大きく重い。貫通+2・大きさ+40%・攻撃力+25%、装填は30%遅い。', color: 0x8d99ae, pip: '#edf2f4',
    unlock: { cost: 600, reqWave: 8 },
    apply: (s) => { s.size *= 1.4; s.pierce += 2; s.rollDist *= 1.25; s.atk *= 1.25; s.reloadTime *= 1.3; },
  },
  {
    id: 'd_storm', name: '嵐のダイス', desc: '雷撃ダイスLv2を所持して開始。攻撃力 -20%。', color: 0xbde0fe, pip: '#023e8a',
    unlock: { cost: 900, reqWave: 10 },
    apply: (s) => { s.atk *= 0.8; },
    startCards: { lightning: 2 },
  },
  {
    id: 'd_gold', name: '黄金のダイス', desc: 'コイン+60%・経験値+15%。攻撃力 -20%。稼ぎ用。', color: 0xffd166, pip: '#7f4f24',
    unlock: { cost: 1200, reqWave: 12 },
    apply: (s) => { s.goldMul *= 1.6; s.xpMul *= 1.15; s.atk *= 0.8; },
  },
  {
    id: 'd_chaos', name: '混沌のダイス', desc: '出目が 0,0,1,4,8,12。選択肢+1、最大ライフ -30%。', color: 0x3c096c, pip: '#ff9e00',
    unlock: { cost: 3000, reqWave: 20 },
    apply: (s) => { s.faces = [0, 0, 1, 4, 8, 12]; s.choices += 1; s.wallMaxHp *= 0.7; },
  },
];

export const DICE_MAP: Record<string, DiceType> = Object.fromEntries(DICE_TYPES.map((d) => [d.id, d]));

export const WAVE_MILESTONES: { wave: number; reward: number }[] = [
  { wave: 3, reward: 30 },
  { wave: 5, reward: 50 },
  { wave: 8, reward: 100 },
  { wave: 10, reward: 150 },
  { wave: 12, reward: 200 },
  { wave: 15, reward: 300 },
  { wave: 18, reward: 450 },
  { wave: 20, reward: 600 },
  { wave: 22, reward: 800 },
  { wave: 24, reward: 1000 },
  { wave: 26, reward: 1200 },
  { wave: 28, reward: 1500 },
  { wave: 30, reward: 2000 },
];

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
  if (owned.glass) s.wallMaxHp *= 0.6;
  s.reloadTime = Math.max(0.18, s.reloadTime);
  return s;
}
