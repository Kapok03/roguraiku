import type { RunStats, SkillId, EvoId } from './stats';
import { RESEARCH, type ResearchCfg } from '../config/balance';
import { CODEX_ORDER, EVOS, ITEMS, SKILLS, STATS as ST, fillText, type Rarity } from '../config/cards';
import { gaugeAt } from './heat';

/** a card's entry in config/cards.ts (name / desc / rarity / maxLv + its numbers) */
function cardCfg(id: string): Record<string, unknown> | undefined {
  const tables = [SKILLS, ST, ITEMS] as unknown as Record<string, Record<string, unknown>>[];
  for (const t of tables) if (t[id]) return t[id];
  if (id.startsWith('evo_')) return (EVOS as unknown as Record<string, Record<string, unknown>>)[id.slice(4)];
  return undefined;
}

/** a card's description: the desc template from config/cards.ts with its numbers filled in */
function cardText(id: string, vars: (sub: (key: string, v: Record<string, string | number>) => string) => Record<string, string | number>): string {
  const t = cardCfg(id);
  if (!t || typeof t.desc !== 'string') return '';
  const sub = (key: string, v: Record<string, string | number>) => fillText(typeof t[key] === 'string' ? (t[key] as string) : '', v);
  return fillText(t.desc, vars(sub));
}

/** tidy number for card text (0.8 / 1.5 / 2) */
const num = (v: number) => String(Math.round(v * 100) / 100);

export type { Rarity };
export type CardKind = 'stat' | 'skill' | 'evo' | 'util';

export interface CardDef {
  id: string;
  name: string;
  icon: string;
  rarity: Rarity;
  kind: CardKind;
  maxLv: number;
  /** description of the card at level `lv` (the level you'd reach by picking it) — built from config/cards.ts */
  desc: (lv: number) => string;
  /** numbers that go into the {placeholders} of the description template */
  vars: (lv: number, sub: (key: string, v: Record<string, string | number>) => string) => Record<string, string | number>;
  apply?: (s: RunStats, lv: number) => void;
  /** undefined → available from the beginning */
  unlock?: ResearchCfg;
  /** extra condition for appearing in offers */
  requires?: (owned: Record<string, number>, s: RunStats, threat: number) => boolean;
  /** skill Lv5 + partner (any level); `need` lists every card and level for bigger recipes (三元素の極み) */
  evo?: { skill: SkillId; partner: string; need?: Record<string, number> };
  tags?: string[];
}

/** value at a level from a [Lv1..Lv5] table (past the end → last value) */
const at = (arr: number[], lv: number) => arr[Math.max(0, Math.min(arr.length, lv) - 1)];
const K = SKILLS;

/** Skill tuning shared by sim + descriptions — the numbers live in config/cards.ts */
export const SK = {
  lightningTargets: (lv: number) => at(K.lightning.targets, lv),
  lightningMul: (lv: number) => at(K.lightning.mul, lv),
  lightningRange: K.lightning.range,
  explosionRadius: (lv: number) => at(K.explosion.radius, lv),
  explosionMul: (lv: number) => at(K.explosion.mul, lv),
  frostSlow: (lv: number) => at(K.frost.slow, lv),
  frostVuln: (lv: number) => K.frost.vulnPerLv * lv,
  frostDur: K.frost.duration,
  freezeChance: (lv: number) => at(K.frost.freezeChance, lv),
  freezeTime: K.frost.freezeTime,
  fireRadius: (lv: number) => at(K.fire.radius, lv),
  fireDpsMul: (lv: number) => at(K.fire.dpsMul, lv),
  fireDur: K.fire.duration,
  poisonDpsMul: (lv: number) => at(K.poison.dpsMul, lv),
  poisonMaxStacks: (lv: number) => at(K.poison.maxStacks, lv),
  poisonDur: K.poison.duration,
  splitCount: (lv: number) => at(K.split.count, lv),
  splitMul: (lv: number) => at(K.split.mul, lv),
  comboPairMul: (lv: number) => at(K.combo.pairMul, lv),
  comboTripleMul: (lv: number) => at(K.combo.tripleMul, lv),
  gravityRadius: (lv: number) => at(K.gravity.radius, lv),
  gravityMul: (lv: number) => at(K.gravity.mul, lv),
  bounceHops: (lv: number) => at(K.bounce.hops, lv),
  bounceMul: K.bounce.mul,
  bounceRange: K.bounce.range,
  turretInterval: (lv: number) => at(K.turret.interval, lv),
  laserMul: (lv: number) => at(K.turret.mul, lv),
  laserWidth: K.turret.width,
  /** laser damage grows with the wave so it keeps up with enemy HP */
  laserWaveGrowth: K.turret.waveGrowth,
  laserSlow: K.turret.slow,
  laserSlowDur: K.turret.slowTime,
  thornsMul: (lv: number) => at(K.thorns.dpsMul, lv),
  thornsRange: (lv: number) => at(K.thorns.range, lv),
  curseVuln: (lv: number) => at(K.curse.vuln, lv),
  curseTime: (lv: number) => at(K.curse.time, lv),
  typhoonRadius: (lv: number) => at(K.typhoon.radius, lv),
  typhoonDps: (lv: number) => at(K.typhoon.dpsMul, lv),
  typhoonTime: (lv: number) => at(K.typhoon.time, lv),
  chainPct: (lv: number) => at(K.chain.hpPct, lv),
  chainRadius: (lv: number) => at(K.chain.radius, lv),
  soldierMul: (lv: number) => at(K.soldier.mul, lv),
  soldierTime: (lv: number) => at(K.soldier.time, lv),
  meteorEvery: (lv: number) => at(K.meteor.every, lv),
  meteorCount: (lv: number) => at(K.meteor.count, lv),
  meteorMul: (lv: number) => at(K.meteor.mul, lv),
  midasVuln: (lv: number) => at(K.midas.vuln, lv),
  midasGold: (lv: number) => at(K.midas.gold, lv),
  midasTime: (lv: number) => at(K.midas.time, lv),
  bellEvery: (lv: number) => at(K.sanctuary.every, lv),
  bellHeal: (lv: number) => at(K.sanctuary.heal, lv),
  bellRange: (lv: number) => at(K.sanctuary.range, lv),
  bellMul: (lv: number) => at(K.sanctuary.mul, lv),
  shackleTime: (lv: number) => at(K.shackle.time, lv),
  shadowChance: (lv: number) => at(K.shadow.chance, lv),
  shadowMul: (lv: number) => at(K.shadow.mul, lv),
  mirrorChance: (lv: number) => at(K.mirror.chance, lv),
  mirrorMul: (lv: number) => at(K.mirror.mul, lv),
  mirrorMelee: (lv: number) => at(K.mirror.melee, lv),
};


