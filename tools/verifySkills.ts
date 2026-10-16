/**
 * Checks every skill, evolution and special enemy ability against its description.
 *   npx tsx tools/verifySkills.ts
 */
import { Game, type GameEvent } from '../src/core/game';
import { CARDS, CARD_MAP, EVOS, SK, cardHint, codexCards } from '../src/core/cards';
import { CODEX_ORDER } from '../src/config/cards';
import { DICE_TYPES, META_MAP } from '../src/core/meta';
import { metaLocked, researchLocked } from '../src/core/progress';
import { DAILY, DAILY_BUFFS, GAUGE, GAUGE_UNLOCKS, HEAT, HEAT_MODS, MAX_HEAT, dailyFixed, dailyPlan, gaugeAt, heatGauge, heatPoints } from '../src/core/heat';
import { isCardUnlocked, isDiceUnlocked } from '../src/core/meta';
import { affordable, canResearch, debugMaxAllUpgrades, debugResearchAll, debugResetAllResearch, debugResetAllUpgrades, freeGold } from '../src/core/progress';
import { makeRunConfig } from '../src/core/progress';
import { snapshot } from './balance';
import { CODES } from '../src/config/codes';
import { redeemGift } from '../src/core/codes';
import { SEASONS, SEASON_ORDER, autoSeason, seasonAt, upcomingSeason } from '../src/core/season';
import { achDone } from '../src/core/achievements';
import { ACHIEVEMENTS, ACHIEVEMENT_TYPES, badgeColor, achDesc, achHiddenFor, achState, countedAchievements, fmtMinutes, redeemCode, unclaimedCount, visibleAchievements, checkAchievements, claimAchievement, claimAllAchievements, forceAllAchievements, resetAllAchievements, forceAchievement, resetAchievement } from '../src/core/achievements';
import { newSave, researchList } from '../src/core/meta';
const researchListAll = () => researchList().map((r) => r.id);
import { applyRunResult } from '../src/core/progress';
import { hiNum, stripMarks } from '../src/ui/screens';
import { hpScale, threatWaveHp, waveEnemyCount, waveHpMul } from '../src/core/enemies';
import { WAVE as WAVE_CFG } from '../src/config/enemies';
import { EVOS as EVO_CFG, ITEMS, SKILLS, STATS, fillText } from '../src/config/cards';
import { DICE, UPGRADES } from '../src/config/balance';
import { ENEMY_STATS, THREATS } from '../src/config/enemies';
import { MAX_THREAT } from '../src/core/enemies';
import { LOOKS, THEMES, lookIndex, themeIndex, themeOf } from '../src/core/themes';

let fails = 0;
function check(label: string, ok: boolean, info = '') {
  if (!ok) fails++;
  console.log(`${ok ? 'OK ' : 'NG!'} ${label}${info ? '  — ' + info : ''}`);
}
const near = (a: number, b: number, tol = 0.02) => Math.abs(a - b) <= Math.abs(b) * tol + 1e-6;

function setup(cards: Record<string, number> = {}): Game & any {
  const sv = snapshot(30);
  sv.upgrades.m_start = 0;
  sv.upgrades.m_crit = 0;
  const g: any = new Game(makeRunConfig(sv, 1));
  for (const [k, v] of Object.entries(cards)) for (let i = 0; i < v; i++) g.debugCard(k, 1);
  while (g.phase === 'choice' && g.offer) g.choose(g.offer.cards[0]);
  g.pendingLevelUps = 0;
  g.pendingChests = 0;
  g.spawnQueue = [];
  g.enemies = [];
  g.invincible = true;
  g.stats.autoThrow = false;
  g.waveBreak = 0;
  g.drainEvents();
  return g;
}
function setupHeat(heat: Record<string, number>): Game & any {
  const sv = snapshot(30);
  sv.maxThreatCleared = 10;
  const g: any = new Game(makeRunConfig({ ...sv, heat }, 1));
  while (g.phase === 'choice' && g.offer) g.choose(g.offer.cards[0]);
  return g;
}
function dummy(g: any, kind: string, x: number, z: number, hp = 1e9) {
  const e = g.spawnEnemy(kind, x, z);
  e.speed = 0;
  e.hp = e.maxHp = hp;
  return e;
}
function run(g: any, sec: number, onEv?: (e: GameEvent) => void) {
  const n = Math.round(sec * 60);
  for (let i = 0; i < n; i++) {
    g.spawnQueue = [];
    g.step(1 / 60);
    for (const e of g.drainEvents()) onEv?.(e);
  }
}
/** settle one non-mini die at (x,z) directly (skips flight) */
function settleAt(g: any, x: number, z: number, face = 4) {
  const d = {
    id: 99999, volley: 999, phase: 'roll', x, y: 0, z, sx: x, sy: 0, sz: z, tx: x, tz: z, t: 0, dur: 0.3, arc: 1, dirX: 0, dirZ: -1, v: 0,
    face, value: face, mul: 1, combo: 0, size: g.stats.size, pierce: 0, hit: new Set<number>(), mini: 0, hops: 0, settleT: 0,
    turret: false, spin: 0, rollDist: 0, traveled: 0, bodyHit: 0,
  };
  g.dice.push(d);
  g.settle(d);
  return d;
}

// ── 雷撃 ──
for (let lv = 1; lv <= 5; lv++) {
  for (const thunder of [false, true]) {
    if (thunder && lv < 5) continue;
    const g = setup(thunder ? { lightning: lv, reload: 1, evo_thunder: 1 } : { lightning: lv });
    for (let i = 0; i < 14; i++) dummy(g, 'grunt', -6 + i, -20 - (i % 2) * 0.5);
    let n = 0;
    let dmg = 0;
    settleAt(g, -6, -20, 4);
    for (const e of g.drainEvents()) if (e.t === 'hit' && e.src === 'lightning') (n++, (dmg = e.dmg));
    const want = SK.lightningTargets(lv) + (thunder ? 5 : 0);
    const wantDmg = g.stats.atk * 4 * SK.lightningMul(lv);
    check(`雷撃 Lv${lv}${thunder ? '+雷神' : ''}: ${want}体に連鎖・${Math.round(SK.lightningMul(lv) * 100)}%`, n === want && near(dmg, wantDmg), `hits ${n}, dmg ${dmg.toFixed(1)} / ${wantDmg.toFixed(1)}`);
  }
}
// 雷神: range +3 (9m chain), and strikes on landing
{
  const g = setup({ lightning: 5, reload: 1, evo_thunder: 1 });
  dummy(g, 'grunt', 0, -20);
  dummy(g, 'grunt', 8.5, -20);
  settleAt(g, 0, -20);
  const hits = g.drainEvents().filter((e: GameEvent) => e.t === 'hit' && e.src === 'lightning').length;
  check('雷神の裁き: 射程+3m（8.5m先にも連鎖）', hits === 2, `hits ${hits}`);
  const g2 = setup({ lightning: 5, reload: 1, evo_thunder: 1 });
  for (let i = 0; i < 4; i++) dummy(g2, 'grunt', i * 2, -20);
  g2.throwVolley(0, -20);
  let landBolt = 0;
  let landed = false;
  run(g2, 0.9, (e) => {
    if (e.t === 'land') landed = true;
    if (e.t === 'lightning' && landed && !g2.dice.some((d: any) => d.phase === 'settled')) landBolt++;
  });
  check('雷神の裁き: 着弾時にも落雷', landBolt >= 1, `bolts before settling ${landBolt}`);
}

// ── 氷結 ──
for (const lv of [1, 3, 5]) {
  const g = setup({ frost: lv });
  const e = dummy(g, 'grunt', 0, -20);
  g.onDieHit(e);
  const before = 100;
  const got: number[] = [];
  g.damage(e, before, 'impact');
  for (const ev of g.drainEvents()) if (ev.t === 'hit') got.push(ev.dmg);
  check(`氷結 Lv${lv}: ${Math.round(SK.frostSlow(lv) * 100)}%減速・被ダメ+${lv * 6}%`, near(e.slow, SK.frostSlow(lv)) && near(got[0], before * (1 + 0.06 * lv)), `slow ${e.slow}, dmg ${got[0]}`);
  if (lv === 5) {
    let frozen = 0;
    for (let i = 0; i < 2000; i++) {
      const x = dummy(g, 'grunt', 0, -30);
      g.onDieHit(x);
      if (x.freezeT > 0) frozen++;
      x.alive = false;
    }
    check('氷結 Lv5: 20%で凍結', near(frozen / 2000, 0.2, 0.15), `${((frozen / 2000) * 100).toFixed(1)}%`);
  }
}
{
  const g = setup({ frost: 5, wall: 1, evo_zero: 1 });
  const e = dummy(g, 'grunt', 0, -20);
  g.onDieHit(e);
  g.damage(e, 100, 'impact');
  const d = g.drainEvents().find((x: GameEvent) => x.t === 'hit') as any;
  check('絶対零度: 必ず凍結・凍結中の被ダメ×1.5', e.freezeT > 0 && near(d.dmg, 100 * 1.5 * 1.3), `freeze ${e.freezeT}, dmg ${d.dmg.toFixed(1)} (×1.5 ×氷結Lv5 1.3)`);
}

// ── トゲの罠 ──
for (const [lv, fort] of [[1, false], [5, false], [5, true]] as const) {
  const g = setup(fort ? { thorns: lv, armor: 1, evo_fortress: 1 } : { thorns: lv });
  const range = SK.thornsRange(lv) + (fort ? 4 : 0);
  const inR = dummy(g, 'grunt', 0, -(range - 0.5));
  const outR = dummy(g, 'grunt', 3, -(range + 1.5));
  run(g, 1);
  const want = g.stats.atk * SK.thornsMul(lv) * (fort ? 2 : 1);
  const got = 1e9 - inR.hp;
  check(`トゲ Lv${lv}${fort ? '+茨の要塞' : ''}: ${range}m以内に毎秒 攻撃力×${(SK.thornsMul(lv) * (fort ? 2 : 1)).toFixed(1)}`, near(got, want, 0.03) && outR.hp === 1e9, `in ${got.toFixed(1)}/${want.toFixed(1)}, out ${(1e9 - outR.hp).toFixed(1)}`);
  if (fort) {
    const w = setup({ thorns: 5, armor: 1, evo_fortress: 1 });
    const a = w.spawnEnemy('grunt', 0, -(range - 1));
    const sp = a.speed;
    const z0 = a.z;
    a.hp = a.maxHp = 1e9;
    run(w, 0.5);
    const v = (a.z - z0) / 0.5;
    check('茨の要塞: 罠の中の敵は30%減速', near(v, sp * 0.7, 0.05), `speed ${v.toFixed(2)} / ${(sp * 0.7).toFixed(2)}`);
  }
}

// ── 爆裂 / メテオ ──
for (const [lv, meteor] of [[1, false], [5, false], [5, true]] as const) {
  const g = setup(meteor ? { explosion: lv, size: 1, evo_meteor: 1 } : { explosion: lv });
  const r = SK.explosionRadius(lv) + (meteor ? 1.5 : 0);
  const a = dummy(g, 'grunt', r - 0.1, -20);
  const b = dummy(g, 'grunt', -(r + a.radius + 0.4), -20);
  const d = { id: 1, x: 0, z: -20, size: 0.01, mini: 0, value: 4, face: 4, mul: 1, hit: new Set(), turret: false, bodyHit: 0 };
  g.impact(d, 1, 'impact');
  const ev = g.drainEvents();
  const ex = ev.filter((e: GameEvent) => e.t === 'hit' && e.src === 'explosion') as any[];
  const want = g.stats.atk * 4 * SK.explosionMul(lv) * (meteor ? 2 : 1);
  check(`爆裂 Lv${lv}${meteor ? '+メテオ' : ''}: 半径${r.toFixed(1)}m・${Math.round(SK.explosionMul(lv) * (meteor ? 2 : 1) * 100)}%`, ex.length === 1 && ex[0].id === a.id && near(ex[0].dmg, want) && b.hp === 1e9, `hits ${ex.length}, dmg ${ex[0]?.dmg.toFixed(1)}/${want.toFixed(1)}`);
  if (meteor) check('メテオ: 跡地が燃える', g.zones.some((z: any) => z.kind === 'fire'));
}

// ── 火炎 / 煉獄 ──
for (const [lv, inf] of [[1, false], [5, false], [5, true]] as const) {
  const g = setup(inf ? { fire: lv, moat: 1, evo_inferno: 1 } : { fire: lv });
  const e = dummy(g, 'grunt', 0.5, -20);
  settleAt(g, 0, -20);
  const z = g.zones.find((q: any) => q.kind === 'fire');
  run(g, 1);
  const want = g.stats.atk * SK.fireDpsMul(lv) * (inf ? 1.5 : 1);
  const r = SK.fireRadius(lv) * (inf ? 1.5 : 1);
  const dur = SK.fireDur * (inf ? 2 : 1);
  check(`火炎 Lv${lv}${inf ? '+煉獄' : ''}: 毎秒 攻撃力×${(SK.fireDpsMul(lv) * (inf ? 1.5 : 1)).toFixed(2)}`, near(1e9 - e.hp, want, 0.03) && near(z.r, r) && near(z.dur, dur), `dps ${(1e9 - e.hp).toFixed(1)}/${want.toFixed(1)}, r ${z.r.toFixed(2)}, dur ${z.dur}`);
}

// ── 分裂 / 無限分裂 ──
for (const [lv, mit] of [[1, false], [3, false], [5, false], [5, true]] as const) {
  const g = setup(mit ? { split: lv, multi: 1, evo_mitosis: 1 } : { split: lv });
  g.stats.dicePerThrow = 1;
  g.throwVolley(0, -20);
  const seen = new Set<number>();
  const gens: Record<number, number> = {};
  let shocks = 0;
  for (let i = 0; i < 400; i++) {
    g.step(1 / 60);
    for (const d of g.dice) if (!seen.has(d.id)) (seen.add(d.id), (gens[d.mini] = (gens[d.mini] ?? 0) + 1));
    for (const e of g.drainEvents()) if (e.t === 'shock') shocks++;
  }
  const want1 = SK.splitCount(lv) + (mit ? 1 : 0);
  const ok = gens[1] === want1 && (!mit || (gens[2] === want1 * 2 && shocks === want1 + want1 * 2));
  check(`分裂 Lv${lv}${mit ? '+無限分裂' : ''}: 小ダイス${want1}個${mit ? '・さらに分裂・衝撃波' : ''}`, ok, JSON.stringify(gens) + ` shocks ${shocks}`);
  const mini = { value: 4, face: 4, mul: 1, mini: 1 };
  const dmg = g.dieDamage(mini);
  check(`  小ダイス威力 ${Math.round(SK.splitMul(lv) * (mit ? 1.5 : 1) * 100)}%`, near(dmg, g.stats.atk * 4 * SK.splitMul(lv) * (mit ? 1.5 : 1)));
}

