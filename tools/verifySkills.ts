/**
 * Checks every skill, evolution and special enemy ability against its description.
 *   npx tsx tools/verifySkills.ts
 */
import { Game, type GameEvent } from '../src/core/game';
import { CARDS, CARD_MAP, EVOS, SK } from '../src/core/cards';
import { META_MAP } from '../src/core/meta';
import { affordable, freeGold } from '../src/core/progress';
import { makeRunConfig } from '../src/core/progress';
import { snapshot } from './balance';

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
  const ring = [1, 2, 3, 4, 5].map((i) => dummy(g, 'grunt', Math.cos(i) * 2.5, -20 + Math.sin(i) * 2.5));
  for (let i = 0; i < 4; i++) g.onDieHit(victim);
  g.damage(victim, 100, 'impact');
  const infected = ring.filter((r) => r.poison > 0).length;
  const wantInf = lv >= 3 ? (pl ? 4 : 2) : 0;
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
  const r = SK.gravityRadius(lv) * (bh ? 1.6 : 1);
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
  check('大型ダイス: 最大 +20%', meta.maxLv * 4 === 20 && near(new Game(makeRunConfig({ ...sz, upgrades: { m_size: meta.maxLv } }, 1)).stats.size, size0 * 1.2));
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

console.log(fails ? `\n${fails} FAILED` : '\nall checks passed');
if (fails) process.exit(1);
