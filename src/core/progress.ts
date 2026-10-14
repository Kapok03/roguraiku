import { UPGRADES } from '../config/balance';
import { TEXT as X } from '../config/text';
import { fillText } from '../config/cards';
import { effectiveToday } from './season';
import { creditRun } from './achievements';
import { CARDS } from './cards';
import { FINAL_WAVE, MAX_THREAT } from './enemies';
import type { Game, RunConfig } from './game';
import {
  CLEAR_REWARD, DICE_MAP, DICE_TYPES, META_MAP, WAVE_MILESTONES, isCardUnlocked, metaCost, metaStats, researchList, type SaveData,
} from './meta';
import { DAILY, HEAT, applyDailyBuffs, dailyFixed, applyHeatStats, dailyPlan, gaugeAt, gaugeUnlocked, heatGauge, GAUGE_UNLOCKS, dayDiff, heatCoinMul, runMods, todayKey, type DailyPlan, type HeatRanks } from './heat';

export interface RunOptions {
  dice?: string;
  heat?: HeatRanks;
  /** date of a 日替わりの試練 (YYYY-MM-DD) */
  daily?: string;
  threat?: number;
  endless?: boolean;
}

/**
 * Everything a run starts with. Normal / endless runs use the hub's dice + 刻印;
 * a 日替わりの試練 uses that day's plan (threat, dice, 刻印 and seed).
 */
export function makeRunConfig(save: SaveData, seed?: number, opt: RunOptions = {}): RunConfig {
  const unlocked = new Set<string>();
  for (const c of CARDS) if (isCardUnlocked(save, c.id)) unlocked.add(c.id);
  let plan: DailyPlan | null = null;
  if (opt.daily) plan = dailyPlan(opt.daily, dailyTop(save), DICE_TYPES.map((d) => d.id));
  else if (opt.dice === undefined && dailyActive(save)) plan = todaysPlan(save);
  const endless = plan ? false : opt.endless ?? endlessActive(save);
  const diceId = plan?.dice ?? opt.dice ?? save.selectedDice;
  const dice = DICE_MAP[diceId] ?? DICE_MAP.d_basic;
  // エンドレスには刻印を付けられない（記録・ゲージ・刻印の報酬もなし）
  const heat: HeatRanks = plan ? plan.heat : endless ? {} : opt.heat ?? (heatUnlocked(save) ? { ...(save.heat ?? {}) } : {});
  const base = metaStats(save, dice.id);
  applyHeatStats(base, heat);
  if (plan) {
    base.xpMul *= 1 + DAILY.xpBonus / 100; // every 日替わりの試練: more XP (not one of the 恩恵)
    applyDailyBuffs(base, plan.buffs);
  }
  return {
    base,
    unlocked,
    startCards: dice.startCards ? { ...dice.startCards } : undefined,
    startLevelUps: save.upgrades.m_start ?? 0,
    threat: plan ? plan.threat : opt.threat ?? (endless ? ENDLESS_THREAT : Math.max(0, Math.min(save.selectedThreat, maxSelectableThreat(save)))),
    endless,
    seed: plan ? plan.seed : seed,
    mods: runMods(heat),
    themeOverride: plan?.theme,
    heat,
    daily: plan?.date,
    buffs: plan?.buffs,
    season: plan?.season,
    dice: dice.id,
  };
}

/** 刻印 can be set after clearing HEAT.unlockClear */
export function heatUnlocked(save: SaveData): boolean {
  return !!save.debug || save.maxThreatCleared >= HEAT.unlockClear;
}