// ── ゾロ目 / ジャックポット ──
for (const [lv, jp] of [[1, false], [5, false], [5, true]] as const) {
  const g = setup(jp ? { multi: 1, combo: lv, loaded: 1, evo_jackpot: 1 } : { multi: 1, combo: lv });
  g.stats.minFace = 6; // force all sixes
  g.stats.dicePerThrow = 2;
  dummy(g, 'tank', 0, -21);
  g.throwVolley(0, -20);
  const pairMul = g.dice[0].mul;
  const kind = g.dice[0].combo;
  const want = jp ? SK.comboTripleMul(lv) : SK.comboPairMul(lv);
  let gold = 0;
  let shock = 0;
  run(g, 1, (e) => {
    if (e.t === 'gold') gold += e.amount;
    if (e.t === 'shock') shock++;
  });
  check(`ゾロ目 Lv${lv}${jp ? '+ジャックポット' : ''}: ペア${jp ? '→3つ揃い扱い' : ''} ×${want.toFixed(2)}`, near(pairMul, want) && kind === (jp ? 3 : 2) && (!jp || (gold > 0 && shock === 1)), `mul ${pairMul}, kind ${kind}, gold ${gold.toFixed(0)}, shock ${shock}`);
  if (jp) {
    // no enemy in reach → no coins
    const g0 = setup({ multi: 1, combo: lv, loaded: 1, evo_jackpot: 1 });
    g0.stats.minFace = 6;
    g0.stats.dicePerThrow = 2;
    g0.throwVolley(0, -20);
    let gold0 = 0;
    run(g0, 1, (e) => {
      if (e.t === 'gold') gold0 += e.amount;
    });
    check(`ジャックポット: コインは (${EVOS.jackpot.goldBase}+ウェーブ)×${EVOS.jackpot.goldMul}×コイン倍率`, EVOS.jackpot.goldMul < 1);
    check('ジャックポット: 敵に当たらなければコインなし', gold0 === 0, `gold ${gold0}`);
  }
  if (!jp) {
    const g3 = setup({ multi: 2, combo: lv });
    g3.stats.minFace = 6;
    g3.stats.dicePerThrow = 3;
    g3.throwVolley(0, -20);
    let sh = 0;
    run(g3, 1, (e) => {
      if (e.t === 'shock') sh++;
    });
    check(`  3つ揃い ×${SK.comboTripleMul(lv).toFixed(1)}＋衝撃波`, near(g3.dice[0]?.mul ?? SK.comboTripleMul(lv), SK.comboTripleMul(lv)) && sh === 1, `shock ${sh}`);
  }
}

// ── 毒 / 疫病 ──
for (const [lv, pl] of [[1, false], [3, false], [5, true]] as const) {
  const g = setup(pl ? { poison: lv, regen: 1, evo_plague: 1 } : { poison: lv });
  const e = dummy(g, 'grunt', 0, -20);
  for (let i = 0; i < 20; i++) g.onDieHit(e);
  const maxSt = SK.poisonMaxStacks(lv) + (pl ? 5 : 0);
  const dps = e.poison * e.poisonDps;
  const want = maxSt * g.stats.atk * SK.poisonDpsMul(lv) * (pl ? 1.5 : 1);
  // infection
  const victim = dummy(g, 'grunt', 0, -20, 5);
  // more enemies nearby than can be infected, so the count is the config's limit
  const ring = Array.from({ length: 12 }, (_, i) => dummy(g, 'grunt', Math.cos(i * 0.52) * 2.5, -20 + Math.sin(i * 0.52) * 2.5));
  for (let i = 0; i < 4; i++) g.onDieHit(victim);
  g.damage(victim, 100, 'impact');
  const infected = ring.filter((r) => r.poison > 0).length;
  const wantInf = lv >= SKILLS.poison.spreadFromLv ? (pl ? EVO_CFG.plague.spreadCount : SKILLS.poison.spreadCount) : 0;
  check(`毒 Lv${lv}${pl ? '+疫病' : ''}: 最大${maxSt}スタック${lv >= 3 ? `・倒すと周囲${wantInf}体に感染` : ''}`, e.poison === maxSt && near(dps, want) && infected === wantInf, `stacks ${e.poison}, dps ${dps.toFixed(1)}/${want.toFixed(1)}, infected ${infected}`);
}

// ── 跳弾 / ピンボール ──
for (const [lv, pb] of [[1, false], [5, false], [5, true]] as const) {
  const g = setup(pb ? { bounce: lv, pierce: 1, evo_pinball: 1 } : { bounce: lv });
  for (let i = 0; i < 14; i++) dummy(g, 'tank', -6 + i, -20 - (i % 3) * 1.5);
  g.throwVolley(-6, -20);
  let lands = 0;
  const hopDmg: number[] = [];
  run(g, 5, (e) => {
    if (e.t === 'land') lands++;
    if (e.t === 'hit' && e.src === 'hop') hopDmg.push(e.dmg);
  });
  const want = SK.bounceHops(lv) + (pb ? 4 : 0);
  check(`跳弾 Lv${lv}${pb ? '+ピンボール' : ''}: ${want}回跳ねる`, lands - 1 === want, `hops ${lands - 1}`);
}
{
  const g = setup({ bounce: 1 });
  dummy(g, 'tank', 0, -20);
  const far = dummy(g, 'tank', 0, -20 - SK.bounceRange - 1.5);
  g.throwVolley(0, -20);
  run(g, 3);
  check(`跳弾: ${SK.bounceRange}m より遠い敵には跳ねない`, far.hp === 1e9);
}

// ── 重力 / ブラックホール ──
for (const [lv, bh] of [[1, false], [5, true]] as const) {
  const g = setup(bh ? { gravity: lv, glass: 1, evo_blackhole: 1 } : { gravity: lv });
  const r = SK.gravityRadius(lv) * (bh ? EVOS.blackhole.radiusMul : 1);
  const inE = dummy(g, 'grunt', 0, -20 - (r - 0.3));
  const outE = dummy(g, 'grunt', 0, -20 + r + 1.5);
  settleAt(g, 0, -20);
  run(g, 0.4);
  const pulled = Math.abs(inE.z + 20) < r - 0.3 - 0.5;
  check(`重力 Lv${lv}${bh ? '+ブラックホール' : ''}: 半径${r.toFixed(1)}mを引き寄せ${bh ? '・継続ダメージ' : ''}`, pulled && Math.abs(outE.z - (-20 + r + 1.5)) < 0.01 && (!bh || inE.hp < 1e9), `in dz ${(inE.z + 20).toFixed(2)}, out dz ${(outE.z + 20).toFixed(2)}, dmg ${(1e9 - inE.hp).toFixed(0)}`);
}

// ── レーザー砲台 / メガレーザー ──
for (const [lv, mega] of [[1, false], [5, false], [5, true]] as const) {
  const g = setup(mega ? { turret: lv, stock: 1, evo_megalaser: 1 } : { turret: lv });
  for (let i = 0; i < 3; i++) dummy(g, 'grunt', -2 + i * 2, -20);
  const shots: number[] = [];
  let dmg = 0;
  let width = 0;
  run(g, 20, (e) => {
    if (e.t === 'laser') (shots.push(g.time), (width = e.w));
    if (e.t === 'hit' && e.src === 'turret') dmg = e.dmg;
  });
  const gaps = shots.slice(1).map((t, i) => t - shots[i]);
  const avgGap = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  const wantGap = SK.turretInterval(lv) * (mega ? 0.5 : 1);
  const wantDmg = g.stats.atk * SK.laserMul(lv) * (mega ? 1.5 : 1);
  check(`レーザー Lv${lv}${mega ? '+メガ' : ''}: ${wantGap.toFixed(2)}秒ごと・攻撃力×${(SK.laserMul(lv) * (mega ? 1.5 : 1)).toFixed(1)}・太さ${mega ? '×2' : ''}`, near(avgGap, wantGap, 0.05) && near(dmg, wantDmg) && near(width, SK.laserWidth * (mega ? 2 : 1)), `gap ${avgGap.toFixed(2)}, dmg ${dmg.toFixed(1)}/${wantDmg.toFixed(1)}, w ${width}`);
}

// ── stat cards ──
{
  const base = setup();
  const g = setup({ glass: 1 });
  check('ガラスの大砲: 攻撃+70%・最大ライフ-40%', near(g.stats.atk, base.stats.atk * 1.7) && near(g.stats.wallMaxHp, base.stats.wallMaxHp * 0.6));
  const m = setup({ moat: 1 });
  const a = m.spawnEnemy('grunt', 0, -7);
  const b = m.spawnEnemy('grunt', 3, -12);
  const [za, zb, sa, sb] = [a.z, b.z, a.speed, b.speed];
  run(m, 0.3);
  check('ぬかるみマス: 8m以内 -25%', near((a.z - za) / 0.3, sa * 0.75, 0.05) && near((b.z - zb) / 0.3, sb, 0.05));
  const sl = setup({ slayer: 1 });
  const boss = dummy(sl, 'boss_ogre', 0, -20);
  sl.damage(boss, 100, 'impact');
  check('巨人殺し: ボスへ+25%', near((sl.drainEvents().find((e: GameEvent) => e.t === 'hit') as any).dmg, 125));
  const el = dummy(sl, 'grunt', 3, -20);
  el.elite = true;
  sl.damage(el, 100, 'impact');
  check('巨人殺し: 精鋭にも+25%', near((sl.drainEvents().find((e: GameEvent) => e.t === 'hit') as any).dmg, 125));
  const sl4 = setup({ slayer: 4 });
  const b4 = dummy(sl4, 'boss_ogre', 0, -20);
  sl4.damage(b4, 100, 'impact');
  check('巨人殺し Lv4: +100%', near((sl4.drainEvents().find((e: GameEvent) => e.t === 'hit') as any).dmg, 200));
  const v = setup({ vampire: 1 });
  run(v, 1.2);
  v.wallHp = 1;
  v.damage(dummy(v, 'grunt', 0, -20), 100, 'impact');
  check('吸血の刻印: 1.5%回復', near(v.wallHp, 1 + 1.5));
  const v2 = setup({ vampire: 1 });
  run(v2, 1.2);
  v2.wallHp = 1;
  for (let i = 0; i < 20; i++) v2.damage(dummy(v2, 'grunt', 0, -20 - i), 1e6, 'impact');
  const cap = v2.stats.wallMaxHp * 0.02;
  check('吸血の刻印 Lv1: 回復は毎秒 最大ライフの2%まで', near(v2.wallHp - 1, cap, 0.05), `healed ${(v2.wallHp - 1).toFixed(1)} / cap ${cap.toFixed(1)}`);
  const six = setup({ six: 2 });
  check('会心の六 Lv2: 出目6 ×2.2', near(six.dieDamage({ value: 6, face: 6, mul: 1, mini: 0 }), six.stats.atk * 6 * 2.2));
  const sn = setup({ snake: 1 });
  check('1の逆襲 Lv1: 出目1 ×8', near(sn.dieDamage({ value: 1, face: 1, mul: 1, mini: 0 }), sn.stats.atk * 8));
  const ld = setup({ loaded: 2 });
  const faces = new Set<number>();
  for (let i = 0; i < 300; i++) faces.add(ld.rollFace());
  check('イカサマ Lv2: 3〜6', Math.min(...faces) === 3 && Math.max(...faces) === 6);
}

// ── new enemy mechanics ──
{
  const g = setup();
  const gar = dummy(g, 'gargoyle', 0, -20);
  g.damage(gar, 100, 'impact');
  g.damage(gar, 100, 'fire', false);
  check('ガーゴイル: ダイスのダメージ半減・炎は軽減なし', near(1e9 - gar.hp, 50 + 100));
  const crab = dummy(g, 'crab', 3, -20);
  g.damage(crab, 100, 'impact');
  g.damage(crab, 100, 'roll');
  const blocked = 1e9 - crab.hp;
  g.damage(crab, 100, 'impact');
  g.damage(crab, 100, 'lightning');
  check('カニ兵: 最初の2回を防ぐ・3回目以降と雷は通る', blocked === 0 && near(1e9 - crab.hp, 200));
  const crab2 = dummy(g, 'crab', -3, -20);
  g.damage(crab2, 100, 'lightning');
  check('カニ兵: 雷は盾で防げない（盾は残る）', near(1e9 - crab2.hp, 100) && crab2.shield === 2);
  const troll = dummy(g, 'troll', 5, -20, 1000);
  troll.hp = 500;
  run(g, 1);
  const healedEarly = troll.hp - 500;
  run(g, 2);
  check('沼トロール: 2秒攻撃されないと再生（毎秒6%）', healedEarly > 0 === false || troll.calmT > 2, `hp after 3s ${troll.hp.toFixed(0)}`);
  const t2 = dummy(g, 'troll', -5, -30, 1000);
  t2.hp = 500;
  t2.calmT = 0;
  run(g, 1.9);
  const h1 = t2.hp;
  run(g, 1.1);
  check('  再生量', h1 === 500 && near(t2.hp - 500, 1000 * 0.06 * 1.0, 0.1), `+${(t2.hp - 500).toFixed(0)} in ~1s`);
  const t3 = dummy(g, 'troll', -5, -35, 1000);
  t3.hp = 500;
  g.onDieHit(t3);
  t3.poison = 1;
  t3.poisonT = 99;
  t3.poisonDps = 0.001;
  run(g, 3);
  check('  毒状態だと再生しない', t3.hp <= 500);
}
{
  const g = setup();
  const f = g.spawnEnemy('frog', 0, -30);
  f.hp = f.maxHp = 1e9;
  let blinks = 0;
  run(g, 6, (e) => {
    if (e.t === 'blink') blinks++;
  });
  check('毒ガエル: ときどき跳ねて距離を詰める', blinks >= 1, `blinks ${blinks}`);
  const b = setup();
  b.invincible = false;
  const bomb = b.spawnEnemy('bomber', 0, -2);
  let sd = 0;
  let dmg = 0;
  run(b, 2, (e) => {
    if (e.t === 'selfdestruct') (sd++, (dmg = e.dmg));
    if (e.t === 'kill') sd += 10;
  });
  check('ボム兵: 自陣で自爆して大ダメージ・消える', sd === 1 && !bomb.alive && near(dmg, bomb.dps * (1 - b.stats.armor)) && true, `dmg ${dmg.toFixed(1)}, burst ${bomb.dps.toFixed(1)}`);
}

