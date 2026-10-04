/**
 * Card / build balance experiments.
 *   npx tsx tools/cards.ts [metaLevel] [runs]
 * A) smart vs random picks (do decisions matter?)
 * B) each skill forced as top priority (is any skill dominant / useless?)
 * C) archetype builds
 */
import { Game } from '../src/core/game';
import { makeRunConfig } from '../src/core/progress';
import { PROFILES, playRun, type BotProfile, type RunResult } from './bot';
import { snapshot } from './balance';

const L = Number(process.argv[2] ?? 12);
const N = Number(process.argv[3] ?? 40);
const save = snapshot(L);

function run(p: BotProfile): RunResult[] {
  const out: RunResult[] = [];
  for (let i = 0; i < N; i++) out.push(playRun(new Game(makeRunConfig(save, 5000 + i)), p, i + 1));
  return out;
}

function score(res: RunResult[]) {
  const waves = res.map((r) => (r.cleared ? 31 : r.wave)).sort((a, b) => a - b);
  const mean = waves.reduce((a, b) => a + b, 0) / waves.length;
  return { mean, p50: waves[Math.floor(waves.length / 2)], clear: res.filter((r) => r.cleared).length / res.length };
}

function line(label: string, res: RunResult[]) {
  const s = score(res);
  console.log(`${label.padEnd(34)} mean=${s.mean.toFixed(1).padStart(5)} p50=${String(s.p50).padStart(2)} clear=${(s.clear * 100).toFixed(0).padStart(3)}%`);
}

const normal = PROFILES.normal;
console.log(`== meta level ${L}, ${N} runs each ==`);
console.log('-- A: decision impact');
line('smart picks', run(normal));
line('random picks', run({ ...normal, cardPolicy: 'random' }));

console.log('-- B: forced skill priority');
const skills = ['lightning', 'frost', 'thorns', 'explosion', 'fire', 'split', 'poison', 'bounce', 'turret', 'gravity'];
for (const s of skills) line(`force ${s}`, run({ ...normal, forced: [s] }));
line('no skills at all', run({ ...normal, avoid: skills.concat(['combo']) }));

console.log('-- C: archetypes');
const arche: Record<string, string[]> = {
  'dice combo (multi/loaded/combo)': ['multi', 'combo', 'loaded', 'evo_jackpot'],
  'storm (lightning/reload)': ['lightning', 'reload', 'evo_thunder', 'frost'],
  'bowling (size/pierce/split)': ['split', 'size', 'pierce', 'evo_mitosis', 'multi'],
  'fortress (thorns/wall/moat)': ['thorns', 'wall', 'moat', 'regen', 'frost', 'evo_zero'],
  'inferno (fire/explosion/gravity)': ['explosion', 'fire', 'gravity', 'evo_meteor', 'size'],
  'gambler (six/snake/glass)': ['six', 'snake', 'glass', 'power'],
  'pure stats (power/reload)': ['power', 'reload', 'multi'],
};
for (const [k, f] of Object.entries(arche)) line(k, run({ ...normal, forced: f }));
