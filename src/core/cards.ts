import type { RunStats, SkillId, EvoId } from './stats';
import { RESEARCH } from '../config/balance';
import { CARD_SETTINGS, EVOS, SKILLS, STATS as ST } from '../config/cards';

/** tidy number for card text (0.8 / 1.5 / 2) */
const num = (v: number) => String(Math.round(v * 100) / 100);

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';
export type CardKind = 'stat' | 'skill' | 'evo' | 'util';

export interface CardDef {
  id: string;
  name: string;
  icon: string;
  rarity: Rarity;
  kind: CardKind;
  maxLv: number;
  /** description of the card at level `lv` (the level you'd reach by picking it) */
  desc: (lv: number) => string;
  apply?: (s: RunStats, lv: number) => void;
  /** undefined → available from the beginning */
  unlock?: { cost: number; reqWave: number };
  /** extra condition for appearing in offers */
  requires?: (owned: Record<string, number>, s: RunStats, threat: number) => boolean;
  evo?: { skill: SkillId; partner: string };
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
};


/** enemy shields appear from this threat level on */
export const SHIELD_THREAT = 3;

const pct = (v: number) => `${Math.round(v * 100)}%`;
const skill = (id: SkillId) => (s: RunStats, lv: number) => {
  s.skills[id] = lv;
};
const evo = (id: EvoId) => (s: RunStats) => {
  s.evos[id] = true;
};