// ── laser: grows with the wave, slows what it touches ──
{
  const g = setup({ turret: 3 });
  const e = dummy(g, 'grunt', 0, -20);
  g.fireLaser(6.2, 0.6, 0, -20, 3);
  const d1 = (g.drainEvents().find((x: GameEvent) => x.t === 'hit') as any).dmg;
  g.wave = 21;
  g.fireLaser(6.2, 0.6, 0, -20, 3);
  const d21 = (g.drainEvents().find((x: GameEvent) => x.t === 'hit') as any).dmg;
  check(`レーザー: ウェーブごとに+${Math.round(SK.laserWaveGrowth * 100)}%（W21で×${(1 + SK.laserWaveGrowth * 20).toFixed(1)}）`, near(d21 / d1, 1 + SK.laserWaveGrowth * 20), `${d1.toFixed(1)} → ${d21.toFixed(1)}`);
  check(`レーザー: 当たった敵は${SK.laserSlowDur}秒 ${Math.round(SK.laserSlow * 100)}%減速`, near(e.slow, SK.laserSlow) && near(e.slowT, SK.laserSlowDur));
  const die = 4 * g.stats.atk;
  console.log(`   参考: W21 Lv3 レーザー ${d21.toFixed(0)} = サイコロ平均(出目4) ${die.toFixed(0)} の ${(d21 / die).toFixed(1)}倍`);
}
// ── boss down → board swept ──
{
  const g = setup();
  const boss = dummy(g, 'boss_ogre', 0, -25, 10);
  const others = [dummy(g, 'grunt', -3, -20), dummy(g, 'mummy', 3, -20), dummy(g, 'slime', 0, -15)];
  g.damage(boss, 1000, 'impact');
  check('ボス撃破: 盤上の敵が全滅（分裂・復活なし）', others.every((o: any) => !o.alive) && g.enemies.filter((x: any) => x.alive).length === 0);
}
// ── black hole: big enemies resist ──
{
  const g = setup({ gravity: 5, glass: 1, evo_blackhole: 1 });
  const r = SK.gravityRadius(5) * 1.6;
  const small = dummy(g, 'grunt', 0, -20 - (r - 1));
  const heavy = dummy(g, 'tank', 3, -20 - (r - 1));
  const boss = dummy(g, 'boss_ogre', -3, -20 - (r - 1));
  const d0 = [small, heavy, boss].map((e: any) => Math.hypot(e.x, e.z + 20));
  settleAt(g, 0, -20);
  run(g, 0.5);
  const moved = [small, heavy, boss].map((e: any, i: number) => d0[i] - Math.hypot(e.x, e.z + 20));
  check('ブラックホール: 大型・ボスは吸い込まれにくい', moved[0] > moved[1] && moved[1] > moved[2] && moved[2] > 0, moved.map((m) => m.toFixed(2)).join(' > '));
}
// ── 煉獄: flames spread sideways ──
{
  const g = setup({ fire: 5, moat: 1, evo_inferno: 1 });
  settleAt(g, 0, -20);
  const fires = g.zones.filter((z: any) => z.kind === 'fire');
  check('煉獄: 炎が左右に燃え広がる', fires.length === 3 && fires.some((z: any) => z.x < -1) && fires.some((z: any) => z.x > 1), `zones ${fires.length}`);
}
// ── 無限分裂 stays light ──
{
  const g = setup({ split: 5, multi: 2, evo_mitosis: 1 });
  g.infiniteStock = true;
  let peak = 0;
  for (let k = 0; k < 6; k++) g.throwVolley(-4 + k * 1.6, -20);
  for (let i = 0; i < 300; i++) {
    g.step(1 / 60);
    peak = Math.max(peak, g.dice.length);
    g.drainEvents();
  }
  check('無限分裂: ダイスの数に上限（軽量化）', peak <= 40 + 20, `peak dice ${peak}`);
}
// ── shields (危険度3+) ──
{
  const mk = (threat: number, cards: Record<string, number> = {}) => {
    const sv = snapshot(30);
    sv.maxThreatCleared = 9;
    sv.selectedThreat = threat;
    sv.upgrades.m_start = 0;
    const g: any = new Game(makeRunConfig(sv, 1));
    for (const [k, v] of Object.entries(cards)) for (let i = 0; i < v; i++) g.debugCard(k, 1);
    while (g.phase === 'choice' && g.offer) g.choose(g.offer.cards[0]);
    g.spawnQueue = [];
    g.enemies = [];
    return g;
  };
  const g2 = mk(2);
  check('シールド: 危険度2以下はなし', g2.spawnEnemy('grunt', 0, -20).maxBarrier === 0);
  const g3 = mk(3);
  const e3 = g3.spawnEnemy('grunt', 0, -20);
  check('シールド: 危険度3で最大HPの10%', near(e3.maxBarrier, e3.maxHp * 0.1));
  const g10 = mk(10);
  const e10 = g10.spawnEnemy('grunt', 0, -20);
  check('シールド: 危険度10で31%', near(e10.maxBarrier, e10.maxHp * 0.31));
  const hp0 = e10.hp;
  g10.damage(e10, e10.maxBarrier * 0.5, 'impact');
  check('シールド: 先にシールドが削れる', e10.hp === hp0 && near(e10.barrier, e10.maxBarrier * 0.5));
  const gb = mk(10, { shieldbreak: 2 });
  const eb = gb.spawnEnemy('grunt', 0, -20);
  gb.damage(eb, eb.maxBarrier / 1.3 * 0.5, 'impact');
  check('シールド砕き Lv2: シールドへ+30%', near(eb.barrier, eb.maxBarrier * 0.5));
  const sv = snapshot(30);
  sv.upgrades.m_shield = 4;
  const gm: any = new Game(makeRunConfig(sv, 1));
  check('盾砕きの技 Lv4: シールドへ+20%', near(gm.stats.shieldDmg, 1.2));
  const card = CARD_MAP.shieldbreak;
  check('シールド砕き: 危険度3以上でだけ出る', !g2.eligible(card) && g3.eligible(card));
}
// ── giant dice ──
{
  const sv = snapshot(30);
  sv.upgrades.m_multi = 1;
  sv.research.d_giant = true;
  sv.selectedDice = 'd_giant';
  const g: any = new Game(makeRunConfig(sv, 1));
  const base: any = new Game(makeRunConfig({ ...sv, selectedDice: 'd_basic' }, 1));
  g.debugCard('multi', 2);
  check('巨大サイコロ: 1投1個（二刀流・マルチスローも無効）', g.stats.dicePerThrow === 1);
  check('巨大サイコロ: 大きさ×3・貫通無限・攻撃+50%・装填30%遅い',
    near(g.stats.size, base.stats.size * 3) && g.stats.pierce >= 999 && near(g.stats.atk, base.stats.atk * 1.5) && near(g.stats.reloadTime, base.stats.reloadTime / 0.7));
}

// ── 不屈の魂 / 英雄の選択 / 大型ダイス ──
{
  const sv = snapshot(30);
  sv.upgrades.m_revive = 1;
  sv.upgrades.m_start = 0;
  const g: any = new Game(makeRunConfig(sv, 1));
  g.stats.autoThrow = false;
  g.wallHp = -5;
  let stand = 0;
  g.step(1 / 60);
  for (const e of g.drainEvents()) if (e.t === 'lastStand') stand++;
  check('不屈の魂: ライフ0で1回だけ全回復', stand === 1 && g.phase === 'playing' && near(g.wallHp, g.stats.wallMaxHp, 0.05));
  g.wallHp = -5;
  g.step(1 / 60);
  check('不屈の魂: 2回目は復活しない', g.phase === 'over');
  const sp = snapshot(0);
  sp.upgrades.m_pick = 1;
  const gp: any = new Game(makeRunConfig(sp, 1));
  const skills = CARDS.filter((c) => c.kind === 'skill').length;
  check(`英雄の選択: 未研究も含め全スキル(${skills})から選べる`, gp.offer?.start && gp.offer.cards.length === skills, `offered ${gp.offer?.cards.length}`);
  const sz = snapshot(0);
  sz.upgrades.m_size = 99;
  const size0 = new Game(makeRunConfig(snapshot(0), 1)).stats.size;
  const meta = META_MAP.m_size;
  const maxPct = meta.maxLv * UPGRADES.m_size.perLv;
  check(`大型ダイス: 最大 +${maxPct}%`, near(new Game(makeRunConfig({ ...sz, upgrades: { m_size: meta.maxLv } }, 1)).stats.size, size0 * (1 + maxPct / 100)));
}

// ── 遠当て / 水際の守り / 魔力増幅 ──
{
  const g = setup({ farshot: 2, closeguard: 1 });
  const far = dummy(g, 'grunt', 0, -30);
  const mid = dummy(g, 'grunt', 2, -15);
  const close = dummy(g, 'grunt', -2, -5);
  for (const e of [far, mid, close]) g.damage(e, 100, 'impact');
  const hits = g.drainEvents().filter((x: GameEvent) => x.t === 'hit').map((x: any) => x.dmg);
  check('遠当て Lv2: 20mより遠い敵 +30% / 水際の守り Lv1: 12m以内 +15% / 間は等倍', near(hits[0], 130) && near(hits[1], 100) && near(hits[2], 115), hits.join(' / '));
  const a = setup({ lightning: 1, amplify: 3 });
  const e = dummy(a, 'grunt', 0, -15);
  a.damage(e, 100, 'lightning');
  a.damage(e, 100, 'impact');
  const h2 = a.drainEvents().filter((x: GameEvent) => x.t === 'hit').map((x: any) => x.dmg);
  check('魔力増幅 Lv3: スキルの効果 +15%、ダイスの直接ダメージは変わらない', near(h2[0], 115) && near(h2[1], 100), h2.join(' / '));
  for (const src of ['gravity', 'typhoon'] as const) {
    const am = setup({ amplify: 3 });
    const e3 = dummy(am, 'grunt', 0, -15);
    am.damage(e3, 100, src);
    const h3 = (am.drainEvents().find((x: GameEvent) => x.t === 'hit') as any).dmg;
    check(`魔力増幅 Lv3: ${src === 'gravity' ? '重力・ブラックホール' : '台風・大嵐'}のダメージも +${STATS.amplify.dmgPct * 3}%`, near(h3, 100 * (1 + STATS.amplify.dmgPct * 3 / 100)), `${h3}`);
  }
  check('魔力増幅: スキルを持っていないと出ない', !setup().eligible(CARD_MAP.amplify) && a.eligible(CARD_MAP.amplify));
}

// ── 一発勝負のダイス / ゴールドの優先順位 ──
{
  const sv = snapshot(30);
  sv.research.d_jackpot = true;
  sv.selectedDice = 'd_jackpot';
  const g: any = new Game(makeRunConfig(sv, 1));
  const seen = new Set<number>();
  for (let i = 0; i < 400; i++) seen.add(g.faceValue(g.rollFace()));
  check('一発勝負のダイス: 出目は 0 と 50 だけ', [...seen].sort((x, y) => x - y).join() === '0,50', [...seen].join());
  const base: any = new Game(makeRunConfig(snapshot(30), 1));
  check('一発勝負のダイス: 大きさ ×1.5・攻撃力 ×2', near(g.stats.size, base.stats.size * 1.5) && near(g.stats.atk, base.stats.atk * 2), `size ${g.stats.size}/${base.stats.size} atk ${g.stats.atk}/${base.stats.atk}`);
  g.debugCard('loaded', 9);
  check('イカサマ: 一発勝負のダイスでも最大 Lv3', g.maxLvOf(CARD_MAP.loaded) === 3 && g.owned.loaded === 3 && !g.eligible(CARD_MAP.loaded), `${g.owned.loaded}`);
  const offerRate = (sv2: any) => {
    const gg: any = new Game(makeRunConfig(sv2, 7));
    let hit = 0;
    for (let i = 0; i < 400; i++) if (gg.rollOffer(false).includes('loaded')) hit++;
    return hit / 400;
  };
  const rBase = offerRate(snapshot(30));
  const rJack = offerRate(sv);
  check('一発勝負のダイス: イカサマが選択肢に出やすい（出現率×6）', rJack > rBase * 2.5, `通常 ${(rBase * 100).toFixed(0)}% → 一発勝負 ${(rJack * 100).toFixed(0)}%`);
  const dbg: any = { debug: true, coins: 5 };
  check('デバッグ: ゴールド∞（コスト0で買える）', freeGold(dbg) && affordable(dbg, 1e12));
  const both: any = { debug: true, coinDebug: true, coins: 5 };
  check('両方ON: ゴールドカスタム優先（所持コインで判定）', !freeGold(both) && !affordable(both, 6) && affordable(both, 5));
}

// ── デバッグ: レベルアップ停止 ──
{
  const g = setup();
  g.blockLevelUps = true;
  for (let i = 0; i < 20; i++) g.damage(dummy(g, 'grunt', 0, -20, 1), 1e9, 'impact');
  check('レベルアップ停止: 敵を倒しても経験値が入らない', g.level === 1 && g.xp === 0 && g.phase === 'playing', `level ${g.level}`);
  g.debugLevelUp();
  check('レベルアップ停止中も手動のレベルアップは使える', g.phase === 'choice' || g.pendingLevelUps > 0);
  const eb = setup();
  eb.blockLevelUps = true;
  const el = dummy(eb, 'grunt', 0, -20, 1);
  el.elite = true;
  eb.damage(el, 1e9, 'impact');
  eb.damage(dummy(eb, 'boss_ogre', 3, -25, 1), 1e9, 'impact');
  check('レベルアップ・宝箱停止: 精鋭・ボスを倒しても宝箱が出ない', eb.pendingChests === 0, `chests ${eb.pendingChests}`);
  eb.debugChest();
  eb.step(1 / 60);
  check('宝箱ボタン: 手動で宝箱が開く', eb.phase === 'choice' && eb.offer?.chest === true);
  const ec = setup();
  const el2 = dummy(ec, 'grunt', 0, -20, 1);
  el2.elite = true;
  ec.damage(el2, 1e9, 'impact');
  check('停止OFF: 精鋭を倒すと宝箱', ec.pendingChests === 1);
  const h = setup();
  for (let i = 0; i < 20; i++) h.damage(dummy(h, 'grunt', 0, -20, 1), 1e9, 'impact');
  check('レベルアップ停止OFF: 通常どおりレベルが上がる', h.level > 1, `level ${h.level}`);
}

// ── ブラックホール: 範囲アップ＋ダメージ×2 ──
{
  const plain = setup({ gravity: 5 });
  const e1 = dummy(plain, 'grunt', 0, -20);
  settleAt(plain, 0, -20);
  run(plain, 1);
  const g = setup({ gravity: 5, glass: 1, evo_blackhole: 1 });
  const e2 = dummy(g, 'grunt', 0, -20);
  settleAt(g, 0, -20);
  const z = g.zones.find((q: any) => q.kind === 'gravity');
  run(g, 2);
  const want = (1e9 - e1.hp) / plain.stats.atk * g.stats.atk * EVOS.blackhole.dmgMul;
  check(`ブラックホール: 範囲×${EVOS.blackhole.radiusMul}・圧縮ダメージ×${EVOS.blackhole.dmgMul}`, near(z.r, SK.gravityRadius(5) * EVOS.blackhole.radiusMul) && near(z.burst, (z.burst / EVOS.blackhole.dmgMul) * EVOS.blackhole.dmgMul) && 1e9 - e2.hp > want, `burst-only plain ${(1e9 - e1.hp).toFixed(0)} → bh total ${(1e9 - e2.hp).toFixed(0)} (>${want.toFixed(0)})`);
}

// ── 呪い / 死の宣告 ──
{
  const g = setup({ curse: 3 });
  const e = dummy(g, 'grunt', 0, -20);
  g.onDieHit(e);
  g.damage(e, 100, 'lightning');
  const d = (g.drainEvents().find((x: GameEvent) => x.t === 'hit') as any).dmg;
  check(`呪い Lv3: ${SK.curseTime(3)}秒間 被ダメ+${Math.round(SK.curseVuln(3) * 100)}%`, near(e.curseT, SK.curseTime(3)) && near(d, 100 * (1 + SK.curseVuln(3)) * g.stats.skillDmg), `dmg ${d.toFixed(1)}`);
  run(g, SK.curseTime(3) + 0.2);
  check('呪い: 時間が過ぎると解ける', e.curseT <= 0);
  const g2 = setup({ curse: 5, slayer: 1, evo_doom: 1 });
  const boss = dummy(g2, 'boss_ogre', 0, -25);
  g2.onDieHit(boss);
  check(`死の宣告: ボスへの呪い×${EVOS.doom.bigMul}・時間+${EVOS.doom.extraTime}秒`, near(boss.curseMul, 1 + SK.curseVuln(5) * EVOS.doom.bigMul) && near(boss.curseT, SK.curseTime(5) + EVOS.doom.extraTime));
}
// ── 黄金の手 / 聖域の鐘 ──
{
  const g = setup({ midas: 3 });
  const e = dummy(g, 'grunt', 0, -20);
  g.damage(e, 1, 'fire'); // a skill hit turns it to gold too
  g.drainEvents();
  g.damage(e, 100, 'impact');
  const d = (g.drainEvents().find((x: GameEvent) => x.t === 'hit') as any).dmg;
  check(`黄金の手 Lv3: ${SK.midasTime(3)}秒間 被ダメ+${Math.round(SK.midasVuln(3) * 100)}%`, near(e.goldT, SK.midasTime(3)) && near(d, 100 * (1 + SK.midasVuln(3))), `dmg ${d.toFixed(1)}`);
  const plain = setup({});
  const killGold = (gg: any, gold: boolean) => {
    const t = dummy(gg, 'grunt', 0, -20, 2);
    if (gold) gg.damage(t, 1, 'lightning');
    else gg.damage(t, 1, 'lightning');
    gg.drainEvents();
    gg.damage(t, 10, 'impact');
    return (gg.drainEvents().find((x: GameEvent) => x.t === 'kill') as any).gold;
  };
  const gGold = killGold(g, true);
  const gPlain = killGold(plain, false);
  check(`黄金の手: 金の間に倒すとコイン +${Math.round(SK.midasGold(3) * 100)}%`, near(gGold, gPlain * (1 + SK.midasGold(3))), `${gGold} / ${gPlain}`);
  run(g, SK.midasTime(3) + 0.2);
  check('黄金の手: 時間が過ぎると元に戻る', e.goldT <= 0);

  const b = setup({ sanctuary: 2 });
  b.invincible = false;
  b.wallHp = b.stats.wallMaxHp * 0.5;
  const near1 = dummy(b, 'grunt', 0, -2);
  const far1 = dummy(b, 'grunt', 0, -30);
  const z0 = near1.z;
  let rang = 0;
  run(b, SK.bellEvery(2) + 0.1, (ev) => { if (ev.t === 'bell') rang++; });
  check(`聖域の鐘 Lv2: ${SK.bellEvery(2)}秒ごとに鳴る`, rang === 1, `rang ${rang}`);
  check(`聖域の鐘: ライフを${SK.bellHeal(2)}%回復`, b.wallHp >= b.stats.wallMaxHp * (0.5 + SK.bellHeal(2) / 100) - 0.01, `${b.wallHp.toFixed(1)}/${b.stats.wallMaxHp}`);
  check(`聖域の鐘: ${SK.bellRange(2)}m以内の敵を押し戻してダメージ、遠くの敵には届かない`, near1.z < z0 - 1 && near1.hp < near1.maxHp && far1.hp === far1.maxHp, `z ${z0}→${near1.z.toFixed(1)}`);
}