/** skills whose damage 魔力増幅 boosts */
export const SKILL_DAMAGE_CARDS = ['lightning', 'explosion', 'fire', 'poison', 'combo', 'gravity', 'turret', 'thorns', 'split', 'bounce', 'typhoon', 'chain', 'soldier', 'meteor', 'sanctuary', 'mirror'];

/** enemy shields appear from this threat level on */
export const SHIELD_THREAT = 3;

const pct = (v: number) => `${Math.round(v * 100)}%`;
const skill = (id: SkillId) => (s: RunStats, lv: number) => {
  s.skills[id] = lv;
};
const evo = (id: EvoId) => (s: RunStats) => {
  s.evos[id] = true;
};

export const CARDS: CardDef[] = ([
  // ───────────── STAT CARDS ─────────────
  {
    id: 'power', name: '研がれた角', icon: 'sword', rarity: 'common', kind: 'stat', maxLv: 8,
    vars: (lv, sub) => ({ atk: ST.power.atkPct, total: lv * ST.power.atkPct }),
    apply: (s, lv) => { s.atk *= 1 + (ST.power.atkPct / 100) * lv; },
  },
  {
    id: 'reload', name: '早撃ち', icon: 'timer', rarity: 'common', kind: 'stat', maxLv: 6,
    vars: (lv, sub) => ({ reload: ST.reload.reloadPct, total: lv * ST.reload.reloadPct }),
    apply: (s, lv) => { s.reloadTime /= 1 + (ST.reload.reloadPct / 100) * lv; },
  },
  {
    id: 'stock', name: '大きなポーチ', icon: 'bag', rarity: 'common', kind: 'stat', maxLv: 4,
    vars: (lv, sub) => ({ stock: ST.stock.stock, reload: ST.stock.reloadPct, totalStock: lv * ST.stock.stock, totalReload: lv * ST.stock.reloadPct }),
    apply: (s, lv) => { s.maxStock += ST.stock.stock * lv; s.reloadTime /= 1 + (ST.stock.reloadPct / 100) * lv; },
  },
  {
    id: 'size', name: '巨大化', icon: 'expand', rarity: 'common', kind: 'stat', maxLv: 5,
    vars: (lv, sub) => ({ size: ST.size.sizePct, atk: ST.size.atkPct, totalSize: lv * ST.size.sizePct, totalAtk: lv * ST.size.atkPct }),
    apply: (s, lv) => { s.size *= 1 + (ST.size.sizePct / 100) * lv; s.atk *= 1 + (ST.size.atkPct / 100) * lv; },
    tags: ['bowling'],
  },
  {
    id: 'pierce', name: '重量級', icon: 'weight', rarity: 'common', kind: 'stat', maxLv: 5,
    vars: (lv, sub) => ({ pierce: ST.pierce.pierce, dist: ST.pierce.rollDistPct, dmg: ST.pierce.rollDmgPct, totalPierce: lv * ST.pierce.pierce, totalDist: lv * ST.pierce.rollDistPct, totalDmg: lv * ST.pierce.rollDmgPct }),
    apply: (s, lv) => { s.pierce += ST.pierce.pierce * lv; s.rollDist *= 1 + (ST.pierce.rollDistPct / 100) * lv; s.rollMul *= 1 + (ST.pierce.rollDmgPct / 100) * lv; },
    tags: ['bowling'],
  },
  {
    id: 'wall', name: 'ライフアップ', icon: 'heart', rarity: 'common', kind: 'stat', maxLv: 5,
    vars: (lv, sub) => ({ life: ST.wall.lifePct, total: lv * ST.wall.lifePct }),
    apply: (s, lv) => { s.wallMaxHp *= 1 + (ST.wall.lifePct / 100) * lv; },
    tags: ['fort'],
  },
  {
    id: 'regen', name: 'リジェネ', icon: 'plus', rarity: 'common', kind: 'stat', maxLv: 5,
    vars: (lv, sub) => ({ regen: num(lv * ST.regen.regenPct) }),
    apply: (s, lv) => { s.regen += (ST.regen.regenPct / 100) * lv; },
    tags: ['fort'],
  },
  {
    id: 'armor', name: 'お守り', icon: 'shield', rarity: 'common', kind: 'stat', maxLv: 4,
    vars: (lv, sub) => ({ reduce: ST.armor.reducePct, total: Math.round((1 - Math.pow(1 - ST.armor.reducePct / 100, lv)) * 100) }),
    apply: (s, lv) => { s.armor = 1 - Math.pow(1 - ST.armor.reducePct / 100, lv); },
    tags: ['fort'],
  },
  {
    id: 'xp', name: '学習', icon: 'book', rarity: 'common', kind: 'stat', maxLv: 3,
    vars: (lv, sub) => ({ xp: ST.xp.xpPct, total: lv * ST.xp.xpPct }),
    apply: (s, lv) => { s.xpMul *= 1 + (ST.xp.xpPct / 100) * lv; },
  },
  {
    id: 'greed', name: '強欲', icon: 'coin', rarity: 'common', kind: 'stat', maxLv: 3,
    vars: (lv, sub) => ({ gold: ST.greed.goldPct, total: lv * ST.greed.goldPct }),
    apply: (s, lv) => { s.goldMul *= 1 + (ST.greed.goldPct / 100) * lv; },
  },
  {
    id: 'brand', name: '刻印の力', icon: 'brand', rarity: 'rare', kind: 'stat', maxLv: 3,
    vars: (lv) => ({ per: at(ST.brand.perPtPct, lv) }),
    apply: (s, lv) => { s.atk *= 1 + (at(ST.brand.perPtPct, lv) / 100) * s.heat; },
    requires: (_o, s) => s.heat > 0,
  },
  {
    id: 'dexterity', name: '熟練の手', icon: 'dexhand', rarity: 'common', kind: 'stat', maxLv: 5,
    vars: (lv, sub) => ({ reload: ST.dexterity.reloadPct, crit: ST.dexterity.critPct, totalReload: lv * ST.dexterity.reloadPct, totalCrit: lv * ST.dexterity.critPct }),
    apply: (s, lv) => { s.reloadTime /= 1 + (ST.dexterity.reloadPct / 100) * lv; s.critChance += (ST.dexterity.critPct / 100) * lv; },
  },
  {
    id: 'fortune', name: '金運', icon: 'fortune', rarity: 'rare', kind: 'stat', maxLv: 3,
    vars: (lv, sub) => ({ gold: ST.fortune.goldPct, luck: ST.fortune.luck, totalGold: lv * ST.fortune.goldPct }),
    apply: (s, lv) => { s.goldMul *= 1 + (ST.fortune.goldPct / 100) * lv; s.luck += ST.fortune.luck * lv; },
  },
  {
    id: 'loaded', name: 'イカサマ', icon: 'loaded', rarity: 'rare', kind: 'stat', maxLv: 3,
    vars: (lv, sub) => ({ min: ST.loaded.minFace, from: Math.min(6, 1 + lv * ST.loaded.minFace) }),
    apply: (s, lv) => { s.minFace = Math.min(5, s.minFace + ST.loaded.minFace * lv); },
    tags: ['combo'],
  },
  {
    id: 'multi', name: 'マルチスロー', icon: 'multi', rarity: 'epic', kind: 'stat', maxLv: 2,
    vars: (lv, sub) => ({ dice: ST.multi.dice, total: lv * ST.multi.dice }),
    apply: (s, lv) => { s.dicePerThrow += ST.multi.dice * lv; },
    requires: (_o, s) => !s.singleDie,
    tags: ['combo'],
  },
  {
    id: 'six', name: '会心の六', icon: 'crown', rarity: 'rare', kind: 'stat', maxLv: 4,
    vars: (lv, sub) => ({ mul: num(1 + (ST.six.sixMulPct / 100) * lv) }),
    apply: (s, lv) => { s.sixMul *= 1 + (ST.six.sixMulPct / 100) * lv; },
    tags: ['gamble'],
  },
  {
    id: 'snake', name: '1の逆襲', icon: 'one', rarity: 'rare', kind: 'stat', maxLv: 3,
    vars: (lv, sub) => ({ mul: ST.snake.base + ST.snake.perLv * lv }),
    apply: (s, lv) => { s.oneMul = ST.snake.base + ST.snake.perLv * lv; },
    requires: (o) => !o.loaded,
    tags: ['gamble'],
  },
  {
    id: 'moat', name: 'ぬかるみマス', icon: 'waves', rarity: 'rare', kind: 'stat', maxLv: 3,
    vars: (lv, sub) => ({ range: ST.moat.range, slow: Math.min(ST.moat.maxSlowPct, lv * ST.moat.slowPct) }),
    apply: (s, lv) => { s.moatSlow = Math.min(ST.moat.maxSlowPct, ST.moat.slowPct * lv) / 100; },
    tags: ['fort'],
  },
  {
    id: 'luck', name: '四つ葉', icon: 'clover', rarity: 'rare', kind: 'stat', maxLv: 3,
    vars: (lv, sub) => ({ luck: lv * ST.luck.luck, gold: lv * ST.luck.goldPct }),
    apply: (s, lv) => { s.luck += ST.luck.luck * lv; s.goldMul *= 1 + (ST.luck.goldPct / 100) * lv; },
  },
  {
    id: 'slayer', name: '巨人殺し', icon: 'skull', rarity: 'rare', kind: 'stat', maxLv: 4,
    vars: (lv, sub) => ({ dmg: ST.slayer.dmgPct, total: lv * ST.slayer.dmgPct }),
    apply: (s, lv) => { s.bossDmg *= 1 + (ST.slayer.dmgPct / 100) * lv; },
  },
  {
    id: 'vampire', name: '吸血の刻印', icon: 'drop', rarity: 'epic', kind: 'stat', maxLv: 2,
    vars: (lv, sub) => ({ heal: num(ST.vampire.healPct * lv), cap: num(ST.vampire.capBasePct + ST.vampire.capPerLvPct * lv) }),
    apply: (s, lv) => { s.vampire += (ST.vampire.healPct / 100) * lv; s.vampCap = (ST.vampire.capBasePct + ST.vampire.capPerLvPct * lv) / 100; },
    tags: ['fort'],
  },
  {
    id: 'shieldbreak', name: 'シールド砕き', icon: 'hammer', rarity: 'common', kind: 'stat', maxLv: 5,
    vars: (lv, sub) => ({ dmg: ST.shieldbreak.dmgPct, total: lv * ST.shieldbreak.dmgPct }),
    apply: (s, lv) => { s.shieldDmg *= 1 + (ST.shieldbreak.dmgPct / 100) * lv; },
    requires: (_o, _s, threat) => threat >= SHIELD_THREAT,
  },
  {
    id: 'farshot', name: '遠当て', icon: 'bow', rarity: 'common', kind: 'stat', maxLv: 5,
    vars: (lv) => ({ dmg: ST.farshot.dmgPct, total: lv * ST.farshot.dmgPct, range: ST.farshot.fromM }),
    apply: (s, lv) => { s.farDmg *= 1 + (ST.farshot.dmgPct / 100) * lv; },
  },
  {
    id: 'closeguard', name: '水際の守り', icon: 'castle', rarity: 'common', kind: 'stat', maxLv: 5,
    vars: (lv) => ({ dmg: ST.closeguard.dmgPct, total: lv * ST.closeguard.dmgPct, range: ST.closeguard.withinM }),
    apply: (s, lv) => { s.nearDmg *= 1 + (ST.closeguard.dmgPct / 100) * lv; },
  },
  {
    id: 'amplify', name: '魔力増幅', icon: 'star', rarity: 'rare', kind: 'stat', maxLv: 5,
    vars: (lv) => ({ dmg: ST.amplify.dmgPct, total: lv * ST.amplify.dmgPct }),
    apply: (s, lv) => { s.skillDmg *= 1 + (ST.amplify.dmgPct / 100) * lv; },
    // only useful once you have a damaging skill
    requires: (o) => SKILL_DAMAGE_CARDS.some((id) => (o[id] ?? 0) > 0),
  },
  {
    id: 'crit', name: '会心', icon: 'crit', rarity: 'rare', kind: 'stat', maxLv: 5,
    vars: (lv) => ({ chance: lv * ST.crit.chancePct, mul: ST.crit.mul }),
    apply: (s, lv) => { s.critChance = Math.min(1, s.critChance + (ST.crit.chancePct / 100) * lv); s.critMul = ST.crit.mul; },
    tags: ['gamble'],
  },
  {
    id: 'adversity', name: '逆境', icon: 'heart', rarity: 'rare', kind: 'stat', maxLv: 3,
    vars: (lv) => ({ life: ST.adversity.lifeBelowPct, dmg: lv * ST.adversity.dmgPct }),
    apply: (s, lv) => { s.adversityMul = 1 + (ST.adversity.dmgPct / 100) * lv; },
    tags: ['gamble'],
  },
  {
    id: 'antiair', name: '対空', icon: 'plane', rarity: 'common', kind: 'stat', maxLv: 5,
    vars: (lv) => ({ dmg: ST.antiair.dmgPct, total: lv * ST.antiair.dmgPct }),
    apply: (s, lv) => { s.antiAirMul *= 1 + (ST.antiair.dmgPct / 100) * lv; },
  },
  {
    id: 'armorpierce', name: '鎧通し', icon: 'pierce', rarity: 'rare', kind: 'stat', maxLv: 4,
    vars: (lv) => ({ ignore: Math.min(100, lv * ST.armorpierce.ignorePct) }),
    apply: (s, lv) => { s.armorPierce = Math.min(1, (ST.armorpierce.ignorePct / 100) * lv); },
  },
  {
    id: 'hyena', name: 'ハイエナ', icon: 'paw', rarity: 'epic', kind: 'stat', maxLv: 2,
    vars: (lv) => ({ elite: lv * ST.hyena.eliteChancePct, choices: ST.hyena.chestChoices }),
    apply: (s, lv) => { s.eliteChanceMul *= 1 + (ST.hyena.eliteChancePct / 100) * lv; s.chestExtra += ST.hyena.chestChoices; },
  },
  {
    id: 'glass', name: 'ガラスの大砲', icon: 'glass', rarity: 'epic', kind: 'stat', maxLv: 1,
    vars: (lv, sub) => ({ atk: ST.glass.atkPct, life: ST.glass.lifeLossPct }),
    apply: (s) => { s.atk *= 1 + ST.glass.atkPct / 100; },
    tags: ['gamble'],
  },

  // ───────────── SKILL CARDS (use a slot) ─────────────
  {
    id: 'lightning', name: '雷撃ダイス', icon: 'bolt', rarity: 'rare', kind: 'skill', maxLv: 5,
    vars: (lv, sub) => ({ targets: SK.lightningTargets(lv), mul: pct(SK.lightningMul(lv)) }),
    apply: skill('lightning'),
    tags: ['element'],
  },
  {
    id: 'frost', name: '氷結ダイス', icon: 'snow', rarity: 'rare', kind: 'skill', maxLv: 5,
    vars: (lv, sub) => ({ slow: pct(SK.frostSlow(lv)), vuln: pct(SK.frostVuln(lv)), freeze: SK.freezeChance(lv) > 0 ? sub('freeze', { chance: pct(SK.freezeChance(lv)) }) : '' }),
    apply: skill('frost'),
    tags: ['element'],
  },
  {
    id: 'thorns', name: 'トゲの罠マス', icon: 'spikes', rarity: 'rare', kind: 'skill', maxLv: 5,
    vars: (lv, sub) => ({ range: SK.thornsRange(lv), mul: SK.thornsMul(lv).toFixed(1) }),
    apply: skill('thorns'),
    tags: ['fort'],
  },
  {
    id: 'explosion', name: '爆裂ダイス', icon: 'bomb', rarity: 'rare', kind: 'skill', maxLv: 5,
    vars: (lv, sub) => ({ radius: SK.explosionRadius(lv).toFixed(1), mul: pct(SK.explosionMul(lv)) }),
    apply: skill('explosion'),
    tags: ['element'],
  },
  {
    id: 'fire', name: '火炎ダイス', icon: 'flame', rarity: 'rare', kind: 'skill', maxLv: 5,
    vars: (lv, sub) => ({ dps: SK.fireDpsMul(lv).toFixed(1) }),
    apply: skill('fire'),
    tags: ['element'],
  },
  {
    id: 'split', name: '分裂ダイス', icon: 'split', rarity: 'rare', kind: 'skill', maxLv: 5,
    vars: (lv, sub) => ({ count: SK.splitCount(lv), mul: pct(SK.splitMul(lv)) }),
    apply: skill('split'),
    tags: ['bowling'],
  },
  {
    id: 'combo', name: 'ゾロ目', icon: 'pair', rarity: 'epic', kind: 'skill', maxLv: 5,
    vars: (lv, sub) => ({ pair: SK.comboPairMul(lv).toFixed(2), triple: SK.comboTripleMul(lv).toFixed(1) }),
    apply: skill('combo'),
    requires: (_o, s) => s.dicePerThrow > 1,
    tags: ['combo'],
  },
  {
    id: 'poison', name: '毒ダイス', icon: 'poison', rarity: 'rare', kind: 'skill', maxLv: 5,
    vars: (lv, sub) => ({ stacks: SK.poisonMaxStacks(lv), spread: lv >= SKILLS.poison.spreadFromLv ? sub('spread', { count: SKILLS.poison.spreadCount }) : '' }),
    apply: skill('poison'),
    tags: ['element'],
  },
  {
    id: 'bounce', name: '跳弾', icon: 'bounce', rarity: 'epic', kind: 'skill', maxLv: 5,
    vars: (lv, sub) => ({ range: SK.bounceRange, hops: SK.bounceHops(lv), mul: pct(SK.bounceMul) }),
    apply: skill('bounce'),
  },
  {
    id: 'turret', name: 'レーザー砲台', icon: 'turret', rarity: 'epic', kind: 'skill', maxLv: 5,
    vars: (lv, sub) => ({ interval: SK.turretInterval(lv).toFixed(1), mul: SK.laserMul(lv).toFixed(1), growth: Math.round(SK.laserWaveGrowth * 100), slowTime: SK.laserSlowDur, slow: Math.round(SK.laserSlow * 100) }),
    apply: skill('turret'),
  },
  {
    id: 'gravity', name: '重力ダイス', icon: 'orbit', rarity: 'epic', kind: 'skill', maxLv: 5,
    vars: (lv, sub) => ({ radius: SK.gravityRadius(lv).toFixed(1) }),
    apply: skill('gravity'),
    tags: ['element'],
  },
  {
    id: 'curse', name: '呪いダイス', icon: 'eye', rarity: 'rare', kind: 'skill', maxLv: 5,
    vars: (lv) => ({ vuln: pct(SK.curseVuln(lv)), time: SK.curseTime(lv) }),
    apply: skill('curse'),
    tags: ['element'],
  },
  {
    id: 'typhoon', name: '台風ダイス', icon: 'tornado', rarity: 'epic', kind: 'skill', maxLv: 5,
    vars: (lv) => ({ radius: SK.typhoonRadius(lv).toFixed(1), dps: pct(SK.typhoonDps(lv)), time: SK.typhoonTime(lv) }),
    apply: skill('typhoon'),
    tags: ['element'],
  },
  {
    id: 'chain', name: '誘爆ダイス', icon: 'boom', rarity: 'rare', kind: 'skill', maxLv: 5,
    vars: (lv) => ({ pct: pct(SK.chainPct(lv)), radius: SK.chainRadius(lv).toFixed(1) }),
    apply: skill('chain'),
    tags: ['element'],
  },
  {
    id: 'soldier', name: '兵士ダイス', icon: 'pawn', rarity: 'epic', kind: 'skill', maxLv: 5,
    vars: (lv) => ({ time: SK.soldierTime(lv), mul: SK.soldierMul(lv).toFixed(1), max: SKILLS.soldier.maxSoldiers, witch: Math.round(SKILLS.soldier.witchChance * 100) }),
    apply: skill('soldier'),
  },
  {
    id: 'meteor', name: '流星群', icon: 'comet', rarity: 'epic', kind: 'skill', maxLv: 5,
    vars: (lv) => ({ every: SK.meteorEvery(lv), count: SK.meteorCount(lv), mul: SK.meteorMul(lv).toFixed(1) }),
    apply: skill('meteor'),
    tags: ['element'],
  },
  {
    id: 'midas', name: '黄金の手', icon: 'midas', rarity: 'rare', kind: 'skill', maxLv: 5,
    vars: (lv) => ({ time: SK.midasTime(lv), vuln: pct(SK.midasVuln(lv)), gold: pct(SK.midasGold(lv)) }),
    apply: skill('midas'),
  },
  {
    id: 'sanctuary', name: '聖域の鐘', icon: 'bell', rarity: 'epic', kind: 'skill', maxLv: 5,
    vars: (lv) => ({ every: SK.bellEvery(lv), heal: SK.bellHeal(lv), range: SK.bellRange(lv), mul: SK.bellMul(lv), growth: K.sanctuary.growth }),
    apply: skill('sanctuary'),
  },
  {
    id: 'shackle', name: '鎖の呪縛', icon: 'chain', rarity: 'rare', kind: 'skill', maxLv: 5,
    vars: (lv) => ({ time: SK.shackleTime(lv), boss: num(SK.shackleTime(lv) * K.shackle.bossMul), cd: K.shackle.cooldown }),
    apply: skill('shackle'),
  },
  {
    id: 'shadow', name: '影分身', icon: 'shadowdie', rarity: 'epic', kind: 'skill', maxLv: 5,
    vars: (lv) => ({ chance: pct(SK.shadowChance(lv)), mul: pct(SK.shadowMul(lv)) }),
    apply: skill('shadow'),
  },
  {
    id: 'mirror', name: '反射の鏡', icon: 'mirror', rarity: 'rare', kind: 'skill', maxLv: 5,
    vars: (lv) => ({ chance: pct(SK.mirrorChance(lv)), mul: SK.mirrorMul(lv), melee: SK.mirrorMelee(lv), growth: K.mirror.growth }),
    apply: skill('mirror'),
  },

  // ───────────── EVOLUTIONS ─────────────
  {
    id: 'evo_thunder', name: '雷神の裁き', icon: 'bolt', rarity: 'legendary', kind: 'evo', maxLv: 1,
    vars: (lv, sub) => ({ targets: EVOS.thunder.extraTargets, range: EVOS.thunder.extraRange }),
    apply: evo('evo_thunder'),
    evo: { skill: 'lightning', partner: 'reload' },
  },
  {
    id: 'evo_meteor', name: 'メテオダイス', icon: 'bomb', rarity: 'legendary', kind: 'evo', maxLv: 1,
    vars: (lv, sub) => ({ radius: EVOS.meteor.extraRadius, mul: EVOS.meteor.dmgMul }),
    apply: evo('evo_meteor'),
    evo: { skill: 'explosion', partner: 'size' },
  },
  {
    id: 'evo_zero', name: '絶対零度', icon: 'snow', rarity: 'legendary', kind: 'evo', maxLv: 1,
    vars: (lv, sub) => ({ mul: EVOS.zero.frozenDmgMul }),
    apply: evo('evo_zero'),
    evo: { skill: 'frost', partner: 'wall' },
  },
  {
    id: 'evo_mitosis', name: '無限分裂', icon: 'split', rarity: 'legendary', kind: 'evo', maxLv: 1,
    vars: (lv, sub) => ({ extra: EVOS.mitosis.extraDice, split: EVOS.mitosis.secondSplit, mul: EVOS.mitosis.dmgMul }),
    apply: evo('evo_mitosis'),
    evo: { skill: 'split', partner: 'multi' },
  },
  {
    id: 'evo_jackpot', name: 'ジャックポット', icon: 'pair', rarity: 'legendary', kind: 'evo', maxLv: 1,
    vars: () => ({}),
    apply: evo('evo_jackpot'),
    evo: { skill: 'combo', partner: 'loaded' },
  },
  {
    id: 'evo_blackhole', name: 'ブラックホール', icon: 'orbit', rarity: 'legendary', kind: 'evo', maxLv: 1,
    vars: (lv, sub) => ({ mul: EVOS.blackhole.radiusMul, dmg: EVOS.blackhole.dmgMul }),
    apply: evo('evo_blackhole'),
    evo: { skill: 'gravity', partner: 'glass' },
  },  {
    id: 'evo_fortress', name: '茨の要塞', icon: 'spikes', rarity: 'legendary', kind: 'evo', maxLv: 1,
    vars: (lv, sub) => ({ range: EVOS.fortress.extraRange, mul: EVOS.fortress.dmgMul, slow: pct(EVOS.fortress.slow) }),
    apply: evo('evo_fortress'),
    evo: { skill: 'thorns', partner: 'armor' },
  },
  {
    id: 'evo_inferno', name: '煉獄', icon: 'flame', rarity: 'legendary', kind: 'evo', maxLv: 1,
    vars: (lv, sub) => ({ radius: EVOS.inferno.radiusMul, dur: EVOS.inferno.durationMul, mul: EVOS.inferno.dmgMul, side: EVOS.inferno.sideFlames ? sub('side', {}) : '' }),
    apply: evo('evo_inferno'),
    evo: { skill: 'fire', partner: 'moat' },
  },
  {
    id: 'evo_plague', name: '疫病', icon: 'poison', rarity: 'legendary', kind: 'evo', maxLv: 1,
    vars: (lv, sub) => ({ stacks: EVOS.plague.extraStacks, mul: EVOS.plague.dmgMul, count: EVOS.plague.spreadCount }),
    apply: evo('evo_plague'),
    evo: { skill: 'poison', partner: 'regen' },
  },
  {
    id: 'evo_pinball', name: 'ピンボール', icon: 'bounce', rarity: 'legendary', kind: 'evo', maxLv: 1,
    vars: (lv, sub) => ({ hops: EVOS.pinball.extraHops, range: EVOS.pinball.extraRange }),
    apply: evo('evo_pinball'),
    evo: { skill: 'bounce', partner: 'pierce' },
  },
  {
    id: 'evo_megalaser', name: 'メガレーザー', icon: 'turret', rarity: 'legendary', kind: 'evo', maxLv: 1,
    vars: (lv, sub) => ({ interval: EVOS.megalaser.intervalMul, width: EVOS.megalaser.widthMul, mul: EVOS.megalaser.dmgMul }),
    apply: evo('evo_megalaser'),
    evo: { skill: 'turret', partner: 'stock' },
  },
  {
    id: 'evo_goldrush', name: 'ミダス王の宝庫', icon: 'treasure', rarity: 'legendary', kind: 'evo', maxLv: 1,
    vars: () => ({ vuln: EVOS.goldrush.vulnMul, radius: EVOS.goldrush.radius, pct: EVOS.goldrush.burstPct }),
    apply: evo('evo_goldrush'),
    evo: { skill: 'midas', partner: 'greed' },
  },
  {
    id: 'evo_cathedral', name: '大聖堂の鐘', icon: 'cathedral', rarity: 'legendary', kind: 'evo', maxLv: 1,
    vars: () => ({ every: EVOS.cathedral.everyMul, range: EVOS.cathedral.extraRange, stun: EVOS.cathedral.stun }),
    apply: evo('evo_cathedral'),
    evo: { skill: 'sanctuary', partner: 'armor' },
  },
  {
    id: 'evo_hellchain', name: '冥府の鎖', icon: 'hellchain', rarity: 'legendary', kind: 'evo', maxLv: 1,
    vars: () => ({ vuln: EVOS.hellchain.vulnPct, range: EVOS.hellchain.range, n: EVOS.hellchain.extra }),
    apply: evo('evo_hellchain'),
    evo: { skill: 'shackle', partner: 'moat' },
  },
  {
    id: 'evo_phantom', name: '千の影', icon: 'phantom', rarity: 'legendary', kind: 'evo', maxLv: 1,
    vars: () => ({ n: EVOS.phantom.always, mul: Math.round(EVOS.phantom.dmgMul * 100) }),
    apply: evo('evo_phantom'),
    evo: { skill: 'shadow', partner: 'multi' },
  },
  {
    id: 'evo_mirrorcastle', name: '鏡の城', icon: 'mirrorcastle', rarity: 'legendary', kind: 'evo', maxLv: 1,
    vars: () => ({ radius: EVOS.mirrorcastle.radius, mul: EVOS.mirrorcastle.dmgMul }),
    apply: evo('evo_mirrorcastle'),
    evo: { skill: 'mirror', partner: 'closeguard' },
  },
  {
    id: 'evo_doom', name: '死の宣告', icon: 'eye', rarity: 'legendary', kind: 'evo', maxLv: 1,
    vars: () => ({ mul: EVOS.doom.bigMul, time: EVOS.doom.extraTime }),
    apply: evo('evo_doom'),
    evo: { skill: 'curse', partner: 'slayer' },
  },
  {
    id: 'evo_storm', name: '大嵐', icon: 'tornado', rarity: 'legendary', kind: 'evo', maxLv: 1,
    vars: () => ({ radius: EVOS.storm.radiusMul, time: EVOS.storm.timeMul, push: EVOS.storm.pushMul, mul: EVOS.storm.dmgMul }),
    apply: evo('evo_storm'),
    evo: { skill: 'typhoon', partner: 'farshot' },
  },
  {
    id: 'evo_chainblast', name: '連鎖爆破', icon: 'boom', rarity: 'legendary', kind: 'evo', maxLv: 1,
    vars: () => ({ depth: EVOS.chainblast.maxDepth, radius: EVOS.chainblast.extraRadius }),
    apply: evo('evo_chainblast'),
    evo: { skill: 'chain', partner: 'amplify' },
  },
  {
    id: 'evo_army', name: 'ダイス軍団', icon: 'pawn', rarity: 'legendary', kind: 'evo', maxLv: 1,
    vars: () => ({ per: EVOS.army.perDie, time: EVOS.army.timeMul, mul: EVOS.army.dmgMul, max: EVOS.army.maxSoldiers }),
    apply: evo('evo_army'),
    evo: { skill: 'soldier', partner: 'closeguard' },
  },
  {
    id: 'evo_cataclysm', name: '天変地異', icon: 'comet', rarity: 'legendary', kind: 'evo', maxLv: 1,
    vars: () => ({ count: EVOS.cataclysm.countMul, radius: EVOS.cataclysm.extraRadius }),
    apply: evo('evo_cataclysm'),
    evo: { skill: 'meteor', partner: 'six' },
  },
  {
    id: 'evo_trinity', name: '三元素の極み', icon: 'trinity', rarity: 'legendary', kind: 'evo', maxLv: 1,
    vars: () => ({ mul: EVOS.trinity.dmgMul, radius: EVOS.trinity.radius, burst: pct(EVOS.trinity.burstMul), freeze: EVOS.trinity.freezeTime }),
    apply: evo('evo_trinity'),
    evo: { skill: 'fire', partner: 'lightning', need: { fire: 5, lightning: 5, frost: 5 } },
  },


  // ───────────── UTIL (fallback, always available) ─────────────
  {
    id: 'u_heal', name: 'ポーション', icon: 'plus', rarity: 'common', kind: 'util', maxLv: 999,
    vars: () => ({ heal: ITEMS.u_heal.healPct }),
  },
  {
    id: 'u_gold', name: '金貨袋', icon: 'coin', rarity: 'common', kind: 'util', maxLv: 999,
    vars: () => ({}),
  },
] as Omit<CardDef, 'desc'>[]).map((c) => ({ ...c, desc: (lv: number) => cardText(c.id, (sub) => c.vars(lv, sub)) }) as CardDef);

