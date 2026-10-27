import type { RunCheckpoint } from './game';
import { baseStats, type RunStats } from './stats';
import { gaugeAt, gaugeUnlocked, type HeatRanks } from './heat';
import type { SeasonId } from '../config/seasons';
import { CARDS, CARD_MAP } from './cards';
import { STATS, fillText } from '../config/cards';
import { CLEAR_REWARD, COST_SOFT, DICE, UPGRADES as U, WAVE_BONUS, type ResearchCfg } from '../config/balance';

export interface MetaUpgrade {
  id: string;
  name: string;
  icon: string;
  maxLv: number;
  baseCost: number;
  growth: number;
  /** explicit price list (price of Lv0→1, Lv1→2, …); used instead of the formula while it lasts */
  costs?: number[];
  /** past this level the price growth fades (long upgrades only, see COST_SOFT) */
  softFrom?: number;
  softDecay?: number;
  /** text for the effect at total level lv */
  effect: (lv: number) => string;
  apply: (s: RunStats, lv: number) => void;
  reqWave?: number;
  /** needs this threat level cleared (危険度 N クリア) */
  reqClear?: number;
  /** needs a clear with at least this many 刻印 points */
  reqHeat?: number;
  group: 'attack' | 'defense' | 'economy' | 'tactics';
}

/** number shown on the upgrade screen (keeps 0.15 etc. readable) */
const n = (v: number) => String(Math.round(v * 100) / 100);
/** base value for upgrades whose text shows a total (参謀: 3 cards, 魔導回路: 4 slots) */
const TOTAL_BASE: Record<string, number> = { m_choice: 3, m_slot: 4 };

/** effect text from config/balance.ts with the level's numbers filled in */
function upgradeEffect(id: string, lv: number): string {
  const t = U[id];
  if (lv === 0 && t.before) return t.before;
  const v = lv * t.perLv;
  return fillText(t.effect, { v: n(v), total: n((TOTAL_BASE[id] ?? 0) + v), sec: n(t.sec ?? 0) });
}

/** how each upgrade changes the run stats; costs / levels / per-level values live in config/balance.ts, texts too */
const APPLY: Record<string, Pick<MetaUpgrade, 'icon' | 'group' | 'apply'>> = {
  m_atk: { icon: 'sword', group: 'attack', apply: (s, lv) => { s.atk *= 1 + (U.m_atk.perLv / 100) * lv; } },
  m_reload: { icon: 'timer', group: 'attack', apply: (s, lv) => { s.reloadTime /= 1 + (U.m_reload.perLv / 100) * lv; } },
  m_stock: { icon: 'bag', group: 'attack', apply: (s, lv) => { s.maxStock += U.m_stock.perLv * lv; } },
  m_crit: { icon: 'crown', group: 'attack', apply: (s, lv) => { s.sixMul *= 1 + (U.m_crit.perLv / 100) * lv; } },
  m_size: { icon: 'expand', group: 'attack', apply: (s, lv) => { s.size *= 1 + (U.m_size.perLv / 100) * lv; } },
  m_critc: { icon: 'crit', group: 'attack', apply: (s, lv) => { s.critChance = Math.min(1, s.critChance + (U.m_critc.perLv / 100) * lv); } },
  m_multi: { icon: 'multi', group: 'attack', apply: (s, lv) => { s.dicePerThrow += U.m_multi.perLv * lv; } },
  m_shield: { icon: 'hammer', group: 'attack', apply: (s, lv) => { s.shieldDmg *= 1 + (U.m_shield.perLv / 100) * lv; } },
  m_hp: { icon: 'heart', group: 'defense', apply: (s, lv) => { s.wallMaxHp *= 1 + (U.m_hp.perLv / 100) * lv; } },
  m_regen: { icon: 'plus', group: 'defense', apply: (s, lv) => { s.regen += (U.m_regen.perLv / 100) * lv; } },
  m_armor: { icon: 'shield', group: 'defense', apply: (s, lv) => { s.armor = 1 - (1 - s.armor) * (1 - (U.m_armor.perLv / 100) * lv); } },
  m_guard: { icon: 'guard', group: 'defense', apply: (s, lv) => { s.guards += U.m_guard.perLv * lv; s.guardTime = U.m_guard.sec ?? 3; } },
  m_revive: { icon: 'heart', group: 'defense', apply: (s, lv) => { s.revives += U.m_revive.perLv * lv; } },
  m_gold: { icon: 'coin', group: 'economy', apply: (s, lv) => { s.goldMul *= 1 + (U.m_gold.perLv / 100) * lv; } },
  m_xp: { icon: 'book', group: 'economy', apply: (s, lv) => { s.xpMul *= 1 + (U.m_xp.perLv / 100) * lv; } },
  m_luck: { icon: 'clover', group: 'economy', apply: (s, lv) => { s.luck += U.m_luck.perLv * lv; } },
  m_reroll: { icon: 'reroll', group: 'tactics', apply: (s, lv) => { s.rerolls += U.m_reroll.perLv * lv; } },
  m_banish: { icon: 'ban', group: 'tactics', apply: (s, lv) => { s.banishes += U.m_banish.perLv * lv; } },
  m_choice: { icon: 'cards', group: 'tactics', apply: (s, lv) => { s.choices += U.m_choice.perLv * lv; } },
  m_slot: { icon: 'chip', group: 'tactics', apply: (s, lv) => { s.skillSlots += U.m_slot.perLv * lv; } },
  m_auto: { icon: 'auto', group: 'tactics', apply: (s, lv) => { s.autoThrow = lv > 0; } },
  m_start: { icon: 'star', group: 'tactics', apply: () => {} },
  m_pick: { icon: 'trophy', group: 'tactics', apply: (s, lv) => { s.startPick = lv > 0; } },
  m_chest: { icon: 'chest', group: 'tactics', apply: (s, lv) => { s.chestEye = lv; } },
  m_atk2: { icon: 'fistplus', group: 'attack', apply: (s, lv) => { s.atk *= 1 + (U.m_atk2.perLv / 100) * lv; } },
  m_hp2: { icon: 'heartplus', group: 'defense', apply: (s, lv) => { s.wallMaxHp *= 1 + (U.m_hp2.perLv / 100) * lv; } },
  m_boss: { icon: 'dragon', group: 'attack', apply: (s, lv) => { s.bossDmg *= 1 + (U.m_boss.perLv / 100) * lv; } },
  // read by applyRunResult (刻印ボーナス), nothing to do in a run
  m_heatgold: { icon: 'heatcoin', group: 'economy', apply: () => {} },
};