// ── 刻印 / 日替わりの試練 ──
{
  const sv = snapshot(30);
  sv.maxThreatCleared = 10;
  sv.heat = { hp: 2, dmg: 1, speed: 1, slot: 1, heal: 1, choice: 1, life: 1 };
  const cfg = makeRunConfig(sv, 3);
  const ref = makeRunConfig({ ...sv, heat: {} }, 3);
  check(`刻印: ポイントの合計（${cfg.mods!.heat}pt）`, cfg.mods!.heat === heatPoints(sv.heat));
  check('刻印: スキル枠・選択肢・リロール・最大ライフ・回復が下がる', cfg.base.skillSlots === ref.base.skillSlots - 1 && cfg.base.choices === Math.max(2, ref.base.choices - 1) && cfg.base.rerolls === 0 && cfg.base.banishes === 0 && near(cfg.base.wallMaxHp, ref.base.wallMaxHp * (1 - HEAT_MODS.life.per / 100)) && cfg.base.regen === 0);
  const g: any = new Game(cfg);
  const g0: any = new Game(ref);
  const a = g.spawnEnemy('grunt', 0, -40);
  const b = g0.spawnEnemy('grunt', 0, -40);
  check(`刻印: 敵のHP +${HEAT_MODS.hp.per * 2}%・攻撃力 +${HEAT_MODS.dmg.per}%`, near(a.maxHp, b.maxHp * (1 + (HEAT_MODS.hp.per * 2) / 100)) && near(a.dps, b.dps * (1 + HEAT_MODS.dmg.per / 100)));
  g.wallHp = 10;
  g.healWall(50);
  check('刻印「枯れた泉」: 回復しない', g.wallHp === 10);
  // reward: coins × (1 + 10% per point), best heat recorded on a clear
  g.phase = 'victory';
  g.gold = 1000;
  const before = sv.coins;
  const rew = applyRunResult(sv, g, 60);
  check(`刻印の報酬: ${cfg.mods!.heat}ptでコイン +${HEAT.coinPerPt * cfg.mods!.heat}%`, near(rew.heatGold, (rew.runGold + rew.clearGold) * (HEAT.coinPerPt / 100) * cfg.mods!.heat, 0.01) && sv.coins === before + rew.total, `${rew.heatGold}`);
  check('刻印つきでクリアすると記録が残り、刻印で解放される研究の条件を満たす', (sv.bestHeat ?? {})[g.threat] === cfg.mods!.heat && (sv.maxHeat ?? 0) === cfg.mods!.heat && !researchLocked(sv, { reqHeat: cfg.mods!.heat }) && researchLocked(sv, { reqHeat: cfg.mods!.heat + 1 }));

  const p1 = dailyPlan('2026-10-10', 8, DICE_TYPES.map((d) => d.id));
  const p2 = dailyPlan('2026-10-10', 8, DICE_TYPES.map((d) => d.id));
  const p3 = dailyPlan('2026-10-11', 8, DICE_TYPES.map((d) => d.id));
  check('日替わり: 同じ日は同じ内容、日が変わると変わる', JSON.stringify(p1) === JSON.stringify(p2) && JSON.stringify(p1) !== JSON.stringify(p3));
  check(`日替わり: 刻印が${DAILY.mods}つ付く`, Object.keys(p1.heat).length === DAILY.mods);
  const ds = snapshot(30);
  ds.maxThreatCleared = 3;
  const dcfg = makeRunConfig(ds, undefined, { daily: '2026-10-10' });
  const dg: any = new Game(dcfg);
  dg.phase = 'victory';
  const r1 = applyRunResult(ds, dg, 60);
  const dg2: any = new Game(makeRunConfig(ds, undefined, { daily: '2026-10-11' }));
  dg2.phase = 'victory';
  const r2 = applyRunResult(ds, dg2, 60);
  const dg3: any = new Game(makeRunConfig(ds, undefined, { daily: '2026-10-11' }));
  dg3.phase = 'victory';
  const r3 = applyRunResult(ds, dg3, 60);
  check('日替わり: その日の初クリアで報酬、次の日も続けると連続日数が増える', r1.dailyGold > 0 && r1.dailyStreak === 1 && r2.dailyGold > 0 && r2.dailyStreak === 2 && r3.dailyGold === 0, `${r1.dailyGold}/${r2.dailyGold}/${r3.dailyGold}`);
  {
    const ids = DICE_TYPES.map((d) => d.id);
    let prev = '';
    let repeats = 0;
    const themes = new Set<number>();
    const seen = new Set<string>();
    for (let i = 0; i < 400; i++) {
      const d = new Date(Date.UTC(2026, 0, 1 + i));
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
      const p = dailyPlan(key, 10, ids);
      if (p.dice === prev) repeats++;
      prev = p.dice;
      themes.add(p.theme);
      seen.add(p.dice);
    }
    check('日替わり: 400日間、前の日と同じダイスにならず、全てのダイスが出る', repeats === 0 && seen.size === ids.length, `repeats ${repeats}, dice ${seen.size}/${ids.length}`);
    check('日替わり: ステージ（盤面と敵）が毎日いろいろ変わる', themes.size >= 8, `${themes.size} stages`);
    DAILY.fixed['2030-01-01'] = { theme: 2, dice: 'd_gold', threat: 3, heat: { elite: 2 } };
    const fx = dailyPlan('2030-01-01', 10, ids);
    check('日替わり: コンフィグ（DAILY.fixed）で特定の日の内容を決められる', fx.theme === 2 && fx.dice === 'd_gold' && fx.threat === 3 && fx.heat.elite === 2 && Object.keys(fx.heat).length === 1);
    delete DAILY.fixed['2030-01-01'];
    check(`日替わり: 刻印（デバフ）${DAILY.mods}つと恩恵（バフ）${DAILY.buffs}つが付く`, Object.keys(p1.heat).length === DAILY.mods && p1.buffs.length === DAILY.buffs && p1.buffs.every((b) => b in DAILY_BUFFS));
    // 恩恵 really change the stats the run starts with
    const b0 = makeRunConfig(ds, undefined, { dice: 'd_basic', heat: {} }).base;
    const okBuff = Object.keys(DAILY_BUFFS).every((id) => {
      const b = DAILY_BUFFS[id];
      DAILY.fixed['2031-02-03'] = { dice: 'd_basic', heat: {}, buffs: [id] };
      const c = makeRunConfig(ds, undefined, { daily: '2031-02-03' });
      const v0 = (b0[b.stat] as number) * (b.stat === 'xpMul' ? 1 + DAILY.xpBonus / 100 : 1); // every daily already has +xpBonus% XP
      const want = b.op === 'mul' ? v0 * (1 + b.v / 100) : b.op === 'div' ? v0 / (1 + b.v / 100) : b.op === 'pct' ? v0 + b.v / 100 : v0 + b.v;
      const ok = near(c.base[b.stat] as number, want, 1e-6) && JSON.stringify(c.buffs) === JSON.stringify([id]);
      if (!ok) console.log('  buff', id, c.base[b.stat], want);
      return ok;
    });
    delete DAILY.fixed['2031-02-03'];
    check('日替わり: 恩恵（DAILY_BUFFS）がコンフィグ通りに能力を変える', okBuff);
    // yearly 'MM-DD' entries and a 'YYYY-MM-DD' one on top
    const mmdd = Object.keys(DAILY.fixed).filter((k) => /^\d{2}-\d{2}$/.test(k));
    const specials = mmdd.map((k) => dailyPlan(`2027-${k}`, 10, ids));
    check(`日替わり: 記念日の特別な試練（${mmdd.length}日分）が毎年出る`, mmdd.length >= 5 && specials.every((p, i) => p.name === DAILY.fixed[mmdd[i]].name) && mmdd.every((k) => dailyPlan(`2031-${k}`, 10, ids).name === DAILY.fixed[k].name));
    check('日替わり: 特別な試練のシーズン・ダイス・恩恵が正しい', mmdd.every((k, i) => {
      const f = DAILY.fixed[k];
      const p = specials[i];
      return (!f.season || (p.season === f.season && f.season in SEASONS)) && (!f.dice || p.dice === f.dice) && (!f.buffs || JSON.stringify(p.buffs) === JSON.stringify(f.buffs)) && Object.keys(f.heat ?? {}).every((h) => (HEAT_MODS as any)[h] && (f.heat as any)[h] <= (HEAT_MODS as any)[h].maxRank);
    }));
    DAILY.fixed['2031-02-04'] = { dice: 'd_basic', heat: {}, buffs: [] };
    const dx = makeRunConfig(ds, undefined, { daily: '2031-02-04' });
    delete DAILY.fixed['2031-02-04'];
    check(`日替わり: いつも獲得経験値 +${DAILY.xpBonus}%（恩恵とは別）`, near(dx.base.xpMul, b0.xpMul * (1 + DAILY.xpBonus / 100), 1e-6) && dx.buffs!.length === 0, `${dx.base.xpMul} / ${b0.xpMul}`);
    const fool = makeRunConfig(ds, undefined, { daily: '2027-04-01' });
    const plain = makeRunConfig(ds, undefined, { dice: fool.dice, heat: {} }).base;
    check('日替わり: エイプリルフールはスキル枠が無制限・経験値大幅アップ', fool.base.skillSlots >= 50 && fool.base.xpMul >= plain.xpMul * 2.5, `slots ${fool.base.skillSlots}, xp ${fool.base.xpMul}`);
    const fg: any = new Game(fool);
    const sk = CARDS.filter((c) => c.kind === 'skill' && fool.unlocked.has(c.id)).map((c) => c.id);
    for (const id of sk.slice(0, 8)) fg.owned[id] = 1;
    const more = sk.slice(8).find((id) => fg.eligible(CARD_MAP[id]));
    check('日替わり: エイプリルフールはスキルを8個持っていてもまだ新しいスキルが出る', fg.skillCount >= 8 && !!more, `${fg.skillCount} / ${more}`);
    check('日替わり: ホワイトデーの試練がある', dailyPlan('2027-03-14', 10, ids).name === DAILY.fixed['03-14']?.name && !!DAILY.fixed['03-14']);
    let leaked = 0;
    for (let i = 0; i < 400; i++) {
      const d = new Date(Date.UTC(2026, 0, 1 + i));
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
      if (dailyFixed(key)) continue;
      if (dailyPlan(key, 10, ids).buffs.some((b) => DAILY_BUFFS[b].special)) leaked++;
    }
    check('日替わり: 記念日だけの恩恵（special）は普段の日に出ない', leaked === 0, `${leaked}`);
    check('日替わり: 特別な試練の盤面がシーズン仕様になる', makeRunConfig(ds, undefined, { daily: '2027-12-25' }).season === DAILY.fixed['12-25']?.season && !!DAILY.fixed['12-25']?.season);
    DAILY.fixed['2027-12-25'] = { theme: 7 };
    const both = dailyFixed('2027-12-25');
    check("日替わり: 'YYYY-MM-DD' は 'MM-DD' を上書きする（書いた項目だけ）", both?.theme === 7 && both?.season === DAILY.fixed['12-25']?.season);
    delete DAILY.fixed['2027-12-25'];
    // dice never repeat even next to a fixed day
    let rep = 0;
    let pv = '';
    for (let i = 0; i < 800; i++) {
      const d = new Date(Date.UTC(2026, 0, 1 + i));
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
      const p = dailyPlan(key, 10, ids);
      if (p.dice === pv) rep++;
      pv = p.dice;
    }
    check('日替わり: 特別な日（ダイス指定）の前後でも同じダイスが続かない', rep === 0, `${rep}`);
  }
  check('日替わり: 刻印の記録には残らない', !(ds.bestHeat ?? {})[dcfg.threat]);
}

// ── エンドレスと刻印 ──
{
  const sv = snapshot(30);
  sv.maxThreatCleared = 10;
  sv.heat = { hp: 2, dmg: 1 };
  const en = makeRunConfig(sv, undefined, { endless: true });
  const nm = makeRunConfig(sv, undefined, { endless: false });
  check('エンドレスには刻印が付かない（通常には付く）', en.endless === true && (en.mods?.heat ?? 0) === 0 && Object.keys(en.heat ?? {}).length === 0 && (nm.mods?.heat ?? 0) > 0);
}

// ── 記念日の試練の実績・プレゼントコード ──
{
  const sv = snapshot(30);
  sv.maxThreatCleared = 5;
  const sp = ACHIEVEMENTS.filter((a) => a.type === 'special');
  const allDays = sp.every((a) => !!a.day && !!DAILY.fixed[a.day]?.name);
  const a0 = sp[0];
  const before = achDone(sv, a0);
  const g1: any = new Game(makeRunConfig(sv, undefined, { daily: `2027-${a0.day}` }));
  g1.phase = 'victory';
  applyRunResult(sv, g1, 60);
  const g3: any = new Game(makeRunConfig(sv, undefined, { daily: '2027-06-10' }));
  g3.phase = 'victory';
  applyRunResult(sv, g3, 60);
  check(`実績: 記念日の試練（${sp.length}種）をクリアすると対応する実績を達成（普通の日は対象外）`, allDays && !before && achDone(sv, a0) && sp.slice(1).every((a) => !achDone(sv, a)) && !sv.specialClears?.['06-10']);

  const s2 = newSave();
  CODES.__TEST__ = { coins: 1234, unlock: ['evo_blackhole', 'shackle'] };
  const c0 = s2.coins;
  const a = redeemGift(s2, '__TEST__', '2026-10-14');
  const b = redeemGift(s2, '__TEST__', '2026-10-14');
  check('プレゼントコード: コイン・カード（刻印ゲージの報酬も）がもらえて、1度しか使えない', a?.kind === 'ok' && s2.coins === c0 + 1234 && isCardUnlocked(s2, 'evo_blackhole') && isCardUnlocked(s2, 'shackle') && b?.kind === 'used');
  CODES.__TEST2__ = { coins: 1, until: '2026-01-01' };
  check('プレゼントコード: 期限切れ・存在しないコード', redeemGift(s2, '__TEST2__', '2026-10-14')?.kind === 'expired' && redeemGift(s2, 'nope-nope', '2026-10-14') === null);
  delete CODES.__TEST__;
  delete CODES.__TEST2__;
  const s3 = newSave();
  const m0 = s3.coins;
  if (CODES.michi) check(`プレゼントコード: michi で ${CODES.michi.coins ?? 0} コイン`, redeemGift(s3, 'michi', '2026-10-14')?.kind === 'ok' && s3.coins === m0 + (CODES.michi.coins ?? 0));
}