// research costs / waves come from config/balance.ts; name, rarity and max level from config/cards.ts
for (const c of CARDS) {
  if (RESEARCH[c.id]) c.unlock = { ...RESEARCH[c.id] };
  const cs = cardCfg(c.id);
  if (!cs) continue;
  if (typeof cs.name === 'string') c.name = cs.name;
  if (c.kind === 'util' || c.kind === 'evo') continue;
  if (typeof cs.rarity === 'string') c.rarity = cs.rarity as Rarity;
  if (typeof cs.maxLv === 'number') c.maxLv = cs.maxLv;
}
export { EVOS };

export const CARD_MAP: Record<string, CardDef> = Object.fromEntries(CARDS.map((c) => [c.id, c]));

/**
 * Cards of a kind in the 図鑑 order (config/cards.ts CODEX_ORDER): the listed ones first, the rest in
 * their usual order, and (gaugeLast) the 刻印ゲージ rewards at the end in the order the gauge unlocks them.
 */
export function codexCards(kind: 'skill' | 'stat' | 'evo'): CardDef[] {
  const list = CODEX_ORDER[kind] ?? [];
  const pos = (id: string) => {
    const i = list.indexOf(id);
    return i < 0 ? list.length : i;
  };
  const all = CARDS.filter((c) => c.kind === kind);
  const keyed = all.map((c, i) => {
    const g = CODEX_ORDER.gaugeLast ? gaugeAt(c.id) : undefined;
    return { c, k: g !== undefined ? [1, g, pos(c.id), i] : [0, 0, pos(c.id), i] };
  });
  keyed.sort((a, b) => a.k[0] - b.k[0] || a.k[1] - b.k[1] || a.k[2] - b.k[2] || a.k[3] - b.k[3]);
  return keyed.map((x) => x.c);
}

