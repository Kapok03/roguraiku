import { CARDS } from './cards';
import { FINAL_WAVE } from './enemies';
import type { Game, RunConfig } from './game';
import {
  DICE_MAP, META_MAP, WAVE_MILESTONES, isCardUnlocked, metaCost, metaStats, researchList, type SaveData,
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
    threat: Math.max(0, Math.min(save.selectedThreat, save.maxThreatCleared + 1)),
    seed,
  };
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
  return Math.round(600 * (1 + threat));
}

export function applyRunResult(save: SaveData, g: Game, playSeconds: number): RunReward {
  const threat = g.threat;
  const cleared = g.phase === 'victory';
  const reached = cleared ? FINAL_WAVE : g.wave;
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
    } else clearGold = Math.round(clearReward(threat) * 0.2);
  }
  const prevBest = save.bestWaveByThreat[threat] ?? 0;
  const newBest = reached > prevBest;
  if (newBest) save.bestWaveByThreat[threat] = reached;
  save.bestWave = Math.max(save.bestWave, reached);
  const total = runGold + milestoneGold + clearGold;
  save.coins += total;
  save.totalCoins += total;
  save.runs++;
  save.totalKills += g.kills;
  save.playTime += playSeconds;
  return { runGold, milestoneGold, clearGold, total, newBest, milestones, cleared, threat, newThreat };
}

export function upgradeCost(save: SaveData, id: string): number {
  const m = META_MAP[id];
  return metaCost(m, save.upgrades[id] ?? 0);
}

export function canBuyUpgrade(save: SaveData, id: string): boolean {
  const m = META_MAP[id];
  const lv = save.upgrades[id] ?? 0;
  if (!m || lv >= m.maxLv) return false;
  if (m.reqWave && save.bestWave < m.reqWave) return false;
  return save.coins >= metaCost(m, lv);
}

export function buyUpgrade(save: SaveData, id: string): boolean {
  if (!canBuyUpgrade(save, id)) return false;
  save.coins -= upgradeCost(save, id);
  save.upgrades[id] = (save.upgrades[id] ?? 0) + 1;
  return true;
}

export function canResearch(save: SaveData, id: string): boolean {
  const it = researchList().find((r) => r.id === id);
  if (!it || save.research[id]) return false;
  return save.bestWave >= it.reqWave && save.coins >= it.cost;
}

export function buyResearch(save: SaveData, id: string): boolean {
  if (!canResearch(save, id)) return false;
  const it = researchList().find((r) => r.id === id)!;
  save.coins -= it.cost;
  save.research[id] = true;
  return true;
}

export function isTypeSelectable(save: SaveData, id: string) {
  const d = DICE_MAP[id];
  return !!d && (!d.unlock || !!save.research[id]);
}