export const CARDS: CardDef[] = [
  // ───────────── STAT CARDS ─────────────
  {
    id: 'power', name: '研がれた角', icon: 'sword', rarity: 'common', kind: 'stat', maxLv: 8,
    desc: (lv) => `攻撃力 +${ST.power.atkPct}%（合計 +${lv * ST.power.atkPct}%）`,
    apply: (s, lv) => { s.atk *= 1 + (ST.power.atkPct / 100) * lv; },
  },
  {
    id: 'reload', name: '早撃ち', icon: 'timer', rarity: 'common', kind: 'stat', maxLv: 6,
    desc: (lv) => `ダイス装填速度 +${ST.reload.reloadPct}%（合計 +${lv * ST.reload.reloadPct}%）`,
    apply: (s, lv) => { s.reloadTime /= 1 + (ST.reload.reloadPct / 100) * lv; },
  },
  {
    id: 'stock', name: '大きなポーチ', icon: 'bag', rarity: 'common', kind: 'stat', maxLv: 4,
    desc: (lv) => `ダイスの最大ストック +${ST.stock.stock}、装填速度 +${ST.stock.reloadPct}%（合計 ストック+${lv * ST.stock.stock}・装填+${lv * ST.stock.reloadPct}%）`,
    apply: (s, lv) => { s.maxStock += ST.stock.stock * lv; s.reloadTime /= 1 + (ST.stock.reloadPct / 100) * lv; },
  },
  {
    id: 'size', name: '巨大化', icon: 'expand', rarity: 'common', kind: 'stat', maxLv: 5,
    desc: (lv) => `ダイスの大きさ +${ST.size.sizePct}%・ダメージ +${ST.size.atkPct}%（合計 +${lv * ST.size.sizePct}%・+${lv * ST.size.atkPct}%）`,
    apply: (s, lv) => { s.size *= 1 + (ST.size.sizePct / 100) * lv; s.atk *= 1 + (ST.size.atkPct / 100) * lv; },
    tags: ['bowling'],
  },
  {
    id: 'pierce', name: '重量級', icon: 'weight', rarity: 'common', kind: 'stat', maxLv: 5,
    desc: (lv) => `貫通 +${ST.pierce.pierce}、転がる距離 +${ST.pierce.rollDistPct}%、転がりダメージ +${ST.pierce.rollDmgPct}%（合計 貫通+${lv * ST.pierce.pierce}・距離+${lv * ST.pierce.rollDistPct}%・+${lv * ST.pierce.rollDmgPct}%）。重い敵には残り貫通ぶん大ダメージ`,
    apply: (s, lv) => { s.pierce += ST.pierce.pierce * lv; s.rollDist *= 1 + (ST.pierce.rollDistPct / 100) * lv; s.rollMul *= 1 + (ST.pierce.rollDmgPct / 100) * lv; },
    tags: ['bowling'],
  },
  {
    id: 'wall', name: 'ライフアップ', icon: 'heart', rarity: 'common', kind: 'stat', maxLv: 5,
    desc: (lv) => `最大ライフ +${ST.wall.lifePct}%（合計 +${lv * ST.wall.lifePct}%、取得時に回復）`,
    apply: (s, lv) => { s.wallMaxHp *= 1 + (ST.wall.lifePct / 100) * lv; },
    tags: ['fort'],
  },
  {
    id: 'regen', name: 'リジェネ', icon: 'plus', rarity: 'common', kind: 'stat', maxLv: 5,
    desc: (lv) => `ライフが毎秒 最大ライフの${num(lv * ST.regen.regenPct)}% 回復`,
    apply: (s, lv) => { s.regen += (ST.regen.regenPct / 100) * lv; },
    tags: ['fort'],
  },
  {
    id: 'armor', name: 'お守り', icon: 'shield', rarity: 'common', kind: 'stat', maxLv: 4,
    desc: (lv) => `自陣に入られた時のライフ減少 -${ST.armor.reducePct}%（合計 -${Math.round((1 - Math.pow(1 - ST.armor.reducePct / 100, lv)) * 100)}%）`,
    apply: (s, lv) => { s.armor = 1 - Math.pow(1 - ST.armor.reducePct / 100, lv); },
    tags: ['fort'],
  },
  {
    id: 'xp', name: '学習', icon: 'book', rarity: 'common', kind: 'stat', maxLv: 3,
    desc: (lv) => `獲得経験値 +${ST.xp.xpPct}%（合計 +${lv * ST.xp.xpPct}%）`,
    apply: (s, lv) => { s.xpMul *= 1 + (ST.xp.xpPct / 100) * lv; },
  },
  {
    id: 'greed', name: '強欲', icon: 'coin', rarity: 'common', kind: 'stat', maxLv: 3,
    desc: (lv) => `獲得コイン +${ST.greed.goldPct}%（合計 +${lv * ST.greed.goldPct}%）`,
    apply: (s, lv) => { s.goldMul *= 1 + (ST.greed.goldPct / 100) * lv; },
  },
  {
    id: 'loaded', name: 'イカサマ', icon: 'loaded', rarity: 'rare', kind: 'stat', maxLv: 3,
    desc: (lv) => `最低出目 +${ST.loaded.minFace}（${Math.min(6, 1 + lv * ST.loaded.minFace)}〜6が出る）`,
    apply: (s, lv) => { s.minFace = Math.min(5, s.minFace + ST.loaded.minFace * lv); },
    tags: ['combo'],
  },
  {
    id: 'multi', name: 'マルチスロー', icon: 'multi', rarity: 'epic', kind: 'stat', maxLv: 2,
    desc: (lv) => `1回の投擲でダイス +${ST.multi.dice}個（合計 +${lv * ST.multi.dice}個）`,
    apply: (s, lv) => { s.dicePerThrow += ST.multi.dice * lv; },
    requires: (_o, s) => !s.singleDie,
    tags: ['combo'],
  },
  {
    id: 'six', name: '会心の六', icon: 'crown', rarity: 'rare', kind: 'stat', maxLv: 4,
    desc: (lv) => `出目6のダメージ ×${num(1 + (ST.six.sixMulPct / 100) * lv)}`,
    apply: (s, lv) => { s.sixMul *= 1 + (ST.six.sixMulPct / 100) * lv; },
    tags: ['gamble'],
  },
  {
    id: 'snake', name: '1の逆襲', icon: 'one', rarity: 'rare', kind: 'stat', maxLv: 3,
    desc: (lv) => `出目1のダメージが ×${ST.snake.base + ST.snake.perLv * lv}（イカサマと相性最悪）`,
    apply: (s, lv) => { s.oneMul = ST.snake.base + ST.snake.perLv * lv; },
    requires: (o) => !o.loaded,
    tags: ['gamble'],
  },
  {
    id: 'moat', name: 'ぬかるみマス', icon: 'waves', rarity: 'rare', kind: 'stat', maxLv: 3,
    desc: (lv) => `自陣から${ST.moat.range}マス(m)以内の敵の移動速度 -${Math.min(ST.moat.maxSlowPct, lv * ST.moat.slowPct)}%`,
    apply: (s, lv) => { s.moatSlow = Math.min(ST.moat.maxSlowPct, ST.moat.slowPct * lv) / 100; },
    tags: ['fort'],
  },
  {
    id: 'luck', name: '四つ葉', icon: 'clover', rarity: 'rare', kind: 'stat', maxLv: 3,
    desc: (lv) => `レアカードが出やすくなる（幸運+${lv * ST.luck.luck}）、コイン +${lv * ST.luck.goldPct}%`,
    apply: (s, lv) => { s.luck += ST.luck.luck * lv; s.goldMul *= 1 + (ST.luck.goldPct / 100) * lv; },
  },
  {
    id: 'slayer', name: '巨人殺し', icon: 'skull', rarity: 'rare', kind: 'stat', maxLv: 4,
    desc: (lv) => `ボス・精鋭へのダメージ +${ST.slayer.dmgPct}%（合計 +${lv * ST.slayer.dmgPct}%）`,
    apply: (s, lv) => { s.bossDmg *= 1 + (ST.slayer.dmgPct / 100) * lv; },
  },
  {
    id: 'vampire', name: '吸血の刻印', icon: 'drop', rarity: 'epic', kind: 'stat', maxLv: 2,
    desc: (lv) => `与えたダメージの${num(ST.vampire.healPct * lv)}%ぶんライフを回復（毎秒 最大ライフの${num(ST.vampire.capBasePct + ST.vampire.capPerLvPct * lv)}%まで）`,
    apply: (s, lv) => { s.vampire += (ST.vampire.healPct / 100) * lv; s.vampCap = (ST.vampire.capBasePct + ST.vampire.capPerLvPct * lv) / 100; },
    tags: ['fort'],
  },
  {
    id: 'shieldbreak', name: 'シールド砕き', icon: 'hammer', rarity: 'common', kind: 'stat', maxLv: 5,
    desc: (lv) => `敵のシールドへのダメージ +${ST.shieldbreak.dmgPct}%（合計 +${lv * ST.shieldbreak.dmgPct}%）`,
    apply: (s, lv) => { s.shieldDmg *= 1 + (ST.shieldbreak.dmgPct / 100) * lv; },
    requires: (_o, _s, threat) => threat >= SHIELD_THREAT,
  },
  {
    id: 'glass', name: 'ガラスの大砲', icon: 'glass', rarity: 'epic', kind: 'stat', maxLv: 1,
    desc: () => `攻撃力 +${ST.glass.atkPct}%、ただし最大ライフ -${ST.glass.lifeLossPct}%`,
    apply: (s) => { s.atk *= 1 + ST.glass.atkPct / 100; },
    tags: ['gamble'],
  },

  // ───────────── SKILL CARDS (use a slot) ─────────────
  {
    id: 'lightning', name: '雷撃ダイス', icon: 'bolt', rarity: 'rare', kind: 'skill', maxLv: 5,
    desc: (lv) => `止まったダイスから雷が ${SK.lightningTargets(lv)}体 に連鎖（${pct(SK.lightningMul(lv))}ダメージ）`,
    apply: skill('lightning'),
    tags: ['element'],
  },
  {
    id: 'frost', name: '氷結ダイス', icon: 'snow', rarity: 'rare', kind: 'skill', maxLv: 5,
    desc: (lv) => `当たった敵を ${pct(SK.frostSlow(lv))} 減速、減速中は被ダメージ +${pct(SK.frostVuln(lv))}${SK.freezeChance(lv) > 0 ? `、${pct(SK.freezeChance(lv))}で凍結` : ''}`,
    apply: skill('frost'),
    tags: ['element'],
  },
  {
    id: 'thorns', name: 'トゲの罠マス', icon: 'spikes', rarity: 'rare', kind: 'skill', maxLv: 5,
    desc: (lv) => `自陣から${SK.thornsRange(lv)}m以内の敵に毎秒 攻撃力×${SK.thornsMul(lv).toFixed(1)} のダメージ（ぬかるみマスと好相性）`,
    apply: skill('thorns'),
    tags: ['fort'],
  },
  {
    id: 'explosion', name: '爆裂ダイス', icon: 'bomb', rarity: 'rare', kind: 'skill', maxLv: 5,
    desc: (lv) => `着弾時に爆発（半径${SK.explosionRadius(lv).toFixed(1)}m / ${pct(SK.explosionMul(lv))}ダメージ）`,
    apply: skill('explosion'),
    tags: ['element'],
  },
  {
    id: 'fire', name: '火炎ダイス', icon: 'flame', rarity: 'rare', kind: 'skill', maxLv: 5,
    desc: (lv) => `止まった場所が燃え上がる（毎秒 攻撃力×${SK.fireDpsMul(lv).toFixed(1)}）`,
    apply: skill('fire'),
    tags: ['element'],
  },
  {
    id: 'split', name: '分裂ダイス', icon: 'split', rarity: 'rare', kind: 'skill', maxLv: 5,
    desc: (lv) => `止まると小ダイス${SK.splitCount(lv)}個に分裂（${pct(SK.splitMul(lv))}ダメージ）`,
    apply: skill('split'),
    tags: ['bowling'],
  },
  {
    id: 'combo', name: 'ゾロ目', icon: 'pair', rarity: 'epic', kind: 'skill', maxLv: 5,
    desc: (lv) => `同時に投げたダイスの出目が揃うと ペア×${SK.comboPairMul(lv).toFixed(2)} / 3つ揃い×${SK.comboTripleMul(lv).toFixed(1)}+衝撃波`,
    apply: skill('combo'),
    requires: (_o, s) => s.dicePerThrow > 1,
    tags: ['combo'],
  },
  {
    id: 'poison', name: '毒ダイス', icon: 'poison', rarity: 'rare', kind: 'skill', maxLv: 5,
    desc: (lv) => `当たった敵に毒（最大${SK.poisonMaxStacks(lv)}スタック）${lv >= SKILLS.poison.spreadFromLv ? `、倒すと周囲${SKILLS.poison.spreadCount}体に感染` : ''}`,
    apply: skill('poison'),
    tags: ['element'],
  },
  {
    id: 'bounce', name: '跳弾', icon: 'bounce', rarity: 'epic', kind: 'skill', maxLv: 5,
    desc: (lv) => `着弾後、${SK.bounceRange}m以内の別の敵へ ${SK.bounceHops(lv)}回 跳ねて追撃（${pct(SK.bounceMul)}ダメージ）`,
    apply: skill('bounce'),
  },
  {
    id: 'turret', name: 'レーザー砲台', icon: 'turret', rarity: 'epic', kind: 'skill', maxLv: 5,
    desc: (lv) => `${SK.turretInterval(lv).toFixed(1)}秒ごとに砲台がレーザーを発射。直線上の敵を全て貫通（攻撃力×${SK.laserMul(lv).toFixed(1)}、ウェーブごとに威力+${Math.round(SK.laserWaveGrowth * 100)}%）、当たった敵は${SK.laserSlowDur}秒間 ${Math.round(SK.laserSlow * 100)}%減速`,
    apply: skill('turret'),
  },
  {
    id: 'gravity', name: '重力ダイス', icon: 'orbit', rarity: 'epic', kind: 'skill', maxLv: 5,
    desc: (lv) => `止まった地点に半径${SK.gravityRadius(lv).toFixed(1)}mの敵を引き寄せ圧縮（ボス・大型の敵は吸い込みにくい）`,
    apply: skill('gravity'),
    tags: ['element'],
  },

  // ───────────── EVOLUTIONS ─────────────
  {
    id: 'evo_thunder', name: '雷神の裁き', icon: 'bolt', rarity: 'legendary', kind: 'evo', maxLv: 1,
    desc: () => `【進化】雷撃の連鎖数+${EVOS.thunder.extraTargets}・射程+${EVOS.thunder.extraRange}m、着弾時にも落雷`,
    apply: evo('evo_thunder'),
    evo: { skill: 'lightning', partner: 'reload' },
  },
  {
    id: 'evo_meteor', name: 'メテオダイス', icon: 'bomb', rarity: 'legendary', kind: 'evo', maxLv: 1,
    desc: () => `【進化】爆発の範囲+${EVOS.meteor.extraRadius}m・威力×${EVOS.meteor.dmgMul}、跡地が燃える`,
    apply: evo('evo_meteor'),
    evo: { skill: 'explosion', partner: 'size' },
  },
  {
    id: 'evo_zero', name: '絶対零度', icon: 'snow', rarity: 'legendary', kind: 'evo', maxLv: 1,
    desc: () => `【進化】当たった敵を必ず凍結、凍結中の敵は被ダメージ×${EVOS.zero.frozenDmgMul}`,
    apply: evo('evo_zero'),
    evo: { skill: 'frost', partner: 'wall' },
  },
  {
    id: 'evo_mitosis', name: '無限分裂', icon: 'split', rarity: 'legendary', kind: 'evo', maxLv: 1,
    desc: () => `【進化】小ダイスが+${EVOS.mitosis.extraDice}個、さらにもう一度${EVOS.mitosis.secondSplit}個に分裂し威力×${EVOS.mitosis.dmgMul}。小ダイスが止まると小さな衝撃波`,
    apply: evo('evo_mitosis'),
    evo: { skill: 'split', partner: 'multi' },
  },
  {
    id: 'evo_jackpot', name: 'ジャックポット', icon: 'pair', rarity: 'legendary', kind: 'evo', maxLv: 1,
    desc: () => '【進化】ペアが3つ揃い扱いに。揃った衝撃波が敵に当たるとコイン獲得',
    apply: evo('evo_jackpot'),
    evo: { skill: 'combo', partner: 'loaded' },
  },
  {
    id: 'evo_blackhole', name: 'ブラックホール', icon: 'orbit', rarity: 'legendary', kind: 'evo', maxLv: 1,
    desc: () => `【進化】重力の範囲×${EVOS.blackhole.radiusMul}、吸い込んだ敵に継続ダメージ（ボス・大型の敵は吸い込みにくい）`,
    apply: evo('evo_blackhole'),
    evo: { skill: 'gravity', partner: 'glass' },
  },  {
    id: 'evo_fortress', name: '茨の要塞', icon: 'spikes', rarity: 'legendary', kind: 'evo', maxLv: 1,
    desc: () => `【進化】トゲの罠の範囲+${EVOS.fortress.extraRange}m・威力×${EVOS.fortress.dmgMul}、罠の中の敵は${pct(EVOS.fortress.slow)}減速`,
    apply: evo('evo_fortress'),
    evo: { skill: 'thorns', partner: 'armor' },
  },
  {
    id: 'evo_inferno', name: '煉獄', icon: 'flame', rarity: 'legendary', kind: 'evo', maxLv: 1,
    desc: () => `【進化】炎の範囲×${EVOS.inferno.radiusMul}・持続×${EVOS.inferno.durationMul}・威力×${EVOS.inferno.dmgMul}${EVOS.inferno.sideFlames ? '、さらに炎が左右に燃え広がる' : ''}`,
    apply: evo('evo_inferno'),
    evo: { skill: 'fire', partner: 'moat' },
  },
  {
    id: 'evo_plague', name: '疫病', icon: 'poison', rarity: 'legendary', kind: 'evo', maxLv: 1,
    desc: () => `【進化】毒の最大スタック+${EVOS.plague.extraStacks}・威力×${EVOS.plague.dmgMul}、倒すと周囲${EVOS.plague.spreadCount}体に必ず感染`,
    apply: evo('evo_plague'),
    evo: { skill: 'poison', partner: 'regen' },
  },
  {
    id: 'evo_pinball', name: 'ピンボール', icon: 'bounce', rarity: 'legendary', kind: 'evo', maxLv: 1,
    desc: () => `【進化】跳ねる回数+${EVOS.pinball.extraHops}・跳ねる距離+${EVOS.pinball.extraRange}m、跳ねても威力が落ちない`,
    apply: evo('evo_pinball'),
    evo: { skill: 'bounce', partner: 'pierce' },
  },
  {
    id: 'evo_megalaser', name: 'メガレーザー', icon: 'turret', rarity: 'legendary', kind: 'evo', maxLv: 1,
    desc: () => `【進化】レーザーの発射間隔×${EVOS.megalaser.intervalMul}・太さ×${EVOS.megalaser.widthMul}・威力×${EVOS.megalaser.dmgMul}`,
    apply: evo('evo_megalaser'),
    evo: { skill: 'turret', partner: 'stock' },
  },


  // ───────────── UTIL (fallback, always available) ─────────────
  {
    id: 'u_heal', name: 'ポーション', icon: 'plus', rarity: 'common', kind: 'util', maxLv: 999,
    desc: () => 'ライフを最大ライフの40%回復',
  },
  {
    id: 'u_gold', name: '金貨袋', icon: 'coin', rarity: 'common', kind: 'util', maxLv: 999,
    desc: () => 'コインを獲得（ウェーブに応じて増加）',
  },
];