export function dailyUnlocked(save: SaveData): boolean {
  return !!save.debug || save.maxThreatCleared >= DAILY.unlockClear;
}
export function dailyActive(save: SaveData): boolean {
  return !!save.daily && dailyUnlocked(save);
}
/** the 日替わりの試練 date: today (developer mode: the date set in the settings / daily panel) */
export function dailyDate(save: SaveData): string {
  return effectiveToday(save);
}
/** a YYYY-MM-DD key moved by some days */
export function shiftDate(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return todayKey(new Date(y, m - 1, d + days));
}
export function todaysPlan(save: SaveData, date = dailyDate(save)): DailyPlan {
  return dailyPlan(date, dailyTop(save), DICE_TYPES.map((d) => d.id));
}
/** highest threat a 日替わりの試練 may use (developer mode: everything) */
function dailyTop(save: SaveData): number {
  return save.debug ? MAX_THREAT : save.maxThreatCleared;
}
/** board look of a 日替わりの試練 (stage 1〜10 in its ・極 dress past 危険度10) */
export function dailyLook(plan: { theme: number; threat: number }): number {
  return plan.threat > 10 && plan.theme > 0 ? plan.theme + 10 : plan.theme;
}
/** already cleared today's challenge? */
export function dailyDone(save: SaveData, date = dailyDate(save)): boolean {
  return save.dailyLog?.last === date;
}
/** reward for clearing a 日替わりの試練 for the first time that day (streak counts the day being cleared) */
export function dailyReward(threat: number, streak: number): number {
  return Math.round(clearReward(threat) * DAILY.rewardMul * (1 + (DAILY.streakBonus / 100) * Math.min(DAILY.streakMax, Math.max(0, streak - 1))));
}

/** endless mode is played on the demon-realm board at 危険度5 strength (and keeps scaling every wave) */
export const ENDLESS_THREAT = 5;

export function endlessUnlocked(save: SaveData): boolean {
  return !!save.debug || save.maxThreatCleared >= ENDLESS_THREAT;
}

export function endlessActive(save: SaveData): boolean {
  return !!save.endless && endlessUnlocked(save);
}

export interface RunReward {
  runGold: number;
  milestoneGold: number;
  clearGold: number;
  total: number;
  newBest: boolean;
  milestones: number[];
  cleared: boolean;
  threat: number;
  newThreat: boolean;
  /** 刻印 points of the run and the extra coins they gave */
  heat: number;
  heatGold: number;
  newBestHeat: boolean;
  /** 日替わりの試練: date, first clear of the day bonus and the streak after this run */
  daily?: string;
  dailyGold: number;
  dailyStreak: number;
  /** 称号 earned by this run (記念日の試練) */
  newTitle?: string;
  /** 刻印ゲージ after the run and the rewards it unlocked just now */
  gauge: number;
  gaugeGain: number;
  unlocked: { id: string; kind: string }[];
}

export function clearReward(threat: number): number {
  return Math.round(CLEAR_REWARD.clearBase * (1 + threat));
}

