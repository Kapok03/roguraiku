import type { RunStats, SkillId, EvoId } from './stats';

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

/** Skill tuning shared by sim + descriptions. */
export const SK = {
  lightningTargets: (lv: number) => 1 + Math.ceil(lv * 0.8),
  lightningMul: (lv: number) => 0.3 + 0.07 * lv,
  lightningRange: 6,
  explosionRadius: (lv: number) => 1.8 + 0.2 * lv,
  explosionMul: (lv: number) => 0.45 + 0.12 * lv,
  frostSlow: (lv: number) => Math.min(0.7, 0.25 + 0.07 * lv),
  frostDur: 2.5,
  freezeChance: (lv: number) => (lv >= 5 ? 0.2 : 0),
  fireRadius: (lv: number) => 1.5 + 0.2 * lv,
  fireDpsMul: (lv: number) => 1.0 + 0.45 * lv,
  fireDur: 3.2,
  poisonDpsMul: (lv: number) => 0.4 + 0.12 * lv,
  poisonMaxStacks: (lv: number) => 2 + lv,
  poisonDur: 4,
  splitCount: (lv: number) => 1 + Math.ceil(lv / 2),
  splitMul: (lv: number) => 0.45 + 0.1 * lv,
  comboPairMul: (lv: number) => 1.6 + 0.35 * lv,
  comboTripleMul: (lv: number) => 2.4 + 0.6 * lv,
  gravityRadius: (lv: number) => 3.2 + 0.35 * lv,
  gravityMul: (lv: number) => 0.4 + 0.15 * lv,
  bounceHops: (lv: number) => lv + 1,
  bounceMul: 0.85,
  bounceRange: 7,
  turretInterval: (lv: number) => 4.2 - 0.5 * lv,
  laserMul: (lv: number) => 2.5 + 0.8 * lv,
  laserWidth: 0.55,
  /** laser damage grows with the wave so it keeps up with enemy HP */
  laserWaveGrowth: 0.05,
  laserSlow: 0.3,
  laserSlowDur: 2,
  thornsMul: (lv: number) => 1.5 + 1.5 * lv,
  thornsRange: (lv: number) => 7 + lv,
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
    desc: (lv) => `攻撃力 +25%（合計 +${lv * 25}%）`,
    apply: (s, lv) => { s.atk *= 1 + 0.25 * lv; },
  },
  {
    id: 'reload', name: '早撃ち', icon: 'timer', rarity: 'common', kind: 'stat', maxLv: 6,
    desc: (lv) => `ダイス装填速度 +15%（合計 +${lv * 15}%）`,
    apply: (s, lv) => { s.reloadTime /= 1 + 0.15 * lv; },
  },
  {
    id: 'stock', name: '大きなポーチ', icon: 'bag', rarity: 'common', kind: 'stat', maxLv: 4,
    desc: (lv) => `ダイスの最大ストック +1、装填速度 +5%（合計 ストック+${lv}・装填+${lv * 5}%）`,
    apply: (s, lv) => { s.maxStock += lv; s.reloadTime /= 1 + 0.05 * lv; },
  },
  {
    id: 'size', name: '巨大化', icon: 'expand', rarity: 'common', kind: 'stat', maxLv: 5,
    desc: (lv) => `ダイスの大きさ +20%・ダメージ +10%（合計 +${lv * 20}%・+${lv * 10}%）`,
    apply: (s, lv) => { s.size *= 1 + 0.2 * lv; s.atk *= 1 + 0.1 * lv; },
    tags: ['bowling'],
  },
  {
    id: 'pierce', name: '重量級', icon: 'weight', rarity: 'common', kind: 'stat', maxLv: 5,
    desc: (lv) => `貫通 +1、転がる距離 +25%、転がりダメージ +15%（合計 貫通+${lv}・距離+${lv * 25}%・+${lv * 15}%）。重い敵には残り貫通ぶん大ダメージ`,
    apply: (s, lv) => { s.pierce += lv; s.rollDist *= 1 + 0.25 * lv; s.rollMul *= 1 + 0.15 * lv; },
    tags: ['bowling'],
  },
  {
    id: 'wall', name: 'ライフアップ', icon: 'heart', rarity: 'common', kind: 'stat', maxLv: 5,
    desc: (lv) => `最大ライフ +40%（合計 +${lv * 40}%、取得時に回復）`,
    apply: (s, lv) => { s.wallMaxHp *= 1 + 0.4 * lv; },
    tags: ['fort'],
  },
  {
    id: 'regen', name: 'リジェネ', icon: 'plus', rarity: 'common', kind: 'stat', maxLv: 5,
    desc: (lv) => `ライフが毎秒 最大ライフの${(lv * 0.8).toFixed(1)}% 回復`,
    apply: (s, lv) => { s.regen += 0.008 * lv; },
    tags: ['fort'],
  },
  {
    id: 'armor', name: 'お守り', icon: 'shield', rarity: 'common', kind: 'stat', maxLv: 4,
    desc: (lv) => `自陣に入られた時のライフ減少 -10%（合計 -${Math.round((1 - Math.pow(0.9, lv)) * 100)}%）`,
    apply: (s, lv) => { s.armor = 1 - Math.pow(0.9, lv); },
    unlock: { cost: 120, reqWave: 3 },
    tags: ['fort'],
  },
  {
    id: 'xp', name: '学習', icon: 'book', rarity: 'common', kind: 'stat', maxLv: 3,
    desc: (lv) => `獲得経験値 +20%（合計 +${lv * 20}%）`,
    apply: (s, lv) => { s.xpMul *= 1 + 0.2 * lv; },
  },
  {
    id: 'greed', name: '強欲', icon: 'coin', rarity: 'common', kind: 'stat', maxLv: 3,
    desc: (lv) => `獲得コイン +30%（合計 +${lv * 30}%）`,
    apply: (s, lv) => { s.goldMul *= 1 + 0.3 * lv; },
    unlock: { cost: 150, reqWave: 4 },
  },
  {
    id: 'loaded', name: 'イカサマ', icon: 'loaded', rarity: 'rare', kind: 'stat', maxLv: 3,
    desc: (lv) => `最低出目 +1（${lv + 1}〜6が出る）`,
    apply: (s, lv) => { s.minFace = Math.min(5, s.minFace + lv); },
    tags: ['combo'],
  },
  {
    id: 'multi', name: 'マルチスロー', icon: 'multi', rarity: 'epic', kind: 'stat', maxLv: 2,
    desc: (lv) => `1回の投擲でダイス +1個（合計 +${lv}個）`,
    apply: (s, lv) => { s.dicePerThrow += lv; },
    requires: (_o, s) => !s.singleDie,
    tags: ['combo'],
  },
  {
    id: 'six', name: '会心の六', icon: 'crown', rarity: 'rare', kind: 'stat', maxLv: 4,
    desc: (lv) => `出目6のダメージ ×${(1 + 0.6 * lv).toFixed(1)}`,
    apply: (s, lv) => { s.sixMul *= 1 + 0.6 * lv; },
    unlock: { cost: 200, reqWave: 5 },
    tags: ['gamble'],
  },
  {
    id: 'snake', name: '1の逆襲', icon: 'one', rarity: 'rare', kind: 'stat', maxLv: 3,
    desc: (lv) => `出目1のダメージが ×${5 + 3 * lv}（イカサマと相性最悪）`,
    apply: (s, lv) => { s.oneMul = 5 + 3 * lv; },
    requires: (o) => !o.loaded,
    unlock: { cost: 350, reqWave: 8 },
    tags: ['gamble'],
  },
  {
    id: 'moat', name: 'ぬかるみマス', icon: 'waves', rarity: 'rare', kind: 'stat', maxLv: 3,
    desc: (lv) => `自陣から8マス(m)以内の敵の移動速度 -${Math.min(75, lv * 25)}%`,
    apply: (s, lv) => { s.moatSlow = Math.min(0.75, 0.25 * lv); },
    unlock: { cost: 300, reqWave: 7 },
    tags: ['fort'],
  },
  {
    id: 'luck', name: '四つ葉', icon: 'clover', rarity: 'rare', kind: 'stat', maxLv: 3,
    desc: (lv) => `レアカードが出やすくなる（幸運+${lv * 2}）、コイン +${lv * 10}%`,
    apply: (s, lv) => { s.luck += 2 * lv; s.goldMul *= 1 + 0.1 * lv; },
    unlock: { cost: 400, reqWave: 9 },
  },
  {
    id: 'slayer', name: '巨人殺し', icon: 'skull', rarity: 'rare', kind: 'stat', maxLv: 4,
    desc: (lv) => `ボス・精鋭へのダメージ +25%（合計 +${lv * 25}%）`,
    apply: (s, lv) => { s.bossDmg *= 1 + 0.25 * lv; },
    unlock: { cost: 600, reqWave: 10 },
  },
  {
    id: 'vampire', name: '吸血の刻印', icon: 'drop', rarity: 'epic', kind: 'stat', maxLv: 2,
    desc: (lv) => `与えたダメージの1.5%ぶんライフを回復（毎秒 最大ライフの${1 + lv}%まで）`,
    apply: (s, lv) => { s.vampire += 0.015 * lv; s.vampCap = 0.01 + 0.01 * lv; },
    unlock: { cost: 900, reqWave: 12 },
    tags: ['fort'],
  },
  {
    id: 'shieldbreak', name: 'シールド砕き', icon: 'hammer', rarity: 'common', kind: 'stat', maxLv: 5,
    desc: (lv) => `敵のシールドへのダメージ +15%（合計 +${lv * 15}%）`,
    apply: (s, lv) => { s.shieldDmg *= 1 + 0.15 * lv; },
    requires: (_o, _s, threat) => threat >= SHIELD_THREAT,
  },
  {
    id: 'glass', name: 'ガラスの大砲', icon: 'glass', rarity: 'epic', kind: 'stat', maxLv: 1,
    desc: () => '攻撃力 +70%、ただし最大ライフ -40%',
    apply: (s) => { s.atk *= 1.7; },
    unlock: { cost: 500, reqWave: 6 },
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
    desc: (lv) => `当たった敵を ${pct(SK.frostSlow(lv))} 減速、減速中は被ダメージ +${lv * 6}%${lv >= 5 ? '、20%で凍結' : ''}`,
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
    unlock: { cost: 180, reqWave: 2 },
    tags: ['element'],
  },
  {
    id: 'fire', name: '火炎ダイス', icon: 'flame', rarity: 'rare', kind: 'skill', maxLv: 5,
    desc: (lv) => `止まった場所が燃え上がる（毎秒 攻撃力×${SK.fireDpsMul(lv).toFixed(1)}）`,
    apply: skill('fire'),
    unlock: { cost: 250, reqWave: 4 },
    tags: ['element'],
  },
  {
    id: 'split', name: '分裂ダイス', icon: 'split', rarity: 'rare', kind: 'skill', maxLv: 5,
    desc: (lv) => `止まると小ダイス${SK.splitCount(lv)}個に分裂（${pct(SK.splitMul(lv))}ダメージ）`,
    apply: skill('split'),
    unlock: { cost: 300, reqWave: 5 },
    tags: ['bowling'],
  },
  {
    id: 'combo', name: 'ゾロ目', icon: 'pair', rarity: 'epic', kind: 'skill', maxLv: 5,
    desc: (lv) => `同時に投げたダイスの出目が揃うと ペア×${SK.comboPairMul(lv).toFixed(2)} / 3つ揃い×${SK.comboTripleMul(lv).toFixed(1)}+衝撃波`,
    apply: skill('combo'),
    requires: (_o, s) => s.dicePerThrow > 1,
    unlock: { cost: 450, reqWave: 6 },
    tags: ['combo'],
  },
  {
    id: 'poison', name: '毒ダイス', icon: 'poison', rarity: 'rare', kind: 'skill', maxLv: 5,
    desc: (lv) => `当たった敵に毒（最大${SK.poisonMaxStacks(lv)}スタック）${lv >= 3 ? '、倒すと周囲に感染' : ''}`,
    apply: skill('poison'),
    unlock: { cost: 400, reqWave: 7 },
    tags: ['element'],
  },
  {
    id: 'bounce', name: '跳弾', icon: 'bounce', rarity: 'epic', kind: 'skill', maxLv: 5,
    desc: (lv) => `着弾後、${SK.bounceRange}m以内の別の敵へ ${SK.bounceHops(lv)}回 跳ねて追撃（${pct(SK.bounceMul)}ダメージ）`,
    apply: skill('bounce'),
    unlock: { cost: 500, reqWave: 8 },
  },
  {
    id: 'turret', name: 'レーザー砲台', icon: 'turret', rarity: 'epic', kind: 'skill', maxLv: 5,
    desc: (lv) => `${SK.turretInterval(lv).toFixed(1)}秒ごとに砲台がレーザーを発射。直線上の敵を全て貫通（攻撃力×${SK.laserMul(lv).toFixed(1)}、ウェーブごとに威力+${Math.round(SK.laserWaveGrowth * 100)}%）、当たった敵は${SK.laserSlowDur}秒間 ${Math.round(SK.laserSlow * 100)}%減速`,
    apply: skill('turret'),
    unlock: { cost: 700, reqWave: 9 },
  },
  {
    id: 'gravity', name: '重力ダイス', icon: 'orbit', rarity: 'epic', kind: 'skill', maxLv: 5,
    desc: (lv) => `止まった地点に半径${SK.gravityRadius(lv).toFixed(1)}mの敵を引き寄せ圧縮（ボス・大型の敵は吸い込みにくい）`,
    apply: skill('gravity'),
    unlock: { cost: 1000, reqWave: 11 },
    tags: ['element'],
  },

  // ───────────── EVOLUTIONS ─────────────
  {
    id: 'evo_thunder', name: '雷神の裁き', icon: 'bolt', rarity: 'legendary', kind: 'evo', maxLv: 1,
    desc: () => '【進化】雷撃の連鎖数+5・射程+3m、着弾時にも落雷',
    apply: evo('evo_thunder'),
    evo: { skill: 'lightning', partner: 'reload' },
    unlock: { cost: 1500, reqWave: 10 },
  },
  {
    id: 'evo_meteor', name: 'メテオダイス', icon: 'bomb', rarity: 'legendary', kind: 'evo', maxLv: 1,
    desc: () => '【進化】爆発の範囲+1.5m・威力×2、跡地が燃える',
    apply: evo('evo_meteor'),
    evo: { skill: 'explosion', partner: 'size' },
    unlock: { cost: 1500, reqWave: 10 },
  },
  {
    id: 'evo_zero', name: '絶対零度', icon: 'snow', rarity: 'legendary', kind: 'evo', maxLv: 1,
    desc: () => '【進化】当たった敵を必ず凍結、凍結中の敵は被ダメージ×1.5',
    apply: evo('evo_zero'),
    evo: { skill: 'frost', partner: 'wall' },
    unlock: { cost: 2000, reqWave: 12 },
  },
  {
    id: 'evo_mitosis', name: '無限分裂', icon: 'split', rarity: 'legendary', kind: 'evo', maxLv: 1,
    desc: () => '【進化】小ダイスが+1個、さらにもう一度分裂し威力+50%。小ダイスが止まると小さな衝撃波',
    apply: evo('evo_mitosis'),
    evo: { skill: 'split', partner: 'multi' },
    unlock: { cost: 2500, reqWave: 14 },
  },
  {
    id: 'evo_jackpot', name: 'ジャックポット', icon: 'pair', rarity: 'legendary', kind: 'evo', maxLv: 1,
    desc: () => '【進化】ペアが3つ揃い扱いに。揃った衝撃波が敵に当たるとコイン獲得',
    apply: evo('evo_jackpot'),
    evo: { skill: 'combo', partner: 'loaded' },
    unlock: { cost: 3000, reqWave: 16 },
  },
  {
    id: 'evo_blackhole', name: 'ブラックホール', icon: 'orbit', rarity: 'legendary', kind: 'evo', maxLv: 1,
    desc: () => '【進化】重力の範囲×1.6、吸い込んだ敵に継続ダメージ（ボス・大型の敵は吸い込みにくい）',
    apply: evo('evo_blackhole'),
    evo: { skill: 'gravity', partner: 'glass' },
    unlock: { cost: 3500, reqWave: 18 },
  },  {
    id: 'evo_fortress', name: '茨の要塞', icon: 'spikes', rarity: 'legendary', kind: 'evo', maxLv: 1,
    desc: () => '【進化】トゲの罠の範囲+4m・威力×2、罠の中の敵は30%減速',
    apply: evo('evo_fortress'),
    evo: { skill: 'thorns', partner: 'armor' },
    unlock: { cost: 1800, reqWave: 11 },
  },
  {
    id: 'evo_inferno', name: '煉獄', icon: 'flame', rarity: 'legendary', kind: 'evo', maxLv: 1,
    desc: () => '【進化】炎の範囲×1.5・持続×2・威力×1.5、さらに炎が左右に燃え広がる',
    apply: evo('evo_inferno'),
    evo: { skill: 'fire', partner: 'moat' },
    unlock: { cost: 2200, reqWave: 12 },
  },
  {
    id: 'evo_plague', name: '疫病', icon: 'poison', rarity: 'legendary', kind: 'evo', maxLv: 1,
    desc: () => '【進化】毒の最大スタック+5・威力×1.5、倒すと周囲4体に必ず感染',
    apply: evo('evo_plague'),
    evo: { skill: 'poison', partner: 'regen' },
    unlock: { cost: 2600, reqWave: 13 },
  },
  {
    id: 'evo_pinball', name: 'ピンボール', icon: 'bounce', rarity: 'legendary', kind: 'evo', maxLv: 1,
    desc: () => '【進化】跳ねる回数+4・跳ねる距離+3m、跳ねても威力が落ちない',
    apply: evo('evo_pinball'),
    evo: { skill: 'bounce', partner: 'pierce' },
    unlock: { cost: 2800, reqWave: 14 },
  },
  {
    id: 'evo_megalaser', name: 'メガレーザー', icon: 'turret', rarity: 'legendary', kind: 'evo', maxLv: 1,
    desc: () => '【進化】レーザーの発射間隔半分・太さ×2・威力×1.5',
    apply: evo('evo_megalaser'),
    evo: { skill: 'turret', partner: 'stock' },
    unlock: { cost: 3200, reqWave: 15 },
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
