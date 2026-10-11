import { DAILY, DAILY_BUFFS, GAUGE, GAUGE_UNLOCKS, HEAT, HEAT_MODS, type DailyFixed, type HeatId } from '../config/endgame';
import type { SeasonId } from '../config/seasons';
import type { RunStats } from './stats';
import type { SaveData } from './meta';

export { HEAT_MODS, HEAT, DAILY, DAILY_BUFFS, GAUGE, GAUGE_UNLOCKS, type HeatId };
export const HEAT_IDS = Object.keys(HEAT_MODS) as HeatId[];

/** chosen rank of every 刻印 (0 = off) */
export type HeatRanks = Partial<Record<HeatId, number>>;

/** what the 刻印 do to the enemies of a run (applied in Game.spawnEnemy) */
export interface RunMods {
  enemyHp: number;
  enemyDmg: number;
  enemySpeed: number;
  eliteMul: number;
  bossHp: number;
  noHeal: boolean;
  /** total 刻印 points (for the reward) */
  heat: number;
}

export const NO_MODS: RunMods = { enemyHp: 1, enemyDmg: 1, enemySpeed: 1, eliteMul: 1, bossHp: 1, noHeal: false, heat: 0 };

const rank = (r: HeatRanks, id: HeatId) => Math.max(0, Math.min(HEAT_MODS[id].maxRank, Math.floor(r[id] ?? 0)));

export function heatPoints(r: HeatRanks): number {
  return HEAT_IDS.reduce((a, id) => a + rank(r, id) * HEAT_MODS[id].pt, 0);
}
export const MAX_HEAT = HEAT_IDS.reduce((a, id) => a + HEAT_MODS[id].maxRank * HEAT_MODS[id].pt, 0);

export function runMods(r: HeatRanks): RunMods {
  const p = (id: HeatId) => (rank(r, id) * HEAT_MODS[id].per) / 100;
  return {
    enemyHp: 1 + p('hp'),
    enemyDmg: 1 + p('dmg'),
    enemySpeed: 1 + p('speed'),
    eliteMul: 1 + p('elite'),
    bossHp: 1 + p('boss'),
    noHeal: rank(r, 'heal') > 0,
    heat: heatPoints(r),
  };
}

/** the player-side 刻印 (applied to the stats a run starts with) */
export function applyHeatStats(s: RunStats, r: HeatRanks) {
  const p = (id: HeatId) => (rank(r, id) * HEAT_MODS[id].per) / 100;
  s.heat = heatPoints(r);
  if (rank(r, 'reload')) s.reloadTime /= Math.max(0.1, 1 - p('reload'));
  if (rank(r, 'life')) s.wallMaxHp *= Math.max(0.1, 1 - p('life'));
  if (rank(r, 'slot')) s.skillSlots = Math.max(1, s.skillSlots - rank(r, 'slot') * HEAT_MODS.slot.per);
  if (rank(r, 'heal')) s.regen = 0;
  if (rank(r, 'choice')) {
    s.choices = Math.max(2, s.choices - 1);
    s.rerolls = 0;
    s.banishes = 0;
  }
}

/** the text of a 刻印 at a rank (rank ≥ 1) */
export function heatDesc(id: HeatId, rk: number): string {
  const m = HEAT_MODS[id];
  return m.desc.replace('{v}', String(Math.round(m.per * Math.max(1, rk) * 100) / 100));
}

// ───────────────────────── 刻印ゲージ ─────────────────────────

/**
 * 刻印ゲージ: the best 刻印 cleared on each threat (capped at the max) added up,
 * plus GAUGE.perDaily for every 日替わりの試練 cleared. Replaying a low threat adds nothing new.
 */
export function heatGauge(save: SaveData): number {
  let g = 0;
  for (const v of Object.values(save.bestHeat ?? {})) g += Math.max(0, Math.min(MAX_HEAT, v));
  return g + (save.dailyLog?.clears ?? 0) * GAUGE.perDaily;
}

const GAUGE_AT = new Map(GAUGE_UNLOCKS.map((u) => [u.id, u.at]));
/** gauge value that unlocks this id (undefined = not a gauge reward) */
export function gaugeAt(id: string): number | undefined {
  return GAUGE_AT.get(id);
}
export function gaugeUnlocked(save: SaveData, id: string): boolean {
  const at = GAUGE_AT.get(id);
  return at === undefined || heatGauge(save) >= at;
}
/** the next gauge reward still to come */
export function nextGaugeUnlock(save: SaveData): { at: number; id: string; kind: string } | null {
  const g = heatGauge(save);
  return GAUGE_UNLOCKS.find((u) => u.at > g) ?? null;
}

/** coin multiplier for a run with this many 刻印 points */
export function heatCoinMul(points: number): number {
  return 1 + (HEAT.coinPerPt / 100) * points;
}

// ───────────────────────── 日替わりの試練 ─────────────────────────

/** today as YYYY-MM-DD in the player's local time */
export function todayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export interface DailyPlan {
  date: string;
  seed: number;
  threat: number;
  /** stage (board look + enemies), 0〜10 */
  theme: number;
  dice: string;
  heat: HeatRanks;
  /** 恩恵 (DAILY_BUFFS ids) */
  buffs: string[];
  /** special name of the day (DAILY.fixed) */
  name?: string;
  /** played on a season's board (DAILY.fixed) */
  season?: SeasonId;
}