export const RARITY_WEIGHT: Record<Rarity, number> = { common: 100, rare: 45, epic: 16, legendary: 6 };
export const RARITY_LUCK: Record<Rarity, number> = { common: 0, rare: 0.1, epic: 0.18, legendary: 0.25 };
export const RARITY_LABEL: Record<Rarity, string> = { common: 'コモン', rare: 'レア', epic: 'エピック', legendary: 'レジェンド' };

/** Pairs that work well together (shown as hints on level-up cards). */
const SYNERGY_PAIRS: [string, string][] = [
  ['loaded', 'combo'], ['multi', 'combo'], ['loaded', 'six'], ['multi', 'split'], ['size', 'split'],
  ['pierce', 'split'], ['size', 'pierce'], ['moat', 'thorns'], ['frost', 'thorns'], ['frost', 'moat'],
  ['fire', 'gravity'], ['explosion', 'gravity'], ['poison', 'gravity'], ['lightning', 'reload'],
  ['lightning', 'multi'], ['turret', 'reload'], ['bounce', 'explosion'], ['bounce', 'lightning'],
  ['glass', 'wall'], ['glass', 'vampire'], ['snake', 'multi'], ['six', 'glass'], ['wall', 'regen'],
  ['slayer', 'pierce'], ['fire', 'moat'], ['poison', 'multi'],
  ['curse', 'lightning'], ['curse', 'poison'], ['curse', 'turret'], ['typhoon', 'gravity'], ['typhoon', 'farshot'],
  ['chain', 'explosion'], ['chain', 'split'], ['soldier', 'split'], ['soldier', 'closeguard'], ['meteor', 'amplify'],
  ['meteor', 'explosion'], ['midas', 'greed'], ['midas', 'curse'], ['sanctuary', 'thorns'], ['sanctuary', 'moat'], ['crit', 'six'], ['crit', 'multi'], ['adversity', 'glass'], ['antiair', 'lightning'],
  ['armorpierce', 'power'], ['hyena', 'slayer'],
];

