/** Compare dice types (characters): npx tsx tools/dice.ts [metaLevel] [runs] */
import { Game } from '../src/core/game';
import { DICE_TYPES } from '../src/core/meta';
import { makeRunConfig } from '../src/core/progress';
import { PROFILES, playRun } from './bot';
import { snapshot } from './balance';

const L = Number(process.argv[2] ?? 14);
const N = Number(process.argv[3] ?? 40);
for (const d of DICE_TYPES) {
  const save = snapshot(L);
  save.selectedDice = d.id;
  save.research[d.id] = true;
  let sum = 0;
  let clear = 0;
  let gold = 0;
  for (let i = 0; i < N; i++) {
    const r = playRun(new Game(makeRunConfig(save, 3000 + i)), PROFILES.normal, i + 1);
    sum += r.cleared ? 31 : r.wave;
    if (r.cleared) clear++;
    gold += r.gold;
  }
  console.log(`${d.name.padEnd(8)} mean wave ${(sum / N).toFixed(1)}  clear ${((clear / N) * 100).toFixed(0)}%  gold ${(gold / N).toFixed(0)}`);
}
