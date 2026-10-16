import { ACHIEVEMENTS, ACHIEVEMENT_TEXT, ACHIEVEMENT_TYPES, type AchievementCfg, type AchievementType } from '../config/achievements';
import { TEXT as X } from '../config/text';
import { fillText } from '../config/cards';
import { fmt } from './format';
import { themeOf } from './themes';
import type { SaveData } from './meta';
import { heatGauge } from './heat';

export { ACHIEVEMENTS, ACHIEVEMENT_TEXT, ACHIEVEMENT_TYPES };
export type { AchievementCfg, AchievementType };

/** what the current run has done so far (counted before it is added to the lifetime totals) */
export interface RunProgress {
  damage: number;
  maxHit: number;
  kills: number;
  bosses: number;
  evos: number;
  level: number;
  wave: number;
  endless: boolean;
}

/** lifetime totals kept in the save */
export interface Lifetime {
  damage: number;
  maxHit: number;
  bosses: number;
  evos: number;
  maxLevel: number;
}

export function lifetime(save: SaveData): Lifetime {
  save.lifetime ??= { damage: 0, maxHit: 0, bosses: 0, evos: 0, maxLevel: 0 };
  return save.lifetime;
}

/** 1 = reached (reward waiting), 2 = reward taken */
export function achState(save: SaveData, id: string): 0 | 1 | 2 {
  return (save.achievements?.[id] ?? 0) as 0 | 1 | 2;
}

/** the number an achievement compares with its target */
export function achValue(save: SaveData, type: AchievementType, run?: RunProgress, a?: AchievementCfg): number {
  const L = lifetime(save);
  switch (type) {
    case 'clear':
      return save.maxThreatCleared;
    case 'wave':
      return Math.max(save.bestWave, run && !run.endless ? run.wave : 0);
    case 'endless':
      return Math.max(save.bestEndless ?? 0, run?.endless ? run.wave : 0);
    case 'damage':
      return L.damage + (run?.damage ?? 0);
    case 'hit':
      return Math.max(L.maxHit, run?.maxHit ?? 0);
    case 'kills':
      return save.totalKills + (run?.kills ?? 0);
    case 'bosses':
      return L.bosses + (run?.bosses ?? 0);
    case 'level':
      return Math.max(L.maxLevel, run?.level ?? 0);
    case 'evos':
      return L.evos + (run?.evos ?? 0);
    case 'coins':
      return save.totalCoins;
    case 'runs':
      return save.runs;
    case 'research':
      return Object.values(save.research).filter(Boolean).length;
    case 'upgrades':
      return Object.values(save.upgrades).reduce((a, b) => a + b, 0);
    case 'playtime':
      return Math.floor(save.playTime / 60);
    case 'debug':
      return save.debug ? 1 : 0;
    case 'badges':
      return ACHIEVEMENTS.filter((a) => !a.hidden && achState(save, a.id) > 0).length;
    case 'heat':
      return save.maxHeat ?? 0;
    case 'gauge':
      return heatGauge(save);
    case 'daily':
      return save.dailyLog?.clears ?? 0;
    case 'streak':
      return save.dailyLog?.bestStreak ?? 0;
    case 'special':
      return a?.day && save.specialClears?.[a.day] ? 1 : 0; // 記念日の試練 (any year)
    case 'code':
      return 0; // only ever given by redeemCode
  }
}

export function achDone(save: SaveData, a: AchievementCfg, run?: RunProgress): boolean {
  // 'clear' is "this threat cleared" (target 0 = 通常), so it compares with >= on maxThreatCleared (-1 = none)
  return achValue(save, a.type, run, a) >= a.target;
}

/** badges on the wall: hidden ones only once reached */
export function visibleAchievements(save: SaveData): AchievementCfg[] {
  return ACHIEVEMENTS.filter((a) => !a.hidden || achState(save, a.id) > 0);
}

/** what the "n / total" counts: hidden badges never count, even once reached */
export function countedAchievements(): AchievementCfg[] {
  return ACHIEVEMENTS.filter((a) => !a.hidden);
}

/** コード入力: the badge for this code, and whether it was new */
export function redeemCode(save: SaveData, code: string): { a: AchievementCfg; fresh: boolean } | null {
  // exact match: upper / lower case count
  const c = code.trim();
  const a = ACHIEVEMENTS.find((x) => x.type === 'code' && x.code === c);
  if (!a) return null;
  if (achState(save, a.id)) return { a, fresh: false };
  save.achievements ??= {};
  save.achievements[a.id] = a.reward > 0 ? 1 : 2;
  return { a, fresh: true };
}

/** a hidden achievement shows nothing about itself until it is reached */
export function achHiddenFor(save: SaveData, a: AchievementCfg): boolean {
  return !!a.hidden && !achState(save, a.id);
}

/** badge colour: its own colour if set, otherwise its type's */
export function badgeColor(a: AchievementCfg): string {
  return a.color ?? ACHIEVEMENT_TYPES[a.type].color;
}

/** 枠の素材の名前（tier 0〜7） */
export const TIER_NAMES = X.misc.tierNames;

