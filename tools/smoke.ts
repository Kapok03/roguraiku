/**
 * Fast sanity checks for the simulation: npx tsx tools/smoke.ts
 * - every card description renders for all levels
 * - runs with every dice type / several threats finish without NaN or exceptions
 * - the same seed reproduces the same result (determinism)
 */
import { CARDS } from '../src/core/cards';
import { Game } from '../src/core/game';
import { DICE_TYPES, researchList } from '../src/core/meta';
import { makeRunConfig } from '../src/core/progress';
import { PROFILES, playRun } from './bot';
import { snapshot } from './balance';

let fail = 0;
const check = (ok: boolean, msg: string) => {
  if (!ok) {
    fail++;
    console.error('FAIL', msg);
  }
};

for (const c of CARDS) for (let lv = 1; lv <= Math.min(c.maxLv, 5); lv++) check(typeof c.desc(lv) === 'string' && !c.desc(lv).includes('NaN'), `desc ${c.id} lv${lv}`);
check(new Set(researchList().map((r) => r.id)).size === researchList().length, 'research ids unique');

for (const dice of DICE_TYPES) {
  for (const threat of [0, 2]) {
    const save = snapshot(threat ? 30 : 10);
    save.selectedDice = dice.id;
    save.research[dice.id] = true;
    save.maxThreatCleared = threat - 1;
    save.selectedThreat = threat;
    const g = new Game(makeRunConfig(save, 42));
    const r = playRun(g, PROFILES.normal, 3);
    check(Number.isFinite(r.gold) && r.gold >= 0, `${dice.id} t${threat} gold ${r.gold}`);
    check(Number.isFinite(g.wallHp), `${dice.id} t${threat} wallHp`);
    check(r.wave >= 1 && r.wave <= 30, `${dice.id} t${threat} wave ${r.wave}`);
    console.log(`${dice.id.padEnd(8)} threat${threat} → ${r.cleared ? 'CLEAR' : 'wave ' + r.wave} lvl${r.level} ${(r.time / 60).toFixed(1)}min`);
  }
}

const a = playRun(new Game(makeRunConfig(snapshot(8), 7)), PROFILES.normal, 7);
const b = playRun(new Game(makeRunConfig(snapshot(8), 7)), PROFILES.normal, 7);
check(a.wave === b.wave && Math.abs(a.gold - b.gold) < 1e-6 && a.kills === b.kills, 'determinism');

console.log(fail ? `${fail} checks failed` : 'all smoke checks passed');
process.exit(fail ? 1 : 0);
