/** Trace one run wave by wave: npx tsx tools/trace.ts <metaLevel> <profile> <seed> */
import { Game } from '../src/core/game';
import { makeRunConfig } from '../src/core/progress';
import { Bot, PROFILES } from './bot';
import { snapshot } from './balance';

const L = Number(process.argv[2] ?? 0);
const prof = PROFILES[process.argv[3] ?? 'normal'];
const seed = Number(process.argv[4] ?? 1);
const g = new Game(makeRunConfig(snapshot(L), 1000 + seed));
const bot = new Bot(g, prof, seed);
let lastWave = 0;
let waveStart = 0;
let minHp = Infinity;
const picks: string[] = [];
console.log(`atk=${g.stats.atk.toFixed(2)} hp=${g.stats.wallMaxHp} reload=${g.stats.reloadTime.toFixed(2)}`);
while ((g.phase === 'playing' || g.phase === 'choice') && g.time < 3600) {
  if (g.phase === 'choice' && g.offer) {
    const before = { ...g.owned };
    bot.tick();
    const got = Object.keys(g.owned).find((k) => (g.owned[k] ?? 0) !== (before[k] ?? 0));
    picks.push(got ?? '(util)');
    continue;
  }
  bot.tick();
  g.step(1 / 30);
  for (const e of g.drainEvents()) {
    if (e.t === 'wave') {
      if (lastWave) {
        console.log(
          `w${String(lastWave).padStart(2)} ${(g.time - waveStart).toFixed(1).padStart(5)}s minHp=${(minHp / g.stats.wallMaxHp * 100).toFixed(0).padStart(3)}% ` +
            `lvl=${g.level} gold=${g.gold.toFixed(0)} atk=${g.stats.atk.toFixed(1)} picks=[${picks.join(',')}]`,
        );
      }
      picks.length = 0;
      lastWave = e.wave;
      waveStart = g.time;
      minHp = Infinity;
    }
  }
  minHp = Math.min(minHp, g.wallHp);
}
console.log(`END phase=${g.phase} wave=${g.wave} t=${(g.time / 60).toFixed(1)}m kills=${g.kills} gold=${g.gold.toFixed(0)}`);
console.log('owned', g.owned);
const tot = Object.values(g.dmgBySource).reduce((a, b) => a + (b ?? 0), 0);
console.log(
  'dmg%',
  Object.entries(g.dmgBySource)
    .map(([k, v]) => `${k}:${((v! / tot) * 100).toFixed(0)}`)
    .join(' '),
);
const alive = g.enemies.map((e) => `${e.kind}(${e.hp.toFixed(0)}/${e.maxHp.toFixed(0)} z${e.z.toFixed(0)})`);
console.log('alive at end:', alive.slice(0, 12).join(' '));
