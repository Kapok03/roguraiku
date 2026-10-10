/**
 * Endless-mode probe: how far bots get and how the enemy HP curve compares with player power.
 *   npx tsx tools/endless.ts [runs]
 */
import { Game } from '../src/core/game';
import { makeRunConfig } from '../src/core/progress';
import { waveHpMul, threatHp, dmgScale, waveEnemyCount } from '../src/core/enemies';
import { WAVE } from '../src/config/enemies';
if (process.env.DECAY) WAVE.softDecay = Number(process.env.DECAY);
import { ENDLESS_THREAT } from '../src/core/progress';
import { PROFILES, playRun } from './bot';
import { snapshot } from './balance';
import { debugMaxAllUpgrades, debugResearchAll } from '../src/core/progress';

const RUNS = Number(process.argv[2] ?? 6);
const T = ENDLESS_THREAT;
console.log('wave  hp×(vs W1)   step   dmg×  count');
let prev = 0;
for (const w of [1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]) {
  const hp = waveHpMul(T, w);
  console.log(`${String(w).padStart(4)}  ${hp.toExponential(2).padStart(10)}  ${prev ? (hp / prev).toFixed(1).padStart(6) : '     -'}  ${dmgScale(w).toFixed(1).padStart(4)}  ${waveEnemyCount(w)}`);
  prev = hp;
}
for (const L of (process.env.LEVELS ?? '30,60,999').split(',').map(Number)) {
  for (const pn of (process.env.PROFILES ?? 'normal,expert').split(',')) {
    const waves: number[] = [];
    const lv: number[] = [];
    for (let i = 0; i < RUNS; i++) {
      const s = snapshot(Math.min(L, 60));
      if (L >= 999) {
        s.debug = true;
        debugMaxAllUpgrades(s);
        debugResearchAll(s);
        s.debug = false;
      }
      s.maxThreatCleared = 20;
      s.endless = !process.env.CAMPAIGN;
      s.selectedThreat = T;
      const cfg = makeRunConfig(s, 500 + i);
      if (process.env.THREAT) cfg.threat = Number(process.env.THREAT);
      const g = new Game(cfg);
      const r = playRun(g, PROFILES[pn], i + 1, 60 * Number(process.env.MINUTES ?? 120));
      if (process.env.VERBOSE) console.log(`  run${i}: W${r.wave} lv${r.level} ${(r.time / 60).toFixed(0)}min`);
      waves.push(r.wave);
      lv.push(r.level);
    }
    waves.sort((a, b) => a - b);
    console.log(`meta${L} ${pn}: waves ${waves.join(',')}  (median ${waves[Math.floor(waves.length / 2)]}) lvl~${(lv.reduce((a, b) => a + b, 0) / lv.length).toFixed(0)}  threatHp ${threatHp(T)}`);
  }
}