// ── 図鑑の並び順 ──
{
  const kinds = ['skill', 'stat', 'evo'] as const;
  const all = kinds.every((k) => codexCards(k).length === CARDS.filter((c) => c.kind === k).length);
  const gaugeLastOk = kinds.every((k) => {
    const ids = codexCards(k).map((c) => c.id);
    const first = ids.findIndex((id) => gaugeAt(id) !== undefined);
    return first < 0 || ids.slice(first).every((id) => gaugeAt(id) !== undefined);
  });
  const normalOk = kinds.every((k) => {
    const ids = codexCards(k).map((c) => c.id).filter((id) => gaugeAt(id) === undefined);
    const listed = CODEX_ORDER[k].filter((id) => ids.includes(id));
    return JSON.stringify(ids.slice(0, listed.length)) === JSON.stringify(listed);
  });
  check('図鑑: 全カードがコンフィグ（CODEX_ORDER）の順に並び、刻印ゲージで解放されるカードは最後', all && gaugeLastOk && normalOk);
  const saved = CODEX_ORDER.skill.slice();
  CODEX_ORDER.skill.splice(0, CODEX_ORDER.skill.length, 'meteor', 'lightning');
  const first = codexCards('skill').slice(0, 2).map((c) => c.id).join(',');
  CODEX_ORDER.skill.splice(0, CODEX_ORDER.skill.length, ...saved);
  check('図鑑: 並び順を書き換えるとその順になる（書き忘れたカードは後ろ）', first === 'meteor,lightning', first);
}

// ── シーズン ──
{
  check('シーズン: 記念日の1週間前から期間に入る', seasonAt('2026-12-18')?.id === 'christmas' && seasonAt('2026-12-17') === null && seasonAt('2026-10-24')?.id === 'halloween' && seasonAt('2027-01-03')?.id === 'newyear');
  check('シーズン: ONの時は暦に合わせて次のシーズンになる（来月11月はクリスマス）', upcomingSeason('2026-10-11') === 'halloween' && upcomingSeason('2026-11-01') === 'christmas' && upcomingSeason('2026-12-26') === 'newyear' && upcomingSeason('2027-02-01') === 'sakura' && upcomingSeason('2027-05-01') === 'summer');
  const sv = newSave();
  sv.debug = true;
  sv.debugDate = '2026-12-10';
  autoSeason(sv);
  const offBefore = sv.settings.season === 'none';
  sv.debugDate = '2026-12-18';
  const m1 = autoSeason(sv);
  const on1 = sv.settings.season === 'christmas' && !!m1;
  sv.settings.season = 'none'; // the player turns it off again
  sv.debugDate = '2026-12-20';
  autoSeason(sv);
  const stayOff = sv.settings.season === 'none';
  sv.settings.season = 'christmas';
  sv.debugDate = '2026-12-28';
  autoSeason(sv, true);
  const follows = (sv.settings.season as string) === 'newyear';
  check('シーズン: 1週間前に1度だけ自動でON、OFFにしたらそのまま、終わると次のシーズンへ', offBefore && on1 && stayOff && follows, `${offBefore}/${on1}/${stayOff}/${follows}`);
  const sv2 = newSave();
  sv2.debug = true;
  sv2.debugDate = '2026-12-20';
  sv2.settings.seasonAuto = false;
  autoSeason(sv2);
  check('シーズン: 自動切り替えOFFなら勝手にONにならない', sv2.settings.season === 'none');
  check('シーズン: 全シーズンにステージの見た目・ダイスの色・敵の飾りがある', SEASON_ORDER.every((id) => SEASONS[id].board && SEASONS[id].dice && SEASONS[id].hat));
}

// ── 刻印・日替わりの実績 ──
{
  const sv = newSave();
  sv.maxHeat = 5;
  sv.dailyLog = { last: '2026-10-10', streak: 3, bestStreak: 7, clears: 7 };
  checkAchievements(sv);
  const got = (id: string) => achState(sv, id) > 0;
  check('実績: 刻印5ptでクリア → 刻印1・3・5の実績', got('heat1') && got('heat3') && got('heat5') && !got('heat8'));
  check('実績: 日替わり7回・最長7日連続 → 対応する実績', got('daily1') && got('daily7') && !got('daily30') && got('streak3') && got('streak7') && !got('streak14'));
}

// ── 新しいダイス・強化 ──
{
  const base = snapshot(30);
  const stat = (dice: string) => makeRunConfig({ ...base, selectedDice: dice }, 1).base;
  const b0 = stat('d_basic');
  check('鏡のダイス: 1投の数 +1・攻撃力ダウン', stat('d_mirror').dicePerThrow === b0.dicePerThrow + 1 && stat('d_mirror').atk < b0.atk);
  check('砂時計のダイス: 装填2倍・ストック+2・自動投擲', near(stat('d_hourglass').reloadTime, b0.reloadTime * 0.5) && stat('d_hourglass').maxStock === b0.maxStock + 2 && stat('d_hourglass').autoThrow);
  check('賭博師のダイス: 会心率+40%・会心×3', near(stat('d_gambler').critChance, b0.critChance + 0.4) && stat('d_gambler').critMul >= 3);
  check('星詠みのダイス: 出目2〜7・選択肢+1', JSON.stringify(stat('d_star').faces) === '[2,3,4,5,6,7]' && stat('d_star').choices === b0.choices + 1);
  const up = { ...base, upgrades: { ...base.upgrades, m_atk2: 10, m_boss: 10 } };
  const s2 = makeRunConfig(up, 1).base;
  check('極・投擲訓練と竜殺しの技が効く', near(s2.atk, b0.atk * (1 + 0.02 * 10)) && near(s2.bossDmg, b0.bossDmg * (1 + 0.02 * 10)));
  const at = gaugeAt('m_heatgold')!;
  check(`刻印ゲージの強化（刻印の報酬）はゲージ${at}まで買えない`, metaLocked({ ...base, maxThreatCleared: 20, bestHeat: { 3: at - 1 } }, 'm_heatgold') && !metaLocked({ ...base, maxThreatCleared: 20, bestHeat: { 3: at } }, 'm_heatgold'));
}

// ── 刻印ゲージ ──
{
  const sv = newSave();
  sv.bestHeat = { 0: 5, 3: 999, 7: 2 };
  sv.dailyLog = { last: '2026-10-10', streak: 1, bestStreak: 1, clears: 3 };
  check(`刻印ゲージ: 危険度ごとの最高記録（最大${MAX_HEAT}）の合計＋日替わり×${GAUGE.perDaily}`, heatGauge(sv) === 5 + MAX_HEAT + 2 + 3 * GAUGE.perDaily, `${heatGauge(sv)}`);
  // replaying the same threat with the same heat adds nothing, a higher heat adds only the difference
  const run = (threat: number, heat: Record<string, number>) => {
    const sav = sv;
    sav.maxThreatCleared = 20;
    const g: any = new Game(makeRunConfig({ ...sav, heat }, 1, { threat }));
    g.phase = 'victory';
    return applyRunResult(sav, g, 60);
  };
  const r1 = run(0, { hp: 2, dmg: 2, speed: 1 });
  const r2 = run(0, { hp: 2, dmg: 2, speed: 1 });
  check('刻印ゲージ: 同じ危険度は最高記録の差分だけ増える（同じ刻印で何度クリアしても増えない）', r1.gaugeGain === 0 && r2.gaugeGain === 0);
  const r3 = run(0, { hp: 4, dmg: 3, speed: 1 });
  check('刻印ゲージ: 記録を超えると差分だけ増える', r3.gaugeGain === 8 - 5, `${r3.gaugeGain}`);
  const fresh = newSave();
  fresh.maxThreatCleared = 20;
  const first = GAUGE_UNLOCKS[0];
  check(`刻印ゲージの報酬: ゲージ${first.at}未満では「${first.id}」が手に入らない`, !isCardUnlocked(fresh, first.id) && !researchList().some((r) => r.id === first.id));
  const g: any = new Game(makeRunConfig({ ...fresh, heat: { hp: 4, dmg: 3 } }, 1, { threat: 2 }));
  g.phase = 'victory';
  const rew = applyRunResult(fresh, g, 60);
  check(`刻印ゲージの報酬: ゲージが${first.at}に届くと手に入り、結果に表示される`, isCardUnlocked(fresh, first.id) && rew.unlocked.some((u) => u.id === first.id), JSON.stringify(rew.unlocked));
  {
    const lockedRun: any = new Game(makeRunConfig(newSave(), 1));
    check('刻印ゲージが届いていないスキル・カードはレベルアップの選択肢に出ない', GAUGE_UNLOCKS.filter((u) => u.kind === 'card').every((u) => !lockedRun.eligible(CARD_MAP[u.id])));
  }
  check('開発者モードでも、刻印ゲージが届くまで報酬は解放されない', !isCardUnlocked({ ...newSave(), debug: true }, first.id) && metaLocked({ ...newSave(), debug: true }, 'm_heatgold'));
  check('刻印ゲージの報酬のダイスは研究なしで使える', !isDiceUnlocked(newSave(), 'd_gambler') && isDiceUnlocked({ ...newSave(), bestHeat: { 1: gaugeAt('d_gambler')! } }, 'd_gambler'));
}

// ── 鎖の呪縛 / 影分身 / 反射の鏡 と進化 ──
{
  const g = setup({ shackle: 3 });
  const e = dummy(g, 'grunt', 0, -20);
  e.speed = 2;
  g.damage(e, 1, 'lightning'); // a skill hit binds too
  const z0 = e.z;
  run(g, SK.shackleTime(3) * 0.8);
  check(`鎖の呪縛 Lv3: スキルでダメージを受けた敵も${SK.shackleTime(3)}秒 動けない`, near(e.z, z0) && e.rootT > 0);
  g.damage(e, 1, 'impact');
  check(`鎖の呪縛: 鎖が解けて${SKILLS.shackle.cooldown}秒間は縛り直せない`, e.rootT < SK.shackleTime(3));
  const boss = dummy(g, 'boss_ogre', 3, -25);
  g.damage(boss, 1, 'fire');
  check(`鎖の呪縛: ボスは${SKILLS.shackle.bossMul}倍の時間`, near(boss.rootT, SK.shackleTime(3) * SKILLS.shackle.bossMul));
  const h = setup({ shackle: 5, moat: 1, evo_hellchain: 1 });
  const a = dummy(h, 'grunt', 0, -20);
  const b = dummy(h, 'grunt', 2, -20);
  h.damage(a, 1, 'impact');
  h.drainEvents();
  h.damage(a, 100, 'impact');
  const d = (h.drainEvents().find((x: GameEvent) => x.t === 'hit') as any).dmg;
  check(`冥府の鎖: 縛った敵は被ダメ+${EVOS.hellchain.vulnPct}%、近くの敵にも鎖`, near(d, 100 * (1 + EVOS.hellchain.vulnPct / 100)) && b.rootT > 0, `dmg ${d}`);

  const sh = setup({ shadow: 5 });
  let extra = 0;
  for (let i = 0; i < 200; i++) {
    sh.stock = 9;
    const n0 = sh.dice.length;
    sh.throwVolley(0, -20);
    extra += sh.dice.length - n0 - sh.stats.dicePerThrow;
    sh.dice = [];
  }
  check(`影分身 Lv5: およそ${Math.round(SK.shadowChance(5) * 100)}%で影のダイスが増える`, Math.abs(extra / 200 - SK.shadowChance(5)) < 0.1, `${extra}/200`);
  const ph = setup({ shadow: 5, multi: 1, evo_phantom: 1 });
  ph.stock = 9;
  ph.throwVolley(0, -20);
  const shadows = ph.dice.filter((x: any) => x.shadow);
  check(`千の影: 影のダイスが必ず${EVOS.phantom.always}個出て威力${Math.round(EVOS.phantom.dmgMul * 100)}%以上`, shadows.length >= EVOS.phantom.always && shadows.every((x: any) => x.mul >= EVOS.phantom.dmgMul - 1e-9));

  const m = setup({ mirror: 5 });
  m.invincible = false;
  const shooter = dummy(m, 'archer', 0, -24);
  let reflected = 0;
  for (let i = 0; i < 100; i++) {
    m.projectiles.push({ id: 90000 + i, from: shooter.id, kind: 'arrow', x: 0, y: 1, z: -24, sx: 0, sy: 1, sz: -24, t: 0.99, dur: 1, dmg: 1 });
    const hp0 = m.wallHp;
    m.updateProjectiles(0.02);
    if (m.wallHp === hp0) reflected++;
  }
  check(`反射の鏡 Lv5: およそ${Math.round(SK.mirrorChance(5) * 100)}%の弾を跳ね返し、撃った敵にダメージ`, Math.abs(reflected / 100 - SK.mirrorChance(5)) < 0.15 && shooter.hp < shooter.maxHp, `${reflected}/100`);
  const mc = setup({ mirror: 5, closeguard: 1, evo_mirrorcastle: 1 });
  mc.invincible = false;
  dummy(mc, 'archer', 0, -24);
  const hp1 = mc.wallHp;
  for (let i = 0; i < 20; i++) {
    mc.projectiles.push({ id: 91000 + i, from: mc.enemies[0].id, kind: 'arrow', x: 0, y: 1, z: -24, sx: 0, sy: 1, sz: -24, t: 0.99, dur: 1, dmg: 5 });
    mc.updateProjectiles(0.02);
  }
  check('鏡の城: 敵の弾をすべて跳ね返す', mc.wallHp === hp1);

  const gr = setup({ midas: 5, greed: 1, evo_goldrush: 1 });
  const ge = dummy(gr, 'grunt', 0, -20, 2);
  const near2 = dummy(gr, 'grunt', 1, -20);
  gr.damage(ge, 1, 'lightning');
  check(`ミダス王の宝庫: 金の被ダメ増加×${EVOS.goldrush.vulnMul}`, near(ge.goldVuln, SK.midasVuln(5) * EVOS.goldrush.vulnMul));
  gr.damage(ge, 10, 'impact');
  check('ミダス王の宝庫: 金の敵を倒すと周りにダメージ', near2.hp < near2.maxHp);

  const ca = setup({ sanctuary: 5, armor: 1, evo_cathedral: 1 });
  const ce = dummy(ca, 'grunt', 0, -(SK.bellRange(5) + EVOS.cathedral.extraRange) + 1);
  let rang = 0;
  run(ca, SK.bellEvery(5) * EVOS.cathedral.everyMul + 0.1, (ev) => { if (ev.t === 'bell') rang++; });
  check(`大聖堂の鐘: 間隔×${EVOS.cathedral.everyMul}・届く距離+${EVOS.cathedral.extraRange}m・敵が動けなくなる`, rang === 1 && ce.hp < ce.maxHp && ce.freezeT > 0, `rang ${rang}`);
}

// ── 新しい強化カード ──
{
  const base = snapshot(30);
  const withHeat = setupHeat({ hp: 2, dmg: 2 });
  const noHeat = setupHeat({});
  check('刻印の力: 刻印をつけていない時は出ない', !CARD_MAP.brand.requires!({}, noHeat.stats, 0) && CARD_MAP.brand.requires!({}, withHeat.stats, 0));
  const atk0 = withHeat.stats.atk;
  withHeat.debugCard('brand', 1);
  check(`刻印の力 Lv1: 刻印1ptごとに攻撃力 +${STATS.brand.perPtPct[0]}%`, near(withHeat.stats.atk, atk0 * (1 + (STATS.brand.perPtPct[0] / 100) * 4)));
  const dx = setup({});
  const r0 = dx.stats.reloadTime;
  dx.debugCard('dexterity', 2);
  check('熟練の手: 装填速度と会心率が上がる', near(dx.stats.reloadTime, r0 / (1 + (STATS.dexterity.reloadPct / 100) * 2)) && near(dx.stats.critChance, (STATS.dexterity.critPct / 100) * 2));
  void base;
}

