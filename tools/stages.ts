/**
 * Stage difficulty check: for each threat level, compare the stage content (themed enemies + stage bosses)
 * against the same threat played with the classic grassland roster.
 *   npx tsx tools/stages.ts [runs]
 */
import { Game } from '../src/core/game';
import { THEMES } from '../src/core/themes';
import { makeRunConfig } from '../src/core/progress';
import { PROFILES, playRun, type RunResult } from './bot';
import { snapshot } from './balance';

const N = Number(process.argv[2] ?? 30);
// meta level that clears the previous threat about half the time (from the progression sims)
const LEVEL_FOR_THREAT = (process.env.LEVEL ? Array(11).fill(Number(process.env.LEVEL)) : [12, 22, 28, 34, 40, 46, 52, 58, 64, 70, 76]) as number[];

function stats(res: RunResult[]) {
  const waves = res.map((r) => (r.cleared ? 31 : r.wave));
  const mean = waves.reduce((a, b) => a + b, 0) / waves.length;
  const clear = res.filter((r) => r.cleared).length / res.length;
  const at = (w: number) => res.filter((r) => !r.cleared && r.wave === w).length / res.length;
  return { mean, clear, boss10: at(10), boss20: at(20), boss30: at(30), time: res.reduce((a, r) => a + r.time, 0) / res.length / 60 };
}
const pct = (v: number) => `${Math.round(v * 100)}%`.padStart(4);

console.log('threat stage        content   meanW clear  dieW10 dieW20 dieW30  time');
const only = process.env.THREATS?.split(',').map(Number);
for (let t = 0; t < THEMES.length; t++) {
  if (only && !only.includes(t)) continue;
  const save = snapshot(LEVEL_FOR_THREAT[t]);
  save.maxThreatCleared = t - 1;
  save.selectedThreat = t;
  for (const mode of t === 0 ? ['stage'] : ['classic', 'stage']) {
    const res: RunResult[] = [];
    for (let i = 0; i < N; i++) {
      const cfg = makeRunConfig(save, 4000 + i);
      if (mode === 'classic') cfg.themeOverride = 0;
      res.push(playRun(new Game(cfg), PROFILES.normal, i + 1));
    }
    const s = stats(res);
    console.log(
      `${String(t).padStart(5)}  ${THEMES[t].name.padEnd(8)} ${mode.padEnd(8)} ${s.mean.toFixed(1).padStart(5)} ${pct(s.clear)}  ${pct(s.boss10)}   ${pct(s.boss20)}   ${pct(s.boss30)}  ${s.time.toFixed(1)}m`,
    );
  }
}
