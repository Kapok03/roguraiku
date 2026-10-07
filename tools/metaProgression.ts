/**
 * Simulates a player's whole journey: play a run → spend coins → repeat.
 * Reports how long (in real play minutes) it takes to hit each milestone.
 *   npx tsx tools/metaProgression.ts [profile] [runs] [seed]
 */
import { Game } from '../src/core/game';
import { META_UPGRADES, metaCost, newSave, researchList, type SaveData } from '../src/core/meta';
import { applyRunResult, buyResearch, buyUpgrade, canResearch, makeRunConfig, metaLocked, researchLocked, upgradeCost } from '../src/core/progress';
import { PROFILES, playRun } from './bot';

const prof = PROFILES[process.argv[2] ?? 'normal'];
const MAX_RUNS = Number(process.argv[3] ?? 80);
const seed0 = Number(process.argv[4] ?? 1);
const quiet = process.env.QUIET === '1';

const WEIGHT: Record<string, number> = {
  m_atk: 1.0, m_hp: 0.8, m_reload: 0.9, m_regen: 0.45, m_gold: 0.7, m_xp: 0.5, m_armor: 0.5, m_crit: 0.4,
  m_size: 0.4, m_luck: 0.25, m_stock: 0.6, m_reroll: 0.35, m_banish: 0.2, m_choice: 0.8, m_slot: 0.7,
  m_auto: 1.2, m_start: 0.5, m_multi: 1.0, m_shield: 0.6, m_pick: 0.4,
};

function spend(save: SaveData): string[] {
  const bought: string[] = [];
  for (;;) {
    let best: { id: string; kind: 'up' | 'res'; score: number; cost: number } | null = null;
    for (const m of META_UPGRADES) {
      const lv = save.upgrades[m.id] ?? 0;
      if (lv >= m.maxLv || metaLocked(save, m.id)) continue;
      const cost = metaCost(m, lv);
      const score = cost / (WEIGHT[m.id] ?? 0.3);
      if (!best || score < best.score) best = { id: m.id, kind: 'up', score, cost };
    }
    for (const r of researchList()) {
      if (save.research[r.id] || researchLocked(save, r)) continue;
      const score = r.cost / (r.kind === 'dice' ? 0.15 : 0.6);
      if (!best || score < best.score) best = { id: r.id, kind: 'res', score, cost: r.cost };
    }
    if (!best || best.cost > save.coins) break;
    if (best.kind === 'up') buyUpgrade(save, best.id);
    else if (canResearch(save, best.id)) buyResearch(save, best.id);
    else break;
    bought.push(best.id);
  }
  return bought;
}

const save = newSave();
let minutes = 0;
const firsts: Record<string, string> = {};
for (let run = 1; run <= MAX_RUNS; run++) {
  save.selectedThreat = save.maxThreatCleared + 1;
  const g = new Game(makeRunConfig(save, seed0 * 100000 + run));
  const r = playRun(g, prof, seed0 * 1000 + run);
  minutes += r.time / 60 + 0.5; // + menu time
  const rew = applyRunResult(save, g, r.time);
  const bought = spend(save);
  const key = (k: string) => {
    if (!firsts[k]) firsts[k] = `run ${run} (${minutes.toFixed(0)}min)`;
  };
  if (r.wave >= 10) key('reach w10');
  if (r.wave > 10 || r.cleared) key('beat boss10');
  if (r.wave >= 20) key('reach w20');
  if (r.wave > 20 || r.cleared) key('beat boss20');
  if (r.cleared) key(`clear threat${rew.threat}`);
  if (!quiet)
    console.log(
      `run ${String(run).padStart(3)} t=${minutes.toFixed(0).padStart(4)}m thr=${rew.threat} wave=${String(r.cleared ? 'CLR' : r.wave).padStart(3)} ` +
        `len=${(r.time / 60).toFixed(1)}m +${rew.total} coins, bought ${bought.length} (atk${save.upgrades.m_atk ?? 0} hp${save.upgrades.m_hp ?? 0})`,
    );
  if (save.maxThreatCleared >= Number(process.env.STOP_THREAT ?? 10)) break;
}
console.log('milestones:', firsts);
console.log('research owned:', Object.keys(save.research).length, '/', researchList().length);
console.log('upgrades:', JSON.stringify(save.upgrades));
console.log('next costs:', META_UPGRADES.map((m) => `${m.id}:${upgradeCost(save, m.id)}`).join(' '));