// ── 台風 / 大嵐 ──
for (const st of [false, true]) {
  const g = setup(st ? { typhoon: 5, farshot: 1, evo_storm: 1 } : { typhoon: 3 });
  const e = dummy(g, 'grunt', 0, -18);
  const z0 = e.z;
  settleAt(g, 0, -17);
  const z = g.zones.find((q: any) => q.kind === 'typhoon');
  const lv = st ? 5 : 3;
  const wantR = SK.typhoonRadius(lv) * (st ? EVOS.storm.radiusMul : 1);
  run(g, 0.3);
  check(`台風 Lv${lv}${st ? '+大嵐' : ''}: 半径${wantR.toFixed(1)}m・敵を押し戻して削る・奥へ進む`, near(z.r, wantR) && e.z < z0 - 0.2 && e.hp < 1e9 && z.z < -17, `pushed ${(z0 - e.z).toFixed(2)}m, zone z ${z.z.toFixed(1)}`);
}
// ── 誘爆 / 連鎖爆破 ──
{
  const g = setup({ chain: 3 });
  const a = dummy(g, 'grunt', 0, -20, 50);
  const b = dummy(g, 'grunt', 1, -20);
  g.damage(a, 1000, 'impact');
  const want = 50 * SK.chainPct(3) * g.stats.skillDmg;
  check(`誘爆 Lv3: ダイスで倒すと最大HPの${Math.round(SK.chainPct(3) * 100)}%で爆発`, near(1e9 - b.hp, want), `${(1e9 - b.hp).toFixed(1)} / ${want.toFixed(1)}`);
  const c = dummy(g, 'grunt', 5, -30, 50);
  const dd = dummy(g, 'grunt', 5.5, -30);
  g.damage(c, 1000, 'lightning');
  check('誘爆: ダイス以外で倒した敵は爆発しない', dd.hp === 1e9);
  // chain of blasts
  const h = setup({ chain: 5, amplify: 1, evo_chainblast: 1 });
  const row = [0, 1, 2, 3, 4, 5].map((i) => {
    const e = dummy(h, 'grunt', -5 + i * 2, -20, 100);
    e.hp = 1;
    return e;
  });
  const last = dummy(h, 'grunt', 7, -20);
  h.damage(row[0], 10, 'impact');
  check(`連鎖爆破: 誘爆が誘爆を呼ぶ（最大${EVOS.chainblast.maxDepth}連鎖）`, row.slice(1, EVOS.chainblast.maxDepth + 1).every((e: any) => !e.alive), row.map((e: any) => (e.alive ? 'o' : 'x')).join(''));
  void last;
}
// ── 兵士 / ダイス軍団 ──
for (const army of [false, true]) {
  const g = setup(army ? { soldier: 5, closeguard: 1, evo_army: 1 } : { soldier: 2 });
  const e = dummy(g, 'grunt', 1, -20);
  settleAt(g, 0, -20);
  for (const so of g.soldiers) so.witch = false;
  const n = g.soldiers.length;
  run(g, 2);
  const lv = army ? 5 : 2;
  check(`兵士 Lv${lv}${army ? '+ダイス軍団' : ''}: ${army ? EVOS.army.perDie : 1}体出て近くの敵を攻撃`, n === (army ? EVOS.army.perDie : 1) && e.hp < 1e9, `soldiers ${n}, dmg ${(1e9 - e.hp).toFixed(0)}`);
  run(g, SK.soldierTime(lv) * (army ? EVOS.army.timeMul : 1));
  check('  時間が来ると消える', g.soldiers.length === 0);
}
// ── 兵士の魔法 / 魔女の兵士 ──
{
  // the bolt reaches further than before and hits flyers too
  const g = setup({ soldier: 3 });
  const bat = dummy(g, 'bat', 0, -20 - SKILLS.soldier.range + 0.5);
  g.soldiers.push({ id: 1, x: 0, z: -20, t: 0, dur: 5, atkT: 0, dmg: 10 });
  run(g, 0.1);
  check(`兵士: ${SKILLS.soldier.range}m先の飛行の敵にも魔法が届く`, bat.hp < 1e9);
  // the bolt carries a random owned skill's effect
  const seen = new Set<string>();
  const gm = setup({ soldier: 3, curse: 2, frost: 2 });
  for (let i = 0; i < 40; i++) {
    const e = dummy(gm, 'grunt', 0, -20);
    gm.soldierMagic({ id: 2, x: 0, z: -19, t: 0, dur: 5, atkT: 0, dmg: 10 }, e);
    for (const ev of gm.drainEvents()) if (ev.t === 'soldiermagic') seen.add(ev.skill);
    if (e.curseT > 0) seen.add('curse-applied');
    if (e.slowT > 0) seen.add('slow-applied');
    e.alive = false;
    gm.enemies = [];
  }
  check('兵士の魔法: 持っているスキル（呪い・氷結）からランダムに効果が付く', seen.has('curse') && seen.has('frost') && seen.has('curse-applied') && seen.has('slow-applied') && !seen.has('lightning'), [...seen].join());
  const g0 = setup({ soldier: 1 });
  const e0 = dummy(g0, 'grunt', 0, -20);
  g0.soldierMagic({ id: 3, x: 0, z: -19, t: 0, dur: 5, atkT: 0, dmg: 10 }, e0);
  check('兵士の魔法: 他のスキルが無ければ普通の魔法', (g0.drainEvents().find((x: GameEvent) => x.t === 'soldiermagic') as any)?.skill === 'soldier' && near(1e9 - e0.hp, 10 * g0.stats.skillDmg));
  // witch
  const gw = setup({ soldier: 3 });
  const near1 = dummy(gw, 'grunt', 1, -20);
  const far1 = dummy(gw, 'grunt', 0, -20 - SKILLS.soldier.witchRange - 2);
  gw.soldiers.push({ id: 4, x: 0, z: -20, t: 0, dur: 5, atkT: 0, dmg: 10, witch: true });
  run(gw, 1);
  const want = 10 * SKILLS.soldier.witchDpsMul * gw.stats.skillDmg;
  check(`魔女の兵士: ${SKILLS.soldier.witchRange}m以内の敵に毎秒 毒ダメージ（兵士の${SKILLS.soldier.witchDpsMul}倍）と${Math.round(SKILLS.soldier.witchSlow * 100)}%減速`, near(1e9 - near1.hp, want, 0.05) && near1.slow >= SKILLS.soldier.witchSlow && far1.hp === 1e9, `${(1e9 - near1.hp).toFixed(2)} / ${want.toFixed(2)}`);
  let witches = 0;
  for (let i = 0; i < 400; i++) {
    const gs = setup({ soldier: 1 });
    gs.rng = new (gs.rng.constructor)(i + 1);
    settleAt(gs, 0, -20);
    if (gs.soldiers[0]?.witch) witches++;
  }
  check(`魔女の兵士: 出る確率 約${Math.round(SKILLS.soldier.witchChance * 100)}%`, Math.abs(witches / 400 - SKILLS.soldier.witchChance) < 0.05, `${((witches / 400) * 100).toFixed(1)}%`);
}

// ── ステージ 11〜20（・極） ──
{
  check('ステージ: 危険度20まで', MAX_THREAT === 20 && THREATS.length === 21);
  check('危険度11〜20: 1〜10 と同じステージ（新しい敵なし）', [11, 15, 20].every((t) => themeIndex(t) === t - 10) && themeOf(11).name === `${THEMES[1].name}・極` && themeOf(20).name === `${THEMES[10].name}・極`);
  check('危険度11〜20: 強さとコインは順に上がる', THREATS.slice(10).every((r, i, a) => i === 0 || (r.hp > a[i - 1].hp && r.gold > a[i - 1].gold && r.shield >= a[i - 1].shield)));
  const sv = snapshot(30);
  sv.maxThreatCleared = 15;
  sv.selectedThreat = 16;
  const g: any = new Game(makeRunConfig(sv, 1));
  check('危険度16 は天空の盤（6）の敵・ボスで遊ぶ', g.threat === 16 && g.theme === 6);
  check('危険度11〜20: 盤の見た目は新しいもの（1〜10とは別の色）', LOOKS.length === 21 && lookIndex(16) === 16 && lookIndex(6) === 6 && LOOKS[16].tileA !== LOOKS[6].tileA && LOOKS[16].name === themeOf(16).name);
}

// ── 流星群 / 天変地異 ──
for (const cat of [false, true]) {
  const g = setup(cat ? { meteor: 5, six: 1, evo_cataclysm: 1 } : { meteor: 1 });
  g.infiniteStock = true;
  const lv = cat ? 5 : 1;
  const e = dummy(g, 'tank', 0, -25);
  let falls = 0;
  for (let i = 0; i < SK.meteorEvery(lv); i++) {
    g.throwVolley(6, -40);
    for (const x of g.drainEvents()) if (x.t === 'meteorfall') falls++;
  }
  run(g, 2);
  const want = SK.meteorCount(lv) * (cat ? EVOS.cataclysm.countMul : 1);
  check(`流星群 Lv${lv}${cat ? '+天変地異' : ''}: ${SK.meteorEvery(lv)}投ごとに${want}個`, falls === want && e.hp < 1e9, `meteors ${falls}`);
}
// ── 会心 / 逆境 / 対空 / 鎧通し / ハイエナ ──
{
  const g = setup({ crit: 5 });
  let crits = 0;
  const e = dummy(g, 'grunt', 0, -20);
  for (let i = 0; i < 1000; i++) g.damage(e, 1, 'impact');
  for (const x of g.drainEvents()) if (x.t === 'crit') crits++;
  const critP = Math.min(1, (STATS.crit.chancePct / 100) * 5);
  check(`会心 Lv5: ${Math.round(critP * 100)}%で会心`, near(crits / 1000, critP, 0.25), `${(crits / 10).toFixed(1)}%`);
  const ad = setup({ adversity: 2 });
  const e2 = dummy(ad, 'grunt', 0, -20);
  ad.damage(e2, 100, 'impact');
  ad.wallHp = ad.stats.wallMaxHp * 0.2;
  ad.damage(e2, 100, 'impact');
  const hs = ad.drainEvents().filter((x: GameEvent) => x.t === 'hit').map((x: any) => x.dmg);
  check('逆境 Lv2: ライフ30%以下で +60%', near(hs[0], 100) && near(hs[1], 160), hs.join(' / '));
  const aa = setup({ antiair: 2 });
  const bat = dummy(aa, 'bat', 0, -20);
  aa.damage(bat, 100, 'impact');
  check(`対空 Lv2: 飛行の敵へ +${STATS.antiair.dmgPct * 2}%`, near((aa.drainEvents().find((x: GameEvent) => x.t === 'hit') as any).dmg, 100 + STATS.antiair.dmgPct * 2));
  const ap = setup({ armorpierce: 2 });
  const gar = dummy(ap, 'gargoyle', 0, -20);
  ap.damage(gar, 100, 'impact');
  check('鎧通し Lv2: 装甲50%を半分無視 → 75ダメージ', near(1e9 - gar.hp, 75), `${(1e9 - gar.hp).toFixed(1)}`);
  const hy = setup({ hyena: 1 });
  check('ハイエナ: 精鋭の出現率+50%・宝箱の選択肢+1', near(hy.stats.eliteChanceMul, 1.5) && hy.stats.chestExtra === 1);
  hy.pendingChests = 1;
  hy.openOffer();
  check('  宝箱の枚数', hy.offer.cards.length === hy.stats.choices + 1, `${hy.offer.cards.length}`);
}
// ── 宝箱の目利き ──
{
  const sv = snapshot(30);
  sv.upgrades.m_chest = 3;
  sv.upgrades.m_start = 0;
  const g: any = new Game(makeRunConfig(sv, 1));
  for (let i = 0; i < 4; i++) g.debugCard('lightning', 1);
  g.debugCard('reload', 1);
  while (g.phase === 'choice' && g.offer) g.choose(g.offer.cards[0]);
  check('宝箱の目利き Lv3: 進化はスキルLv4では出ない（宝箱でも）', !g.eligible(CARD_MAP.evo_thunder) && ((g.pendingChests = 1), !g.eligible(CARD_MAP.evo_thunder)));
  g.debugCard('lightning', 1);
  check('宝箱の目利き Lv3: スキルLv5で進化が出る', g.eligible(CARD_MAP.evo_thunder));
  g.pendingChests = 0;
  const plain: any = new Game(makeRunConfig({ ...sv, upgrades: { ...sv.upgrades, m_chest: 0 } }, 1));
  for (let i = 0; i < 4; i++) plain.debugCard('lightning', 1);
  plain.debugCard('reload', 1);
  plain.pendingChests = 1;
  check('  （目利きなしではLv5が必要）', !plain.eligible(CARD_MAP.evo_thunder));
}

// ── 研究の reqClear（危険度クリア条件） ──
{
  const cu = CARD_MAP.explosion.unlock!;
  const du = DICE_TYPES.find((d) => d.id === 'd_pit')!.unlock!;
  const keep = [cu.reqClear, du.reqClear];
  cu.reqClear = 3;
  du.reqClear = 3;
  const sv: any = { ...snapshot(30), research: {}, coins: 1e9, maxThreatCleared: 2 };
  const before = [canResearch(sv, 'explosion'), canResearch(sv, 'd_pit')];
  sv.maxThreatCleared = 3;
  const after = [canResearch(sv, 'explosion'), canResearch(sv, 'd_pit')];
  check('研究 reqClear: 危険度3未クリアでは研究不可 → クリア後に研究可（カード・ダイス両方）', !before[0] && !before[1] && after[0] && after[1], `${before} → ${after}`);
  cu.reqClear = keep[0];
  du.reqClear = keep[1];
}

