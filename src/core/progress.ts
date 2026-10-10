import { creditRun } from './achievements';
import { CARDS } from './cards';
import { FINAL_WAVE, MAX_THREAT } from './enemies';
import type { Game, RunConfig } from './game';
import {
  CLEAR_REWARD, DICE_MAP, META_MAP, WAVE_MILESTONES, isCardUnlocked, metaCost, metaStats, researchList, type SaveData,
} from './meta';

export function makeRunConfig(save: SaveData, seed?: number): RunConfig {
  const unlocked = new Set<string>();
  for (const c of CARDS) if (isCardUnlocked(save, c.id)) unlocked.add(c.id);
  const dice = DICE_MAP[save.selectedDice] ?? DICE_MAP.d_basic;
  return {
    base: metaStats(save),
    unlocked,
    startCards: dice.startCards ? { ...dice.startCards } : undefined,
    startLevelUps: save.upgrades.m_start ?? 0,
    threat: endlessActive(save) ? ENDLESS_THREAT : Math.max(0, Math.min(save.selectedThreat, maxSelectableThreat(save))),
    endless: endlessActive(save),
    seed,
  };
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
  const prevBest = endless ? (save.bestEndless ?? 0) : save.bestWaveByThreat[threat] ?? 0;
  const newBest = reached > prevBest;
  if (newBest) {
    if (endless) save.bestEndless = reached;
    else save.bestWaveByThreat[threat] = reached;
  }
  save.bestWave = Math.max(save.bestWave, reached);
  const total = runGold + milestoneGold + clearGold;
  save.coins += total;
  save.totalCoins += total;
  save.runs++;
  save.totalKills += g.kills;
  save.playTime += playSeconds;
  creditRun(save, g.runProgress());
  return { runGold, milestoneGold, clearGold, total, newBest, milestones, cleared, threat, newThreat };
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
  if (!m || save.debug) return false;
  if (!waveReqMet(save, m.reqWave)) return true;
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
export function researchLocked(save: SaveData, it: { reqWave?: number; reqClear?: number }): boolean {
  if (save.debug) return false;
  if (!waveReqMet(save, it.reqWave)) return true;
  return it.reqClear !== undefined && save.maxThreatCleared < it.reqClear;
}

/** what is still needed to unlock (wave first, then threat) */
export function reqText(save: SaveData, it: { reqWave?: number; reqClear?: number }, verb: string): string {
  return !waveReqMet(save, it.reqWave) ? `ウェーブ${it.reqWave}クリアで${verb}` : `危険度${it.reqClear}クリアで${verb}`;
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