/** badge frame tier: set in the config, or spread over the series by order (first = bronze, last = diamond) */
export function badgeTier(a: AchievementCfg): number {
  if (a.tier !== undefined) return Math.max(0, Math.min(7, a.tier));
  const series = ACHIEVEMENTS.filter((x) => x.type === a.type && !x.hidden);
  const i = series.indexOf(a);
  if (i < 0 || series.length <= 1) return 0;
  return Math.min(7, Math.round((i * 7) / (series.length - 1)));
}

/** description with its numbers filled in */
export function achDesc(a: AchievementCfg): string {
  return fillText(a.desc, { n: fmt(a.target), stage: a.type === 'clear' ? themeOf(a.target).name : '', time: fmtMinutes(a.target) });
}

/** minutes as 「30分」「1時間」「1時間30分」「100時間」 */
export function fmtMinutes(min: number): string {
  const m = Math.floor(min);
  if (m < 60) return fillText(X.misc.minutes, { m });
  const h = Math.floor(m / 60);
  return m % 60 ? fillText(X.misc.hoursMinutes, { h, m: m % 60 }) : fillText(X.misc.hours, { h });
}

/** the mode codes that are switched on in this save (開発者モード / ゴールド編集モード) */
function activeModeCodes(save: SaveData): string[] {
  const out: string[] = [];
  if (save.debug) out.push('kapok');
  if (save.coinDebug) out.push('kapokm');
  return out;
}

/** mark newly reached achievements; returns them (for a toast) */
export function checkAchievements(save: SaveData, run?: RunProgress): AchievementCfg[] {
  save.achievements ??= {};
  const fresh: AchievementCfg[] = [];
  // repeat while something new turns up: a new badge can complete a バッジ収集 goal
  for (let added = true; added; ) {
    added = false;
    for (const a of ACHIEVEMENTS) {
      if (achState(save, a.id) === 1 && a.reward <= 0) save.achievements[a.id] = 2; // nothing to take
      if (achState(save, a.id)) continue;
      // a code badge tied to a mode code (kapok / kapokm) is earned while that mode is on
      if (a.type === 'code') {
        if (!a.code || !activeModeCodes(save).includes(a.code)) continue;
        save.achievements[a.id] = a.reward > 0 ? 1 : 2;
        fresh.push(a);
        added = true;
        continue;
      }
      if (achDone(save, a, run)) {
        // nothing to take → straight to "taken" (no claim button / red dot)
        save.achievements[a.id] = a.reward > 0 ? 1 : 2;
        fresh.push(a);
        added = true;
      }
    }
  }
  return fresh;
}

/** debug: count an achievement as reached (its reward can then be taken) */
export function forceAchievement(save: SaveData, id: string): boolean {
  if (!save.debug || achState(save, id) || !ACHIEVEMENTS.some((a) => a.id === id)) return false;
  save.achievements ??= {};
  save.achievements[id] = 1;
  return true;
}

/** debug: back to not reached (it comes back on the next check if the condition is still met) */
export function resetAchievement(save: SaveData, id: string): boolean {
  if (!save.debug || !achState(save, id)) return false;
  delete save.achievements![id];
  return true;
}

/** debug: every normal achievement reached at once (hidden ones are left alone); returns how many changed */
export function forceAllAchievements(save: SaveData): number {
  if (!save.debug) return 0;
  let n = 0;
  for (const a of ACHIEVEMENTS) if (!a.hidden && forceAchievement(save, a.id)) n++;
  return n;
}

/** debug: every normal achievement back to not reached (hidden ones are kept) */
export function resetAllAchievements(save: SaveData): number {
  if (!save.debug) return 0;
  let n = 0;
  for (const a of ACHIEVEMENTS) if (!a.hidden && resetAchievement(save, a.id)) n++;
  return n;
}

/** take the reward of a reached achievement */
export function claimAchievement(save: SaveData, id: string): number {
  const a = ACHIEVEMENTS.find((x) => x.id === id);
  if (!a || achState(save, id) !== 1) return 0;
  save.achievements![id] = 2;
  save.coins += a.reward;
  return a.reward;
}

/** take every waiting reward at once; returns [how many, total coins] */
export function claimAllAchievements(save: SaveData): [number, number] {
  let n = 0;
  let coins = 0;
  for (const a of ACHIEVEMENTS) {
    if (achState(save, a.id) !== 1) continue;
    coins += claimAchievement(save, a.id);
    n++;
  }
  return [n, coins];
}

export function unclaimedCount(save: SaveData): number {
  return ACHIEVEMENTS.filter((a) => achState(save, a.id) === 1).length;
}

/** add a finished run to the lifetime totals (kills / coins / runs are already counted elsewhere) */
export function creditRun(save: SaveData, run: RunProgress) {
  const L = lifetime(save);
  L.damage += run.damage;
  L.maxHit = Math.max(L.maxHit, run.maxHit);
  L.bosses += run.bosses;
  L.evos += run.evos;
  L.maxLevel = Math.max(L.maxLevel, run.level);
}