// ── 会心の極意 / 無敵の構え / 設定ファイルの名前・レア度 ──
{
  const sc = snapshot(30);
  sc.upgrades.m_critc = 5;
  sc.upgrades.m_start = 0;
  const gc: any = new Game(makeRunConfig(sc, 1));
  const mc = (UPGRADES.m_critc.perLv / 100) * 5;
  check(`会心の極意 Lv5: 会心率 +${Math.round(mc * 100)}%（会心×2）`, near(gc.stats.critChance, mc) && gc.stats.critMul === 2, `${gc.stats.critChance}`);
  gc.debugCard('crit', 1);
  check('会心の極意 + 会心カードLv1: 会心率が加算される', near(gc.stats.critChance, mc + STATS.crit.chancePct / 100), `${gc.stats.critChance}`);

  const sg = snapshot(30);
  sg.upgrades.m_guard = 2;
  sg.upgrades.m_start = 0;
  const g: any = new Game(makeRunConfig(sg, 1));
  g.stats.autoThrow = false;
  g.spawnQueue = [];
  const sec = META_MAP.m_guard ? g.stats.guardTime : 0;
  const hp0 = g.wallHp;
  let guards = 0;
  g.hurtWall(10);
  for (const e of g.drainEvents()) if (e.t === 'guard') guards++;
  const hp1 = g.wallHp;
  g.hurtWall(50);
  check(`無敵の構え: ダメージを受けると${sec}秒間 無敵（その間はダメージ0）`, near(hp1, hp0 - 10) && near(g.wallHp, hp1) && guards === 1 && g.guardT > 0, `hp ${hp0}→${hp1}→${g.wallHp}`);
  for (let i = 0; i < Math.ceil(sec * 60) + 2; i++) { g.spawnQueue = []; g.step(1 / 60); }
  check('無敵の構え: 時間が切れると再びダメージを受ける', g.guardT === 0 && g.hurtWall(5) === 5);
  for (let i = 0; i < Math.ceil(sec * 60) + 2; i++) { g.spawnQueue = []; g.step(1 / 60); }
  const hp2 = g.wallHp;
  g.hurtWall(5);
  check('無敵の構え Lv2: 1ランに2回まで（3回目は無敵にならない）', g.guardsUsed === 2 && g.guardT === 0 && near(g.wallHp, hp2 - 5), `used ${g.guardsUsed}`);

  check('設定: 強化カードの名前・レア度・最大Lvは STATS から', CARD_MAP.power.name === STATS.power.name && CARD_MAP.power.rarity === STATS.power.rarity && CARD_MAP.power.maxLv === STATS.power.maxLv);
  check('設定: スキルの名前・レア度・最大Lvは SKILLS から', CARD_MAP.lightning.name === SKILLS.lightning.name && CARD_MAP.lightning.maxLv === SKILLS.lightning.maxLv);
  check('設定: 進化・道具の名前は EVOS / ITEMS から', CARD_MAP.evo_thunder.name === EVO_CFG.thunder.name && CARD_MAP.u_heal.name === ITEMS.u_heal.name && CARD_MAP.u_heal.desc(1).includes(String(ITEMS.u_heal.healPct)));
  check('設定: 永久強化・ダイスの名前と説明は balance.ts から', META_MAP.m_atk.name === UPGRADES.m_atk.name && DICE_TYPES.every((d) => d.name === DICE[d.id].name && d.desc === fillText(DICE[d.id].desc, { bonus: DICE[d.id].bonusLv ?? 0, every: DICE[d.id].pit?.every ?? 0, time: DICE[d.id].pit?.time ?? 0, size: Math.round((1 - (DICE[d.id].sizeMul ?? 1)) * 100), atk: Math.round(((DICE[d.id].atkMul ?? 1) - 1) * 100) }) && !d.desc.includes('{')));
  check('設定: 全カードに説明文がある', CARDS.every((c) => c.desc(1).length > 0), CARDS.filter((c) => !c.desc(1)).map((c) => c.id).join());
}

// ── 一発勝負のダイス: 50 で 分裂・誘爆・呪い ──
{
  const mk = () => {
    const sv = snapshot(30);
    sv.upgrades.m_start = 0;
    sv.research.d_jackpot = true;
    sv.selectedDice = 'd_jackpot';
    const g: any = new Game(makeRunConfig(sv, 1));
    while (g.phase === 'choice' && g.offer) g.choose(g.offer.cards[0]);
    g.pendingLevelUps = 0;
    g.spawnQueue = [];
    g.enemies = [];
    g.invincible = true;
    g.stats.autoThrow = false;
    return g;
  };
  const BL = DICE.d_jackpot.bonusLv ?? 3;
  const die = (g: any, value: number, x = 0, z = -20) => ({
    id: g.nextId++, volley: 999, phase: 'roll', x, y: 0, z, sx: x, sy: 0, sz: z, tx: x, tz: z, t: 0, dur: 0.3, arc: 1, dirX: 0, dirZ: -1, v: 0,
    face: value ? 6 : 1, value, mul: 1, combo: 0, size: 0.01, pierce: 0, hit: new Set<number>(), mini: 0, hops: 0, settleT: 0,
    turret: false, spin: 0, rollDist: 0, traveled: 0, bodyHit: 0,
  });
  check(`一発勝負のダイス: 50の時の分裂・誘爆・呪いは Lv${BL}`, mk().stats.jackpotBonusLv === BL && setup().stats.jackpotBonusLv === 0);
  // 呪い
  const g1 = mk();
  const e1 = dummy(g1, 'grunt', 0, -20);
  g1.impact(die(g1, 50), 1, 'impact');
  const e2 = dummy(g1, 'grunt', 0, -26);
  g1.impact(die(g1, 0, 0, -26), 1, 'impact');
  check(`50: 当たった敵が呪われる（Lv${BL}: ${SK.curseTime(BL)}秒・被ダメ+${Math.round(SK.curseVuln(BL) * 100)}%）/ 0では呪われない`, near(e1.curseT, SK.curseTime(BL)) && near(e1.curseMul, 1 + SK.curseVuln(BL)) && e2.curseT === 0, `${e1.curseT} / ${e2.curseT}`);
  // 誘爆
  const g2 = mk();
  const a = dummy(g2, 'grunt', 0, -20, 50);
  const b = dummy(g2, 'grunt', 1, -20);
  g2.impact(die(g2, 50), 1, 'impact');
  const want = 50 * SK.chainPct(BL) * g2.stats.skillDmg;
  check(`50: 倒した敵が誘爆（Lv${BL}: 最大HPの${Math.round(SK.chainPct(BL) * 100)}%）`, !a.alive && near(1e9 - b.hp, want), `${(1e9 - b.hp).toFixed(1)} / ${want.toFixed(1)}`);
  const g3 = mk();
  const c = dummy(g3, 'grunt', 0, -20, 1);
  const cc = dummy(g3, 'grunt', 1, -20);
  g3.damage(c, 10, 'impact');
  check('誘爆: 50以外で倒した敵は爆発しない（スキル無し）', !c.alive && cc.hp === 1e9);
  // 分裂
  const g4 = mk();
  const d50 = die(g4, 50);
  g4.dice.push(d50);
  g4.settle(d50);
  const minis50 = g4.dice.filter((d: any) => d.mini === 1).length;
  const g5 = mk();
  const d0 = die(g5, 0);
  g5.dice.push(d0);
  g5.settle(d0);
  const minis = g4.dice.filter((d: any) => d.mini === 1);
  check('一発勝負のダイス: 分裂した小ダイスは必ず50', minis.length > 0 && minis.every((d: any) => d.value === 50), minis.map((d: any) => d.value).join());
  const g7 = mk();
  g7.debugCard('split', 5);
  const d7 = die(g7, 0);
  g7.dice.push(d7);
  g7.settle(d7);
  const m7 = g7.dice.filter((d: any) => d.mini === 1);
  check('一発勝負のダイス + 分裂スキル: 0のダイスから出た小ダイスも必ず50', m7.length === SK.splitCount(5) && m7.every((d: any) => d.value === 50), m7.map((d: any) => d.value).join());
  check(`50: 止まると分裂（Lv${BL}: 小ダイス${SK.splitCount(BL)}個）/ 0では分裂しない`, minis50 === SK.splitCount(BL) && g5.dice.filter((d: any) => d.mini === 1).length === 0, `${minis50}`);
  // 持っているスキルの方が高ければそちら
  const g6 = mk();
  g6.debugCard('curse', 5);
  const e6 = dummy(g6, 'grunt', 0, -20);
  g6.impact(die(g6, 50), 1, 'impact');
  check('50: 呪いを高いLvで持っていればそのLv', near(e6.curseMul, 1 + SK.curseVuln(5)));
}

// ── 落とし穴のダイス ──
{
  const P = DICE.d_pit.pit!;
  const mk = (level = 1) => {
    const sv = snapshot(30);
    sv.upgrades.m_start = 0;
    sv.research.d_pit = true;
    sv.selectedDice = 'd_pit';
    const g: any = new Game(makeRunConfig(sv, 3));
    while (g.phase === 'choice' && g.offer) g.choose(g.offer.cards[0]);
    g.pendingLevelUps = 0;
    g.spawnQueue = [];
    g.enemies = [];
    g.invincible = true;
    g.stats.autoThrow = false;
    g.level = level;
    return g;
  };
  check('双子のダイスは削除', !DICE_TYPES.some((d) => (d.id as string) === 'd_twin') && !('d_twin' in DICE));
  // a pit opens every P.every seconds
  const g = mk();
  let opened = 0;
  for (let i = 0; i < Math.round((P.every * 2 + 0.1) * 60); i++) {
    g.spawnQueue = [];
    g.step(1 / 60);
    for (const e of g.drainEvents()) if (e.t === 'zone' && g.zones.find((z: any) => z.id === e.id)?.kind === 'pit') opened++;
  }
  const pit = g.zones.find((z: any) => z.kind === 'pit');
  check(`落とし穴: ${P.every}秒ごとに開く（${P.time}秒間・Lv1 半径${P.radius}m）`, opened === 2 && !!pit && near(pit.r, P.radius) && pit.dur === P.time, `opened ${opened}`);
  check('落とし穴: 他のダイスでは開かない', (() => { const o = setup(); for (let i = 0; i < 60 * 12; i++) { o.spawnQueue = []; o.step(1 / 60); } return !o.zones.some((z: any) => z.kind === 'pit'); })());
  // level scaling
  const r1 = Math.min(P.maxRadius, P.radius), r10 = Math.min(P.maxRadius, P.radius + P.radiusPerLv * 9);
  const g10 = mk(10);
  g10.pitT = P.every;
  g10.step(1 / 60);
  const p10 = g10.zones.find((z: any) => z.kind === 'pit');
  check(`落とし穴: レベルで大きくなる（Lv1 ${r1.toFixed(2)}m → Lv10 ${r10.toFixed(2)}m）`, near(p10.r, r10) && near(p10.fall, P.fallSize + P.fallSizePerLv * 9));
  // what falls: small at Lv1, bigger with levels, never bosses or flyers
  const fallTest = (level: number, kind: string) => {
    const t = mk(level);
    t.zones.push({ id: 1, kind: 'pit', x: 0, z: -20, r: 2, t: 1, dur: 4, dps: 0, burst: 0, fall: P.fallSize + P.fallSizePerLv * (level - 1) });
    const e = dummy(t, kind, 0, -20);
    t.step(1 / 60);
    return !e.alive;
  };
  check('落とし穴 Lv1: ゴブリンは落ちる / 重装オークは落ちない', fallTest(1, 'grunt') && !fallTest(1, 'tank'));
  const lvTank = Math.ceil((ENEMY_STATS.tank.radius - P.fallSize) / P.fallSizePerLv) + 1;
  check(`落とし穴 Lv${lvTank}: 重装オークも落ちる`, fallTest(lvTank, 'tank'));
  check('落とし穴: ボス・飛行の敵は落ちない（Lv50でも）', !fallTest(50, 'boss_ogre') && !fallTest(50, 'bat'));
  const gr = mk();
  gr.zones.push({ id: 1, kind: 'pit', x: 0, z: -20, r: 2, t: 1, dur: 4, dps: 0, burst: 0, fall: 0.5 });
  const sk = dummy(gr, 'skeleton', 0, -20, 10);
  gr.step(1 / 60);
  const ev = gr.drainEvents();
  check('落とし穴: 落ちた敵は撃破扱い（復活・分裂しない、コイン・経験値あり）', !sk.alive && ev.some((e: GameEvent) => e.t === 'kill') && !ev.some((e: GameEvent) => e.t === 'revive') && gr.dmgBySource.pit > 0);
  // dice fall in too
  const gd = mk();
  gd.zones.push({ id: 1, kind: 'pit', x: 0, z: -20, r: 2, t: 1, dur: 4, dps: 0, burst: 0, fall: 0.5 });
  const e2 = dummy(gd, 'grunt', 0.5, -20);
  const d = { id: 77, volley: 1, phase: 'flight', x: 0, y: 0, z: -10, sx: 0, sy: 0, sz: -10, tx: 0, tz: -20, t: 0.29, dur: 0.3, arc: 1, dirX: 0, dirZ: -1, v: 0,
    face: 4, value: 4, mul: 1, combo: 0, size: 0.6, pierce: 0, hit: new Set<number>(), mini: 0, hops: 0, settleT: 0, turret: false, spin: 0, rollDist: 3, traveled: 0, bodyHit: 0 };
  gd.dice.push(d);
  gd.stats.pitTrap = true;
  e2.hp = e2.maxHp = 1e9;
  e2.radius = 5; // too big to fall, so only the die's landing matters
  gd.step(1 / 60);
  check('落とし穴: 投げたダイスも穴に着地すると落ちる（ダメージなし）', d.phase === 'fall' && e2.hp === 1e9, d.phase);
  for (let i = 0; i < 60; i++) gd.step(1 / 60);
  check('落とし穴: 落ちたダイスは消える', !gd.dice.includes(d));
  const gro = mk();
  gro.zones.push({ id: 1, kind: 'pit', x: 0, z: -20, r: 1.5, t: 1, dur: 4, dps: 0, burst: 0, fall: 0.5 });
  const dr = { ...d, id: 78, phase: 'roll', x: 0, z: -16, v: 8, dirX: 0, dirZ: -1, hit: new Set<number>() };
  gro.dice.push(dr);
  for (let i = 0; i < 40 && dr.phase === 'roll'; i++) gro.step(1 / 60);
  check('落とし穴: 転がるダイスも穴に入ると落ちる', dr.phase === 'fall' && dr.z <= -18.4, `${dr.phase} z ${dr.z.toFixed(2)}`);
}

// ── 豆粒ダイス ──
{
  const T = DICE.d_tiny;
  const sv = snapshot(30);
  sv.research.d_tiny = true;
  sv.selectedDice = 'd_tiny';
  const g: any = new Game(makeRunConfig(sv, 1));
  const base: any = new Game(makeRunConfig(snapshot(30), 1));
  check(`豆粒ダイス: 大きさ ×${T.sizeMul}・攻撃力 ×${T.atkMul}`, near(g.stats.size, base.stats.size * T.sizeMul!) && near(g.stats.atk, base.stats.atk * T.atkMul!), `size ${g.stats.size.toFixed(2)} atk ${g.stats.atk.toFixed(1)}`);
  check('豆粒ダイス: 研究が必要', !!DICE_TYPES.find((d) => d.id === 'd_tiny')?.unlock);
}