export const META_UPGRADES: MetaUpgrade[] = Object.entries(U).map(([id, c]) => ({
  id,
  name: c.name,
  maxLv: c.maxLv,
  baseCost: c.baseCost,
  growth: c.growth,
  costs: c.costs,
  ...(c.maxLv >= COST_SOFT.minMaxLv || c.softFrom !== undefined || c.softDecay !== undefined
    ? { softFrom: c.softFrom ?? COST_SOFT.from, softDecay: c.softDecay ?? COST_SOFT.decay }
    : {}),
  reqWave: c.reqWave,
  reqClear: c.reqClear,
  reqHeat: c.reqHeat,
  effect: (lv: number) => upgradeEffect(id, lv),
  ...APPLY[id],
}));

export const META_MAP: Record<string, MetaUpgrade> = Object.fromEntries(META_UPGRADES.map((m) => [m.id, m]));

/** price of the next level: the explicit list if one is set (and long enough), otherwise baseCost × growth ^ lv */
export function metaCost(m: MetaUpgrade, lv: number): number {
  if (m.costs && lv < m.costs.length) return m.costs[lv];
  const l0 = m.softFrom;
  if (l0 === undefined || lv <= l0 || m.growth <= 1) return Math.round(m.baseCost * Math.pow(m.growth, lv));
  // long upgrades: past softFrom the per-level price rise fades as (softFrom / lv)^softDecay
  const s0 = Math.log(m.growth);
  const a = m.softDecay ?? 1;
  const grown = Math.abs(a - 1) < 1e-6 ? s0 * l0 * Math.log(lv / l0) : (s0 * Math.pow(l0, a) * (Math.pow(lv, 1 - a) - Math.pow(l0, 1 - a))) / (1 - a);
  return Math.round(m.baseCost * Math.pow(m.growth, l0) * Math.exp(grown));
}

export interface DiceType {
  id: string;
  name: string;
  desc: string;
  color: number;
  pip: string;
  unlock?: ResearchCfg;
  apply: (s: RunStats) => void;
  startCards?: Record<string, number>;
}