export const SYNERGY: Record<string, Set<string>> = {};
for (const [a, b] of SYNERGY_PAIRS) {
  (SYNERGY[a] ??= new Set()).add(b);
  (SYNERGY[b] ??= new Set()).add(a);
}

/** every card an evolution needs, with the level (default: the skill at Lv5 + the partner at any level) */
export function evoNeeds(c: CardDef): [string, number][] {
  const e = c.evo!;
  return e.need ? Object.entries(e.need) : [[e.skill, 5], [e.partner, 1]];
}

/** Hint badge for a card in the current build. */
export function cardHint(id: string, owned: Record<string, number>, unlocked: Set<string>): 'evo' | 'synergy' | null {
  for (const c of CARDS) {
    if (c.kind !== 'evo' || owned[c.id] || !unlocked.has(c.id)) continue;
    const needs = evoNeeds(c).map(([n]) => n);
    // part of a recipe you've already started
    if (needs.includes(id) && needs.some((n) => n !== id && (owned[n] ?? 0) > 0)) return 'evo';
  }
  const syn = SYNERGY[id];
  // a pair that is the recipe of an evolution not researched yet stays quiet (no spoiler)
  const secret = (o: string) => CARDS.some((c) => c.kind === 'evo' && !unlocked.has(c.id) && evoNeeds(c).some(([n]) => n === id) && evoNeeds(c).some(([n]) => n === o));
  if (syn) for (const o of syn) if ((owned[o] ?? 0) > 0 && !secret(o)) return 'synergy';
  return null;
}