// research costs / waves come from config/balance.ts, rarity / max level from config/cards.ts
for (const c of CARDS) {
  if (RESEARCH[c.id]) c.unlock = { ...RESEARCH[c.id] };
  const cs = CARD_SETTINGS[c.id];
  if (cs) {
    c.rarity = cs.rarity;
    c.maxLv = cs.maxLv;
  }
}
export { EVOS };

export const CARD_MAP: Record<string, CardDef> = Object.fromEntries(CARDS.map((c) => [c.id, c]));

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
];

export const SYNERGY: Record<string, Set<string>> = {};
for (const [a, b] of SYNERGY_PAIRS) {
  (SYNERGY[a] ??= new Set()).add(b);
  (SYNERGY[b] ??= new Set()).add(a);
}

/** Hint badge for a card in the current build. */
export function cardHint(id: string, owned: Record<string, number>, unlocked: Set<string>): 'evo' | 'synergy' | null {
  for (const c of CARDS) {
    if (c.kind !== 'evo' || owned[c.id] || !unlocked.has(c.id)) continue;
    const { skill, partner } = c.evo!;
    if (id === partner && (owned[skill] ?? 0) > 0) return 'evo';
    if (id === skill && (owned[partner] ?? 0) > 0) return 'evo';
  }
  const syn = SYNERGY[id];
  if (syn) for (const o of syn) if ((owned[o] ?? 0) > 0) return 'synergy';
  return null;
}