export const DICE_TYPES: DiceType[] = [
  {
    id: 'd_basic', name: '職人のダイス', desc: '癖のない標準的なダイス。', color: 0xf5f1e6, pip: '#1b1b2f',
    apply: () => {},
  },
  {
    id: 'd_pit', name: '落とし穴のダイス', desc: '', color: 0x7f5539, pip: '#ffe8d6',
    // pits open on the board every few seconds (config/balance.ts DICE.d_pit.pit)
    apply: (s) => { s.pitTrap = true; },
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
    id: 'd_jackpot', name: '一発勝負のダイス', desc: '出目が 0,0,0,0,0,50。大きさ+50%・攻撃力+100%。このダイスの時だけイカサマがLv4まで上がる。', color: 0xc1121f, pip: '#ffd60a',
    // a 50 also carries 分裂・誘爆・呪い (bonusLv in config/balance.ts).
    // イカサマ shows up 6× as often
    apply: (s) => { s.faces = [0, 0, 0, 0, 0, 50]; s.size *= 1.5; s.atk *= 2; s.loadedOfferMul *= 6; s.jackpotBonusLv = DICE.d_jackpot?.bonusLv ?? 3; },
  },
  {
    id: 'd_tiny', name: '豆粒ダイス', desc: '', color: 0xf8edeb, pip: '#9d0208',
    // tiny but hard-hitting (sizeMul / atkMul in config/balance.ts)
    apply: (s) => { s.size *= DICE.d_tiny?.sizeMul ?? 0.35; s.atk *= DICE.d_tiny?.atkMul ?? 3; },
  },
  {
    id: 'd_mirror', name: '鏡のダイス', desc: '', color: 0xcfd8dc, pip: '#2b3a4a',
    apply: (s) => { s.dicePerThrow += 1; s.atk *= DICE.d_mirror?.atkMul ?? 0.6; s.size *= DICE.d_mirror?.sizeMul ?? 0.85; },
  },
  {
    id: 'd_hourglass', name: '砂時計のダイス', desc: '', color: 0xd4a373, pip: '#3d2b1f',
    apply: (s) => { s.reloadTime *= 0.5; s.maxStock += 2; s.autoThrow = true; s.atk *= DICE.d_hourglass?.atkMul ?? 0.5; },
  },
  {
    id: 'd_gambler', name: '賭博師のダイス', desc: '', color: 0x2d6a4f, pip: '#ffd166',
    apply: (s) => { s.critChance += 0.4; s.critMul = Math.max(s.critMul, 3); s.luck += 2; s.atk *= DICE.d_gambler?.atkMul ?? 1; },
  },
  {
    id: 'd_star', name: '星詠みのダイス', desc: '', color: 0x1d3557, pip: '#ffe066',
    apply: (s) => { s.faces = [2, 3, 4, 5, 6, 7]; s.choices += 1; s.luck += 3; s.atk *= 1.1; },
  },
  {
    id: 'd_shadow', name: '影のダイス', desc: '', color: 0x3c2a5a, pip: '#c8b6ff',
    startCards: { shadow: 4 },
    apply: (s) => { s.atk *= DICE.d_shadow?.atkMul ?? 1.2; },
  },
  {
    id: 'd_chain', name: '鎖のダイス', desc: '', color: 0x6c757d, pip: '#f8f9fa',
    startCards: { shackle: 3 },
    apply: (s) => { s.pierce += 2; s.size *= DICE.d_chain?.sizeMul ?? 1.15; s.atk *= 1.15; },
  },
  {
    id: 'd_giant', name: '巨大サイコロ', desc: '1回に1個しか投げられない（二刀流・マルチスロー無効）。代わりに大きさ+200%・貫通無限・攻撃力+50%。装填は30%遅い。',
    color: 0xe63946, pip: '#fff3b0',
    apply: (s) => { s.size *= 3; s.pierce = 999; s.atk *= 1.5; s.reloadTime /= 0.7; s.singleDie = true; },
  },
];