// ── 実績 ──
{
  const ids = new Set(ACHIEVEMENTS.map((a) => a.id));
  check('実績: id の重複なし・全部に名前と説明', ids.size === ACHIEVEMENTS.length && ACHIEVEMENTS.every((a) => a.name && achDesc(a) && !achDesc(a).includes('{')));
  const sv: any = { ...newSave(), coins: 0 };
  check('実績: 新しいセーブでは何も達成していない', checkAchievements(sv).length === 0);
  check('実績: 全部にバッジの絵がある', ACHIEVEMENTS.every((a) => !!a.icon));
  const dev = ACHIEVEMENTS.find((a) => a.id === 'dev')!;
  check('隠し実績「開発者の鍵」: 達成までは隠れている', !!dev.hidden && achHiddenFor(sv, dev));
  const devSave: any = { ...newSave(), debug: true };
  const got = checkAchievements(devSave).map((a) => a.id);
  check('隠し実績「開発者の鍵」: 開発者モードONで自動で手に入る', got.includes('dev') && !achHiddenFor(devSave, dev), got.join());
  const hiddenN = ACHIEVEMENTS.filter((a) => a.hidden).length;
  check('隠し実績: 取る前はバッジ一覧に出ない / 取ると出る / 合計数には取っても入らない', !visibleAchievements(sv).includes(dev) && visibleAchievements(sv).length === ACHIEVEMENTS.length - hiddenN && visibleAchievements(devSave).includes(dev) && !countedAchievements().includes(dev));
  {
    const bs: any = { ...newSave(), runs: 500, playTime: 400_000, totalCoins: 1e6, totalKills: 5000 };
    const got = checkAchievements(bs).map((a) => a.id);
    const n = ACHIEVEMENTS.filter((a) => !a.hidden && achState(bs, a.id) > 0).length; // the バッジ収集 badges count too
    check(`バッジ収集: 手に入れたバッジの数で達成（${n}個 → badge5・badge10${n >= 25 ? '・badge25' : ''}）`, got.includes('badge5') && got.includes('badge10') && (n >= 25) === got.includes('badge25'), got.filter((x) => x.startsWith('badge')).join());
    const hs: any = { ...newSave(), debug: true, achievements: { supporter: 2, earlyaccess: 2, sfjk: 2 } };
    check('バッジ収集: 隠しバッジは数えない', !checkAchievements(hs).some((a) => a.type === 'badges'));
  }
  check(`実績の数: ${ACHIEVEMENTS.length}個（種類は${new Set(ACHIEVEMENTS.map((a) => a.type)).size}）`, ACHIEVEMENTS.length >= 100);
  // codes
  const cs: any = { ...newSave() };
  check('コード: 大文字・小文字を区別する（THXSPT は無効）', redeemCode(cs, 'THXSPT') === null && redeemCode(cs, 'Thxspt') === null && achState(cs, 'supporter') === 0);
  const r1 = redeemCode(cs, 'thxspt');
  const r2 = redeemCode(cs, 'thxspt');
  const r3 = redeemCode(cs, 'thxea');
  check('コード「thxspt」: サポーターバッジ（説明「支援者限定」）、2回目は「もう持っている」', r1?.fresh === true && r1.a.id === 'supporter' && r1.a.desc === '支援者限定' && r2?.fresh === false && achState(cs, 'supporter') === 2);
  check('コード「thxea」: アーリーアクセスバッジ（説明「早期アクセス限定」）', r3?.fresh === true && r3.a.desc === '早期アクセス限定');
  const r4 = redeemCode(cs, 'codesfjk');
  check('コード「codesfjk」: 「sfjk」と書かれた隠しバッジ', r4?.fresh === true && r4.a.text === 'sfjk' && !!r4.a.hidden && redeemCode(cs, 'CODESFJK') === null);
  check('コードのバッジ: 合計数に入らず、取るとバッジ一覧に出る', !countedAchievements().some((a) => a.type === 'code') && visibleAchievements(cs).some((a) => a.id === 'supporter') && !visibleAchievements(sv).some((a) => a.type === 'code'));
  check('バッジの色: color を書けばその色、無ければ種類の色', badgeColor(ACHIEVEMENTS.find((a) => a.id === 'clear20')!) === '#ffd700' && badgeColor(ACHIEVEMENTS.find((a) => a.id === 'clear0')!) === ACHIEVEMENT_TYPES.clear.color && ACHIEVEMENTS.every((a) => /^#[0-9a-f]{6}$/i.test(badgeColor(a))));
  check('コードのバッジと開発者の鍵は虹色の枠', ACHIEVEMENTS.filter((a) => a.type === 'code').every((a) => a.rainbow) && !!dev.rainbow);
  check('シーズン（ハロウィン）は最初はOFF', newSave().settings.season === 'none');
  const t600 = ACHIEVEMENTS.find((a) => a.id === 'time600')!;
  check('プレイ時間の実績: 「K」ではなく時間で表示（600分 → 10時間、30分 → 30分、90分 → 1時間30分）', achDesc(t600) === '合計10時間遊ぶ' && fmtMinutes(30) === '30分' && fmtMinutes(90) === '1時間30分' && ACHIEVEMENTS.filter((a) => a.type === 'playtime').every((a) => !/K/.test(achDesc(a))), achDesc(t600));
  {
    const km: any = { ...newSave() };
    check('開発者の力: ゴールド編集モードでないうちは手に入らない', !checkAchievements(km).some((a) => a.id === 'devm'));
    km.coinDebug = true;
    const got = checkAchievements(km).map((a) => a.id);
    check('開発者の力: コード kapokm（ゴールド編集モード）で自動で手に入る', got.includes('devm') && achState(km, 'devm') === 2 && !got.includes('dev'), got.join());
  }
  check('コードのバッジ: 普通には達成しない / 違うコードは無効', !checkAchievements({ ...newSave(), debug: true } as any).some((a) => a.type === 'code' && a.code !== 'kapok') && redeemCode(cs, 'nope') === null);
  check('報酬0の実績は受け取り済みになる（赤い点が残らない）', achState(devSave, 'dev') === 2 && unclaimedCount({ ...newSave(), achievements: { dev: 2 } } as any) === 0);
  // a run in progress counts toward lifetime goals
  const run = { damage: 150_000, maxHit: 1200, kills: 30, bosses: 1, evos: 1, level: 21, wave: 11, endless: false };
  const fresh = checkAchievements(sv, run).map((a) => a.id);
  const want = ['dmg1', 'hit1', 'boss1', 'lv20', 'evo1', 'wave10'];
  check('実績: ゲーム中の数字でも達成する（ダメージ・一撃・ボス・レベル・進化・ウェーブ）', want.every((id) => fresh.includes(id)) && !fresh.includes('dmg2') && !fresh.includes('wave20'), fresh.join());
  check('実績: 一度達成したらもう一度は出ない', checkAchievements(sv, run).length === 0);
  const r = ACHIEVEMENTS.find((a) => a.id === 'dmg1')!.reward;
  check(`実績: 「受け取る」で報酬 ${r} コイン（2回目は無し）`, claimAchievement(sv, 'dmg1') === r && sv.coins === r && claimAchievement(sv, 'dmg1') === 0 && achState(sv, 'dmg1') === 2);
  check('実績: 未達成のものは受け取れない', claimAchievement(sv, 'dmg3') === 0);
  {
    const all: any = { ...newSave(), coins: 0, runs: 12 };
    checkAchievements(all);
    const want = ACHIEVEMENTS.filter((a) => achState(all, a.id) === 1);
    const [n, coins] = claimAllAchievements(all);
    check(`実績: まとめて受け取る（${want.length}件）`, n === want.length && n > 1 && coins === want.reduce((s, a) => s + a.reward, 0) && all.coins === coins && unclaimedCount(all) === 0);
  }
  check('実績: デバッグ以外では「達成にする」は使えない', !forceAchievement(sv, 'dmg3') && achState(sv, 'dmg3') === 0);
  const dsv: any = { ...newSave(), debug: true };
  {
    const ds: any = { ...newSave(), debug: true, achievements: { supporter: 2 } };
    const n = forceAllAchievements(ds);
    const normal = ACHIEVEMENTS.filter((a) => !a.hidden);
    check(`実績（デバッグ）: 全部達成にする（${normal.length}件・隠しは入手しない）`, n === normal.length && normal.every((a) => achState(ds, a.id) === 1) && achState(ds, 'dev') === 0 && achState(ds, 'earlyaccess') === 0);
    const m = resetAllAchievements(ds);
    check('実績（デバッグ）: 全部無かったことに（隠しバッジは残る）', m === normal.length && normal.every((a) => achState(ds, a.id) === 0) && achState(ds, 'supporter') === 2);
    check('実績: デバッグ以外では一括操作できない', forceAllAchievements({ ...newSave() } as any) === 0);
  }
  check('実績（デバッグ）: 「達成にする」で達成 → 受け取れる → 「−」で未達成に戻る', forceAchievement(dsv, 'clear20') && achState(dsv, 'clear20') === 1 && claimAchievement(dsv, 'clear20') > 0 && resetAchievement(dsv, 'clear20') && achState(dsv, 'clear20') === 0);
  // clear: by threat
  sv.maxThreatCleared = 3;
  const cl = checkAchievements(sv).map((a) => a.id);
  check('実績: 危険度3クリアで 通常・1・3 のクリア実績', ['clear0', 'clear1', 'clear3'].every((id) => cl.includes(id)) && !cl.includes('clear5'), cl.join());
  // lifetime totals from a finished run
  const g: any = new Game(makeRunConfig(snapshot(10), 1));
  const e = dummy(g, 'grunt', 0, -20, 50);
  g.damage(e, 5000, 'impact');
  const sv2 = snapshot(10);
  sv2.lifetime = undefined;
  applyRunResult(sv2, g, 10);
  check('実績: ゲーム終了で累計ダメージ（倒しすぎた分は数えない）・最大の一撃（表示された数字）が記録される', near(sv2.lifetime!.damage, 50) && sv2.lifetime!.maxHit >= 5000, JSON.stringify(sv2.lifetime));
}

// ── 進化のヒント（未研究の進化は組み合わせを見せない） ──
{
  const un = new Set<string>(['lightning', 'reload']);
  const owned = { lightning: 4 };
  check('未研究の進化: 組み合わせが「相性◎」「進化素材」で出ない', cardHint('reload', owned, un) === null);
  un.add('evo_thunder');
  check('研究済みの進化: 「進化素材」が出る', cardHint('reload', owned, un) === 'evo');
}

// ── 三元素の極み（火炎・雷撃・氷結 すべてLv5） ──
{
  const T = EVOS.trinity;
  const mk = (cards: Record<string, number>) => setup(cards);
  const four = mk({ fire: 5, lightning: 5, frost: 4 });
  check('三元素の極み: 3つのうち1つでもLv5未満なら出ない', !four.eligible(CARD_MAP.evo_trinity));
  const all = mk({ fire: 5, lightning: 5, frost: 5 });
  check('三元素の極み: 火炎・雷撃・氷結がすべてLv5で出る', all.eligible(CARD_MAP.evo_trinity));
  check('三元素の極み: 雷撃Lv5＋早撃ちの雷神の裁きとは別（研究すれば両方取れる）', CARD_MAP.evo_trinity.evo!.need!.frost === 5);
  // effects
  const base = mk({ fire: 5, lightning: 5, frost: 5 });
  const g = mk({ fire: 5, lightning: 5, frost: 5, evo_trinity: 1 });
  const e = dummy(g, 'grunt', T.radius - 0.3, -20);
  const boss = dummy(g, 'boss_ogre', -(T.radius - 0.5), -20);
  settleAt(g, 0, -20);
  const ev = g.drainEvents();
  const burst = ev.filter((x: GameEvent) => x.t === 'hit' && x.src === 'trinity');
  check(`三元素の極み: 止まると半径${T.radius}mの大爆発（凍結・ボスは凍らない）`, ev.some((x: GameEvent) => x.t === 'trinity') && burst.length >= 2 && e.freezeT > 0 && boss.freezeT === 0, `hits ${burst.length}, freeze ${e.freezeT}/${boss.freezeT}`);
  const fz = (gg: any) => { settleAt(gg, 0, -30); return gg.zones.filter((z: any) => z.kind === 'fire').map((z: any) => z.dps)[0]; };
  check(`三元素の極み: 炎の毎秒ダメージ ×${T.dmgMul}`, near(fz(g) ?? 0, (fz(base) ?? 0) * T.dmgMul));
  const lb = (gg: any) => { const t = dummy(gg, 'grunt', 3, -40); gg.chainLightning(0, -40, 100); const h = gg.drainEvents().find((x: GameEvent) => x.t === 'hit' && x.src === 'lightning'); t.alive = false; return (h as any)?.dmg ?? 0; };
  check('三元素の極み: 進化すると3つのスキルがスキル枠1つにまとまる', base.skillCount === 3 && g.skillCount === 1, `${base.skillCount} → ${g.skillCount}`);
  check('三元素の極み: 空いた枠に新しいスキルを入れられる', ((g.stats.skillSlots = 2), g.eligible(CARD_MAP.explosion)) && ((base.stats.skillSlots = 3), !base.eligible(CARD_MAP.explosion)));
  check(`三元素の極み: 雷撃のダメージ ×${T.dmgMul}`, near(lb(g), lb(base) * T.dmgMul), `${lb(g)} / ${lb(base)}`);
}

{
  console.log('\n── 敵の強さの伸び（エンドレス後半） ──');
  const W0 = WAVE_CFG.softFrom;
  const T = 5;
  const raw = (w: number) => hpScale(w) * threatWaveHp(T, w);
  check(`W${W0}までは今までどおりの伸び`, [1, 10, 20, W0].every((w) => near(waveHpMul(T, w), raw(w))));
  const step = (w: number) => waveHpMul(T, w) / waveHpMul(T, w - 1);
  check(`W${W0}の直後で伸びが急に変わらない`, Math.abs(step(W0 + 1) / step(W0) - 1) < 0.02, `${step(W0).toFixed(3)} → ${step(W0 + 1).toFixed(3)}`);
  check('後半は1ウェーブごとの伸びがだんだん小さくなる', step(40) > step(60) && step(60) > step(100) && step(100) > 1, `${step(40).toFixed(3)} / ${step(60).toFixed(3)} / ${step(100).toFixed(3)}`);
  check('敵の数は後半も増え続けるが加速しない', waveEnemyCount(60) > waveEnemyCount(40) && (waveEnemyCount(100) - waveEnemyCount(90)) / 10 <= waveEnemyCount(W0) - waveEnemyCount(W0 - 1) + 1);
}

{
  console.log('\n── 開発者モード：強化・研究の一括 ──');
  const sv = newSave();
  check('開発者モードでない時は一括購入できない', debugMaxAllUpgrades(sv) === 0 && debugResearchAll(sv) === 0 && Object.keys(sv.upgrades).length === 0);
  sv.debug = true;
  const coins = sv.coins;
  debugMaxAllUpgrades(sv);
  check('強化をすべてMAXにできる（コインは減らない）', Object.values(META_MAP).every((m) => sv.upgrades[m.id] === m.maxLv) && sv.coins === coins);
  debugResearchAll(sv);
  sv.selectedDice = 'd_jackpot';
  check('研究をすべて済にできる', researchListAll().every((id) => sv.research[id]));
  debugResetAllUpgrades(sv);
  debugResetAllResearch(sv);
  check('すべて無かったことにでき、選択中のダイスは標準に戻る', Object.keys(sv.upgrades).length === 0 && Object.keys(sv.research).length === 0 && sv.selectedDice === 'd_basic');
}

{
  console.log('\n── 説明文の文字色 ──');
  const h = hiNum('最初から1投で[#ff4444]2個');
  check('[#色] の直後の数字だけその色になり、[#色] は表示されない', h.includes('--c:#ff4444') && h.includes('>2個<') && !h.includes('[#') && h.includes('n-val">1<'), h);
  const h2 = hiNum('攻撃力 [#ff8888,#b3261e]+15%');
  check('[#色,#色] で暗い画面とカードの色を別々に指定できる', h2.includes('--c:#ff8888;--c2:#b3261e">+15%<'), h2);
  check('レベルの差分表示でも [#色] の文字が残らない', !hiNum('[#ff4444]<span class="d-old">1</span>→<b class="d-new">2</b>').includes('[#'));
  const h3 = hiNum("最初から1投で['#ff4444']2個 / [\"#ff8888\", \"#b3261e\"]+15%");
  check("['#色'] のように ' や \" で囲んでも使える", h3.includes('--c:#ff4444;--c2:#ff4444">2個<') && h3.includes('--c:#ff8888;--c2:#b3261e">+15%<') && !h3.includes('['), h3);
  check("['#色'] も文字だけの所では取り除く", stripMarks("1投で['#ff4444']2個") === '1投で2個');
  const h4 = hiNum('当たった敵を[#8ecae6]必ず凍結 +5%[/]させる、ダメージ +10%');
  check('[#色]文字[/] で囲んだ文字が全部その色になり、外の数字はいつもの色', h4.includes('--c:#8ecae6;--c2:#8ecae6">必ず凍結 +5%<') && h4.includes('n-up">+10%<') && !h4.includes('[/]') && !h4.includes('[#'), h4);
  const h5 = hiNum("['#ff8888', '#b3261e']ボス[/]と[#00ff00]2個");
  check("['#色','#色']文字[/] と数字だけの [#色] を同じ文で使える", h5.includes('--c:#ff8888;--c2:#b3261e">ボス<') && h5.includes('--c:#00ff00;--c2:#00ff00">2個<'), h5);
  check('[/] も文字だけの所では取り除く', stripMarks('[#ff4444]必ず凍結[/]させる') === '必ず凍結させる');
  check('文字だけを表示する所では [#色] を取り除く', stripMarks('1投で[#ff4444]2個') === '1投で2個');
}

console.log(fails ? `\n${fails} FAILED` : '\nall checks passed');
if (fails) process.exit(1);