/** the 恩恵 of a 日替わりの試練 (applied to the stats a run starts with) */
export function applyDailyBuffs(s: RunStats, buffs: string[]) {
  for (const id of buffs) {
    const b = DAILY_BUFFS[id];
    if (!b) continue;
    const cur = s[b.stat] as number;
    const v = b.op === 'mul' ? cur * (1 + b.v / 100) : b.op === 'div' ? cur / (1 + b.v / 100) : b.op === 'pct' ? cur + b.v / 100 : cur + b.v;
    (s[b.stat] as number) = v;
  }
}
export function buffDesc(id: string): string {
  const b = DAILY_BUFFS[id];
  return b ? b.desc.replace('{v}', String(b.v)) : '';
}

/** DAILY.fixed of a date: the yearly 'MM-DD' entry, overridden by a 'YYYY-MM-DD' one */
export function dailyFixed(date: string): DailyFixed | null {
  const a = DAILY.fixed[date.slice(5)];
  const b = DAILY.fixed[date];
  return a || b ? { ...a, ...b } : null;
}

const rngFrom = (seed: number) => {
  let s = seed % 2147483647 || 1;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
};
const dayNumber = (date: string) => Math.round(dayDiff('2020-01-01', date));

/**
 * 日替わりのダイス: the pool is walked in a shuffled order, one dice a day, reshuffled every lap —
 * so a dice never comes twice in a row (the first of a new lap is never the last of the previous one).
 */
function dailyDice(n: number, pool: string[]): string {
  const L = pool.length;
  if (L <= 1) return pool[0];
  const lap = (c: number) => {
    const r = rngFrom(hashStr(`dice-lap:${c}`));
    const a = pool.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const c = Math.floor(n / L);
  const k = ((n % L) + L) % L;
  const cur = lap(c);
  if (cur[0] === lap(c - 1)[L - 1]) [cur[0], cur[1]] = [cur[1], cur[0]];
  return cur[k];
}

const dateOf = (n: number) => {
  const d = new Date(Date.UTC(2020, 0, 1 + n));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
};
const fixedDice = (n: number, diceIds: string[]) => {
  const f = dailyFixed(dateOf(n))?.dice;
  return f && diceIds.includes(f) ? f : undefined;
};
/** the dice of day n: a DAILY.fixed dice, or the day's turn in the lap — moved aside when it would repeat a neighbouring day */
function finalDice(n: number, pool: string[], diceIds: string[], depth: number): string {
  const fx = fixedDice(n, diceIds);
  if (fx) return fx;
  const d = dailyDice(n, pool);
  if (depth > 4 || pool.length < 3) return d;
  const avoid = new Set([finalDice(n - 1, pool, diceIds, depth + 1), fixedDice(n + 1, diceIds)]);
  if (!avoid.has(d)) return d;
  const lap = pool.indexOf(d);
  for (let k = 1; k < pool.length; k++) {
    const c = pool[(lap + k) % pool.length];
    if (!avoid.has(c)) return c;
  }
  return d;
}

/**
 * The challenge of a day: same for everyone on that date (the threat follows the player's progress).
 * Rules live in config/endgame.ts (DAILY); DAILY.fixed overrides chosen days.
 */
export function dailyPlan(date: string, maxCleared: number, diceIds: string[]): DailyPlan {
  const seed = hashStr(`dice-board:${date}`);
  const rnd = rngFrom(seed);
  const top = Math.max(0, Math.min(20, maxCleared));
  let threat = Math.max(0, top - Math.floor(rnd() * (DAILY.threatBelow + 1)));
  const themes = DAILY.themes.length ? DAILY.themes : [0];
  let theme = themes[Math.floor(rnd() * themes.length) % themes.length];
  const pool = (DAILY.dice.length ? DAILY.dice : diceIds).filter((d) => diceIds.includes(d));
  const n = dayNumber(date);
  let dice = DAILY.noRepeatDice ? finalDice(n, pool, diceIds, 0) : pool[Math.floor(rnd() * pool.length) % pool.length];
  const mods = (DAILY.modPool.length ? DAILY.modPool : HEAT_IDS).slice();
  let heat: HeatRanks = {};
  for (let i = 0; i < DAILY.mods && mods.length; i++) {
    const id = mods.splice(Math.floor(rnd() * mods.length) % mods.length, 1)[0];
    heat[id] = 1;
  }
  const bpool = (DAILY.buffPool.length ? DAILY.buffPool : Object.keys(DAILY_BUFFS).filter((b) => !DAILY_BUFFS[b].special)).filter((b) => b in DAILY_BUFFS);
  let buffs: string[] = [];
  for (let i = 0; i < DAILY.buffs && bpool.length; i++) buffs.push(bpool.splice(Math.floor(rnd() * bpool.length) % bpool.length, 1)[0]);
  const fix = dailyFixed(date);
  let name: string | undefined;
  let season: SeasonId | undefined;
  if (fix) {
    if (fix.threat !== undefined) threat = Math.max(0, Math.min(20, fix.threat));
    if (fix.theme !== undefined) theme = fix.theme;
    if (fix.dice && diceIds.includes(fix.dice)) dice = fix.dice;
    if (fix.heat) heat = { ...fix.heat };
    if (fix.buffs) buffs = fix.buffs.filter((b) => b in DAILY_BUFFS);
    name = fix.name;
    season = fix.season;
  }
  return { date, seed, threat, theme, dice, heat, buffs, name, season };
}

/** days between two YYYY-MM-DD keys */
export function dayDiff(a: string, b: string): number {
  const p = (k: string) => {
    const [y, m, d] = k.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((p(b) - p(a)) / 86400000);
}