for (const d of DICE_TYPES) {
  const c = DICE[d.id];
  if (!c) continue;
  d.name = c.name;
  d.desc = fillText(c.desc, {
    bonus: c.bonusLv ?? 0, every: c.pit?.every ?? 0, time: c.pit?.time ?? 0,
    size: Math.round((1 - (c.sizeMul ?? 1)) * 100), atk: Math.round(((c.atkMul ?? 1) - 1) * 100),
  });
  if (c.cost !== undefined) d.unlock = { cost: c.cost, reqWave: c.reqWave, reqClear: c.reqClear, reqHeat: c.reqHeat };
}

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
  settings: { sfx: number; bgm: number; shake: boolean; numbers: boolean; faces: boolean; popups: boolean; quality: 'high' | 'low'; season?: 'none' | SeasonId; seasonAuto?: boolean; holdButtons?: boolean };
  seenTutorial: boolean;
  /** endless mode selected in the hub (unlocked by clearing 危険度5) */
  endless?: boolean;
  /** best wave reached in endless mode */
  bestEndless?: number;
  /** developer mode: free purchases, no wave requirements, in-run debug tools (cleared with the save) */
  debug?: boolean;
  /** gold-only debug (code "kapokm"): tap the coins in the menu to set any amount */
  coinDebug?: boolean;
  /** snapshot of an unfinished run (credited on next launch if the app was closed mid-run) */
  pending?: { gold: number; wave: number; kills: number } | null;
  /** unfinished run, saved at the start of every wave (offered to continue on next launch) */
  run?: SavedRun | null;
  /** 実績: 1 = reached, 2 = reward taken */
  achievements?: Record<string, number>;
  /** lifetime totals for 実績 */
  lifetime?: { damage: number; maxHit: number; bosses: number; evos: number; maxLevel: number };
  /** 刻印 chosen for the next normal / endless run */
  heat?: HeatRanks;
  /** best 刻印 points cleared on each threat */
  bestHeat?: Record<number, number>;
  /** highest 刻印 points of any clear (unlocks heat-gated research / upgrades) */
  maxHeat?: number;
  /** 日替わりの試練 selected in the hub */
  daily?: boolean;
  /** developer mode: pretend today is this date (YYYY-MM-DD) — 日替わりの試練 and シーズン follow it */
  debugDate?: string;
  /** シーズンの自動切り替え: what was done for each season window (e.g. christmas-2026: 'on' / 'off') */
  seasonLog?: Record<string, 'on' | 'off'>;
  /** developer mode: the record of the 自動切り替え while a debug date is set */
  debugSeasonLog?: Record<string, 'on' | 'off'>;
  /** 最終難易度クリアの演出を見た（1度だけ出す） */
  finalClears?: number;
  /** 記念日の試練をクリアした日: 'MM-DD' → the date (achievements of type special) */
  specialClears?: Record<string, string>;
  /** プレゼントコード: used ones / cards and dice they unlocked */
  usedCodes?: string[];
  codeUnlocks?: Record<string, true>;
  /** LLM観戦ツール（コード dbLM）を表示する */
  llmTools?: boolean;
  /** 日替わりの試練 record */
  dailyLog?: { last?: string; streak: number; bestStreak: number; clears: number };
}

export interface SavedRun {
  threat: number;
  endless: boolean;
  dice: string;
  /** 刻印 of the run / date of the 日替わりの試練 it belongs to */
  heat?: HeatRanks;
  daily?: string;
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
    settings: { sfx: 0.8, bgm: 0.5, shake: true, numbers: true, faces: true, popups: true, quality: 'high', season: 'none', seasonAuto: true },
    seenTutorial: false,
  };
}

export function isCardUnlocked(save: SaveData, id: string): boolean {
  const c = CARD_MAP[id];
  if (!c) return false;
  if (save.codeUnlocks?.[id]) return true; // プレゼントコード
  if (gaugeAt(id) !== undefined) return gaugeUnlocked(save, id); // 刻印ゲージの報酬
  return !c.unlock || !!save.research[id];
}

export function isDiceUnlocked(save: SaveData, id: string): boolean {
  const d = DICE_MAP[id];
  if (!d) return false;
  if (save.codeUnlocks?.[id]) return true; // プレゼントコード
  if (gaugeAt(id) !== undefined) return gaugeUnlocked(save, id);
  return !d.unlock || !!save.research[id];
}

export interface ResearchItem {
  id: string;
  kind: 'card' | 'dice';
  name: string;
  icon: string;
  cost: number;
  reqWave?: number;
  reqClear?: number;
  reqHeat?: number;
  desc: string;
  rarity?: string;
}

export function researchList(): ResearchItem[] {
  const items: ResearchItem[] = [];
  for (const c of CARDS) {
    if (!c.unlock || gaugeAt(c.id) !== undefined) continue;
    items.push({
      id: c.id, kind: 'card', name: c.name, icon: c.icon, cost: c.unlock.cost, reqWave: c.unlock.reqWave, reqClear: c.unlock.reqClear, reqHeat: c.unlock.reqHeat,
      desc: c.desc(1), rarity: c.rarity,
    });
  }
  for (const d of DICE_TYPES) {
    if (!d.unlock || gaugeAt(d.id) !== undefined) continue;
    items.push({ id: d.id, kind: 'dice', name: d.name, icon: 'dice', cost: d.unlock.cost, reqWave: d.unlock.reqWave, reqClear: d.unlock.reqClear, reqHeat: d.unlock.reqHeat, desc: d.desc });
  }
  items.sort((a, b) => (a.reqHeat ?? 0) - (b.reqHeat ?? 0) || (a.reqClear ?? 0) - (b.reqClear ?? 0) || (a.reqWave ?? 0) - (b.reqWave ?? 0) || a.cost - b.cost);
  return items;
}

/** Stats at run start (before in-run cards). */
export function metaStats(save: SaveData, diceId = save.selectedDice): RunStats {
  const s = baseStats();
  for (const m of META_UPGRADES) {
    const lv = save.upgrades[m.id] ?? 0;
    if (lv > 0) m.apply(s, lv);
  }
  const dice = DICE_MAP[diceId] ?? DICE_TYPES[0];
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
