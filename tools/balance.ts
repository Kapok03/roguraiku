/**
 * Balance probe: plays many runs at several meta-progression snapshots and bot skill levels.
 *   npx tsx tools/balance.ts [runs]
 */
import { Game } from '../src/core/game';
import { newSave, researchList, type SaveData } from '../src/core/meta';
import { makeRunConfig } from '../src/core/progress';
import { PROFILES, playRun, type BotProfile, type RunResult } from './bot';

const RUNS = Number(process.argv[2] ?? 30);

function snapshot(level: number): SaveData {
  const s = newSave();
  // a rough "player at progression level N" snapshot
  const lv = (k: number) => Math.round(level * k);
  s.upgrades = {
    // atk/hp/gold levels are scaled so "level N" means the same power as before the +5% rework
    m_atk: lv(2.4), m_hp: lv(2.5), m_reload: lv(0.5), m_regen: lv(0.35), m_gold: lv(1.2), m_xp: lv(0.3),
    m_armor: lv(0.25), m_crit: lv(0.3), m_size: lv(0.2), m_luck: lv(0.2),
    m_stock: Math.min(3, Math.floor(level / 8)), m_reroll: Math.min(5, Math.floor(level / 5)),
    m_auto: level >= 4 ? 1 : 0, m_choice: level >= 12 ? 1 : 0, m_banish: Math.min(3, Math.floor(level / 10)),
    m_slot: Math.min(2, Math.floor(level / 16)), m_start: Math.min(3, Math.floor(level / 10)),
  };
  s.bestWave = Math.min(30, level * 1.3);
  for (const r of researchList()) if ((r.reqWave ?? 0) <= s.bestWave) s.research[r.id] = true;
  return s;
}

export function summarize(label: string, res: RunResult[]) {
  const waves = res.map((r) => (r.cleared ? 31 : r.wave)).sort((a, b) => a - b);
  const q = (p: number) => waves[Math.min(waves.length - 1, Math.floor(p * waves.length))];
  const avg = (f: (r: RunResult) => number) => res.reduce((a, r) => a + f(r), 0) / res.length;
  const clear = res.filter((r) => r.cleared).length / res.length;
  console.log(
    `${label.padEnd(26)} wave p10=${q(0.1)} p50=${q(0.5)} p90=${q(0.9)} clear=${(clear * 100).toFixed(0)}% ` +
      `time=${(avg((r) => r.time) / 60).toFixed(1)}m gold=${avg((r) => r.gold).toFixed(0)} lvl=${avg((r) => r.level).toFixed(1)}`,
  );
}

function batch(save: SaveData, p: BotProfile, n: number): RunResult[] {
  const out: RunResult[] = [];
  for (let i = 0; i < n; i++) {
    const g = new Game(makeRunConfig(save, 1000 + i));
    out.push(playRun(g, p, i + 1));
  }
  return out;
}

if (process.argv[1]?.includes('balance')) {
  const levels = (process.env.LEVELS ?? '0,4,8,12,16,20,25,30').split(',').map(Number);
  const profs = (process.env.PROFILES ?? 'casual,normal,expert').split(',');
  for (const L of levels) {
    for (const pn of profs) {
      summarize(`meta${L} ${pn}`, batch(snapshot(L), PROFILES[pn], RUNS));
    }
  }
}

export { snapshot, batch };