export function applyRunResult(save: SaveData, g: Game, playSeconds: number): RunReward {
  const threat = g.threat;
  const cleared = g.phase === 'victory';
  // waves fully survived: clearing W10 counts as 10 (dying in W11 doesn't count W11 as reached)
  const reached = cleared ? FINAL_WAVE : g.wavesCleared;
  const endless = !!g.cfg.endless;
  const runGold = Math.floor(g.gold);
  let milestoneGold = 0;
  const milestones: number[] = [];
  for (const m of WAVE_MILESTONES) {
    const key = `w${m.wave}`;
    const ok = cleared || reached >= m.wave;
    if (ok && !save.milestones[key]) {
      save.milestones[key] = true;
      milestoneGold += m.reward;
      milestones.push(m.wave);
    }
  }
  let clearGold = 0;
  let newThreat = false;
  if (cleared) {
    save.clears++;
    if (threat > save.maxThreatCleared) {
      save.maxThreatCleared = threat;
      clearGold = clearReward(threat);
      newThreat = true;
    } else clearGold = Math.round(clearReward(threat) * CLEAR_REWARD.clearRepeat);
  }
  // 刻印: more coins for every point; record the best cleared heat per threat
  const gauge0 = heatGauge(save);
  const heat = g.mods.heat;
  const heatGold = heat > 0 ? Math.round((runGold + clearGold) * (heatCoinMul(heat) - 1) * (1 + ((save.upgrades.m_heatgold ?? 0) * (UPGRADES.m_heatgold?.perLv ?? 0)) / 100)) : 0;
  let newBestHeat = false;
  if (cleared && heat > 0 && !g.cfg.daily && !endless) {
    save.bestHeat ??= {};
    if (heat > (save.bestHeat[threat] ?? 0)) {
      save.bestHeat[threat] = heat;
      newBestHeat = true;
    }
  }
  if (cleared && !endless && heat > (save.maxHeat ?? 0)) save.maxHeat = heat;
  // 日替わりの試練: a bonus for the first clear of the day, with a streak for consecutive days
  let dailyGold = 0;
  let dailyStreak = save.dailyLog?.streak ?? 0;
  const daily = g.cfg.daily;
  if (daily && cleared && save.dailyLog?.last !== daily) {
    const log = (save.dailyLog ??= { streak: 0, bestStreak: 0, clears: 0 });
    log.streak = log.last && dayDiff(log.last, daily) === 1 ? log.streak + 1 : 1;
    log.bestStreak = Math.max(log.bestStreak, log.streak);
    log.clears++;
    log.last = daily;
    dailyStreak = log.streak;
    dailyGold = dailyReward(threat, log.streak);
  }
  // 記念日の試練: its 称号 (once)
  let newTitle: string | undefined;
  const ttl = daily && cleared ? dailyFixed(daily)?.title : undefined;
  if (ttl && !save.titles?.[ttl]) {
    (save.titles ??= {})[ttl] = daily!;
    newTitle = ttl;
  }
  const prevBest = endless ? (save.bestEndless ?? 0) : save.bestWaveByThreat[threat] ?? 0;
  const newBest = reached > prevBest;
  if (newBest) {
    if (endless) save.bestEndless = reached;
    else save.bestWaveByThreat[threat] = reached;
  }
  save.bestWave = Math.max(save.bestWave, reached);
  const total = runGold + milestoneGold + clearGold + heatGold + dailyGold;
  save.coins += total;
  save.totalCoins += total;
  save.runs++;
  save.totalKills += g.kills;
  save.playTime += playSeconds;
  creditRun(save, g.runProgress());
  const gauge = heatGauge(save);
  const unlocked = GAUGE_UNLOCKS.filter((u) => u.at > gauge0 && u.at <= gauge).map((u) => ({ id: u.id, kind: u.kind }));
  return { runGold, milestoneGold, clearGold, total, newBest, milestones, cleared, threat, newThreat, heat, heatGold, newBestHeat, daily, dailyGold, dailyStreak, gauge, gaugeGain: gauge - gauge0, unlocked, newTitle };
}

/** highest threat the player may pick (debug mode lets you jump ahead) */
export function maxSelectableThreat(save: SaveData): number {
  return save.debug ? MAX_THREAT : Math.min(MAX_THREAT, save.maxThreatCleared + 1);
}

/** wave requirements are ignored in debug mode */
export function waveReqMet(save: SaveData, reqWave: number | undefined): boolean {
  return !!save.debug || !reqWave || save.bestWave >= reqWave;
}

/** debug mode gives unlimited coins — unless the custom-gold mode is on too, which takes priority (real coins you set yourself) */
export function freeGold(save: SaveData): boolean {
  return !!save.debug && !save.coinDebug;
}

/** coins are unlimited in debug mode */
export function affordable(save: SaveData, cost: number): boolean {
  return freeGold(save) || save.coins >= cost;
}

export function upgradeCost(save: SaveData, id: string): number {
  const m = META_MAP[id];
  return metaCost(m, save.upgrades[id] ?? 0);
}

export function canBuyUpgrade(save: SaveData, id: string): boolean {
  const m = META_MAP[id];
  const lv = save.upgrades[id] ?? 0;
  if (!m || lv >= m.maxLv) return false;
  if (metaLocked(save, m.id)) return false;
  return affordable(save, metaCost(m, lv));
}

/** an upgrade still behind its wave / threat-clear requirement (debug mode ignores both) */
export function metaLocked(save: SaveData, id: string): boolean {
  const m = META_MAP[id];
  if (!m) return false;
  if (!gaugeUnlocked(save, id)) return true; // 刻印ゲージの報酬（開発者モードでも、ゲージが届くまでは解放しない）
  if (save.debug) return false;
  if (!waveReqMet(save, m.reqWave)) return true;
  if (m.reqHeat !== undefined && (save.maxHeat ?? 0) < m.reqHeat) return true;
  return m.reqClear !== undefined && save.maxThreatCleared < m.reqClear;
}

export function buyUpgrade(save: SaveData, id: string): boolean {
  if (!canBuyUpgrade(save, id)) return false;
  if (!freeGold(save)) save.coins -= upgradeCost(save, id);
  save.upgrades[id] = (save.upgrades[id] ?? 0) + 1;
  return true;
}

/** debug: take back one level of a title-screen upgrade (as if it was never bought) */
export function undoUpgrade(save: SaveData, id: string): boolean {
  const lv = save.upgrades[id] ?? 0;
  if (!save.debug || lv <= 0) return false;
  if (lv === 1) delete save.upgrades[id];
  else save.upgrades[id] = lv - 1;
  return true;
}

/** debug: every title-screen upgrade to its max level for free; returns how many levels were added */
export function debugMaxAllUpgrades(save: SaveData): number {
  if (!save.debug) return 0;
  let n = 0;
  for (const m of Object.values(META_MAP)) {
    const lv = save.upgrades[m.id] ?? 0;
    if (lv < m.maxLv) {
      n += m.maxLv - lv;
      save.upgrades[m.id] = m.maxLv;
    }
  }
  return n;
}

/** debug: every title-screen upgrade back to Lv0 (no refund); returns how many upgrades were reset */
export function debugResetAllUpgrades(save: SaveData): number {
  if (!save.debug) return 0;
  const n = Object.values(save.upgrades).filter((lv) => lv > 0).length;
  save.upgrades = {};
  return n;
}

/** debug: research everything for free; returns how many were added */
export function debugResearchAll(save: SaveData): number {
  if (!save.debug) return 0;
  let n = 0;
  for (const r of researchList()) {
    if (save.research[r.id]) continue;
    save.research[r.id] = true;
    n++;
  }
  return n;
}

/** debug: forget every research (the selected dice falls back to the basic one); returns how many were forgotten */
export function debugResetAllResearch(save: SaveData): number {
  if (!save.debug) return 0;
  const n = Object.keys(save.research).filter((id) => save.research[id]).length;
  save.research = {};
  save.selectedDice = 'd_basic';
  return n;
}

/** debug: forget a research (a forgotten dice can no longer stay selected) */
export function undoResearch(save: SaveData, id: string): boolean {
  if (!save.debug || !save.research[id]) return false;
  delete save.research[id];
  if (save.selectedDice === id) save.selectedDice = 'd_basic';
  return true;
}

/** a research still behind its wave / threat-clear requirement (debug mode ignores both) */
export function researchLocked(save: SaveData, it: { reqWave?: number; reqClear?: number; reqHeat?: number }): boolean {
  if (save.debug) return false;
  if (!waveReqMet(save, it.reqWave)) return true;
  if (it.reqHeat !== undefined && (save.maxHeat ?? 0) < it.reqHeat) return true;
  return it.reqClear !== undefined && save.maxThreatCleared < it.reqClear;
}

/** what is still needed to unlock (wave first, then threat) */
export function reqText(save: SaveData, it: { id?: string; reqWave?: number; reqClear?: number; reqHeat?: number }, verb: string): string {
  const gat = it.id ? gaugeAt(it.id) : undefined;
  if (gat !== undefined && !gaugeUnlocked(save, it.id!)) return fillText(X.req.gauge, { n: gat, verb });
  if (!waveReqMet(save, it.reqWave)) return fillText(X.req.wave, { n: it.reqWave ?? 0, verb });
  if (it.reqClear !== undefined && save.maxThreatCleared < it.reqClear) return fillText(X.req.clear, { n: it.reqClear, verb });
  return fillText(X.req.heat, { n: it.reqHeat ?? 0, verb });
}

export function canResearch(save: SaveData, id: string): boolean {
  const it = researchList().find((r) => r.id === id);
  if (!it || save.research[id]) return false;
  return !researchLocked(save, it) && affordable(save, it.cost);
}

export function buyResearch(save: SaveData, id: string): boolean {
  if (!canResearch(save, id)) return false;
  const it = researchList().find((r) => r.id === id)!;
  if (!freeGold(save)) save.coins -= it.cost;
  save.research[id] = true;
  return true;
}

export function isTypeSelectable(save: SaveData, id: string) {
  const d = DICE_MAP[id];
  return !!d && (!d.unlock || !!save.research[id]);
}
